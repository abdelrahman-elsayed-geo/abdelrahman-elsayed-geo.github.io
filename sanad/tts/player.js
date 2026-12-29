// سند — on-device voice: Piper's ar_JO-kareem voice running in the browser.
// Model and engine: Nutuq (Khaled Al-Ansari). Voice MIT, libtashkeel MIT, espeak-ng front end GPL-3.0.
// The model downloads once, is cached in Cache Storage by the worker, and then works offline.

const ORT_URL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.webgpu.min.mjs';
const MODEL_BASE = 'https://huggingface.co/nutuq-tts/piper-ar_JO-kareem-medium-ONNX/resolve/main/onnx/';

let voice = null;
let loading = null;

export function voiceReady() { return !!voice; }
export function voiceSupported() {
  return typeof Worker !== 'undefined' && typeof AudioContext !== 'undefined';
}

/** Loads the engine and the model once. onProgress({stage, loaded, total, file}). */
export function prepareVoice(onProgress) {
  if (voice) return Promise.resolve(voice);
  if (loading) return loading;
  loading = (async () => {
    const { createVoice } = await import('./nutuq.js');
    const v = await createVoice('kareem', {
      device: 'webgpu' in navigator && navigator.gpu ? 'webgpu' : 'wasm',
      baseUrl: MODEL_BASE,
      ortUrl: ORT_URL,
      onProgress: p => { try { onProgress && onProgress(p); } catch (e) {} }
    });
    voice = v;
    return v;
  })();
  loading.catch(() => { loading = null; });
  return loading;
}

/** Sentence-sized chunks, so the first sound does not wait for the whole hadith. */
export function chunkText(text, max = 170) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const parts = clean.split(/(?<=[\.\!\?؟।])\s+/);
  const out = [];
  let cur = '';
  for (const p of parts) {
    if (!cur) cur = p;
    else if ((cur + ' ' + p).length <= max) cur += ' ' + p;
    else { out.push(cur); cur = p; }
    while (cur.length > max * 1.6) {
      const cut = cur.lastIndexOf(' ', max);
      if (cut < 40) break;
      out.push(cur.slice(0, cut));
      cur = cur.slice(cut + 1);
    }
  }
  if (cur) out.push(cur);
  return out;
}

export class Player {
  constructor() {
    this.ctx = null;
    this.srcs = new Set();
    this.nextTime = 0;
    this.playing = false;
    this.paused = false;
    this.stopFlag = false;
    this.words = [];
    this.raf = null;
  }

  ensureCtx() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 22050 });
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  /** texts: [{text, gapBefore}] — gapBefore in seconds of silence before that part. */
  async speak(texts, opts, handlers = {}) {
    const { speed = 1, sentenceGap = 0.18 } = opts || {};
    const v = await prepareVoice(handlers.onProgress);
    if (this.stopFlag) return;
    const ctx = this.ensureCtx();
    this.playing = true;
    this.paused = false;
    this.stopFlag = false;
    this.nextTime = ctx.currentTime + 0.06;
    this.words = [];
    this.onWord = handlers.onWord || null;
    this.onState = handlers.onState || null;

    const queue = [];
    let producerDone = false;
    const startedAt = this.nextTime;

    const schedule = piece => {
      const buf = ctx.createBuffer(1, piece.audio.length, piece.sampleRate || 22050);
      buf.copyToChannel(piece.audio, 0);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 1; /* speed lives in the model's own durations, never in resampling */
      src.connect(ctx.destination);
      const at = Math.max(this.nextTime, ctx.currentTime + 0.02);
      src.start(at);
      this.nextTime = at + buf.duration;
      const offset = at;
      for (const w of piece.words || []) {
        this.words.push({ text: w.text, start: offset + w.start, end: offset + w.end });
      }
      this.srcs.add(src);
      src.onended = () => { this.srcs.delete(src); };
    };

    const producer = (async () => {
      for (const part of texts) {
        if (this.stopFlag) break;
        if (part.gapBefore) this.nextTime += part.gapBefore;
        for (const chunk of chunkText(part.text)) {
          if (this.stopFlag) break;
          for await (const piece of v.stream(chunk, { speed, sentenceGap })) {
            if (this.stopFlag) break;
            queue.push(piece);
          }
        }
      }
      producerDone = true;
    })();

    const pump = () => {
      while (queue.length) schedule(queue.shift());
      if (this.stopFlag) return;
      if (producerDone && this.nextTime <= ctx.currentTime + 0.05 && this.srcs.size === 0) {
        this.playing = false;
        this.tick();
        this.onState && this.onState('end');
        return;
      }
      setTimeout(pump, 120);
    };
    pump();

    this.tick();
    producer.catch(err => { this.onState && this.onState('error', err); });
    return { startedAt };
  }

  /** word highlighting + progress, driven by the model's own word times */
  tick() {
    if (this.raf) cancelAnimationFrame(this.raf);
    const loop = () => {
      if (!this.playing || this.paused) return;
      const t = this.ctx ? this.ctx.currentTime : 0;
      const idx = this.words.findIndex(w => t >= w.start && t < w.end);
      const total = this.words.length;
      if (this.onWord) this.onWord(idx >= 0 ? idx : -1, t, this.words);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  pause() {
    if (!this.ctx || !this.playing) return;
    this.ctx.suspend().catch(() => {});
    this.paused = true;
  }

  resume() {
    if (!this.ctx) return;
    this.ctx.resume().catch(() => {});
    this.paused = false;
    this.tick();
  }

  stop() {
    this.stopFlag = true;
    this.playing = false;
    this.paused = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    for (const s of this.srcs) { try { s.stop(); } catch (e) {} }
    this.srcs.clear();
    if (this.ctx) { try { this.ctx.close(); } catch (e) {} this.ctx = null; }
  }
}
