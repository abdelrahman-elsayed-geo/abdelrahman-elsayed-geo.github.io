// سند — on-device voice.
//
// The voice we ship is Bayan (MagpieTTS, voice «مراد»), running in the browser on WebGPU. Where WebGPU is
// missing or the model cannot load, the same reader falls back to Piper's ar_JO-kareem voice, and the screen
// says which one is reading. Model and engines: Nutuq (Khaled Al-Ansari). Bayan weights: NVIDIA Open Model
// License. Piper voice MIT, libtashkeel MIT, espeak-ng front end GPL-3.0.
//
// The model downloads once (resumable, cancellable), is cached in Cache Storage, and then works offline.
import { prepText } from './prep.js';
import { createRemoteVoice, serviceReady, prefetch as prefetchRemote } from './remote.js';
import { VOICES } from './voices.js';

const ORT_URL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.webgpu.min.mjs';
const MODEL_BASE = 'https://huggingface.co/nutuq-tts/Bayan-Arabic-TTS-v1.0-ONNX/resolve/main/onnx/';
const FALLBACK_BASE = 'https://huggingface.co/nutuq-tts/piper-ar_JO-kareem-medium-ONNX/resolve/main/onnx/';

const PREFERRED = 'bayan';
const FALLBACK = 'kareem';

let voice = null;
let loading = null;
let active = null;      // { id, name, device, why }
let diag = { engine: null, device: null, webgpu: null, rtf: null, audioSec: 0, computeSec: 0, at: 0 };

function saveDiag() {
  diag.at = Date.now();
  try { localStorage.setItem('sanad.voice.diag', JSON.stringify(diag)); } catch (e) {}
  try { window.SANAD_VOICE = diag; } catch (e) {}
}

export function voiceDiag() {
  try {
    const s = localStorage.getItem('sanad.voice.diag');
    if (s) return JSON.parse(s);
  } catch (e) {}
  return diag;
}

export function voiceReady() { return !!voice; }
export function voiceSupported() {
  return typeof Worker !== 'undefined' && typeof AudioContext !== 'undefined';
}

/** Which voice is reading, in the app's own words. */
export function activeVoice() { return active; }

/** True when the browser exposes WebGPU and can hand out an adapter. Cached after the first answer. */
let gpuProbe = null;
export function webgpuReady() {
  if (gpuProbe) return gpuProbe;
  gpuProbe = (async () => {
    try {
      if (!navigator.gpu || !navigator.gpu.requestAdapter) return false;
      const adapter = await navigator.gpu.requestAdapter();
      return !!adapter;
    } catch (e) { return false; }
  })();
  return gpuProbe;
}

/** Stops a download in flight. The bytes already received stay on the device, so the next try continues. */
export async function cancelDownload() {
  try {
    const { cancelLoad } = await import('./nutuq.js');
    cancelLoad();
  } catch (e) {}
  loading = null;
}

async function load(voiceId, device, onProgress) {
  const { createVoice } = await import('./nutuq.js');
  const v = VOICES[voiceId];
  const baseUrl = voiceId === FALLBACK ? FALLBACK_BASE : MODEL_BASE;
  const got = await createVoice(voiceId, {
    device,
    baseUrl,
    ortUrl: ORT_URL,
    onProgress: p => { try { onProgress && onProgress(p); } catch (e) {} }
  });
  active = { id: voiceId, name: v.name, device, why: null };
  diag.engine = v.name;
  diag.device = device;
  diag.webgpu = device === 'webgpu';
  saveDiag();
  return got;
}

/**
 * Loads the engine and the model once. onProgress({stage, loaded, totalBytes, overallLoaded, overallTotal, file}).
 * Bayan first when the device can run it; otherwise the Piper voice, so the reader always speaks.
 */
export function prepareVoice(onProgress) {
  if (voice) return Promise.resolve(voice);
  if (loading) return loading;
  loading = (async () => {
    /* the service first: nothing to download, and the same voice on every device */
    try {
      if (await serviceReady()) {
        voice = createRemoteVoice(null);
        active = { id: 'remote', name: 'سند', device: 'server', why: null };
        diag.engine = 'سند — خدمة';
        diag.device = 'server';
        diag.webgpu = false;
        saveDiag();
        try { onProgress && onProgress({ stage: 'ready', voice: 'remote' }); } catch (e) {}
        return voice;
      }
    } catch (e) {}
    try { onProgress && onProgress({ stage: 'fallback', why: 'service unreachable' }); } catch (e) {}
    const ok = await webgpuReady();
    if (ok) {
      try {
        return await load(PREFERRED, 'webgpu', onProgress);
      } catch (e) {
        if (String(e && e.message) === 'cancelled') { loading = null; throw e; }
        // the model is too big for this device, or WebGPU could not build the graphs: speak with Piper
        try { onProgress && onProgress({ stage: 'fallback', why: String(e && e.message || e) }); } catch (err) {}
      }
    }
    return await load(FALLBACK, 'webgpu' in navigator && navigator.gpu && ok ? 'webgpu' : 'wasm', onProgress);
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
    this.run = 0;                 /* bumped by every speak() and every stop(): a stale run must not touch the UI */
    this.words = [];
    this.raf = null;
  }

  ensureCtx() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 22050 });
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  /**
   * texts: [{text, gapBefore, span}] — gapBefore in seconds of silence before that part, span true for the
   * part that is shown word by word on screen.
   */
  async speak(texts, opts, handlers = {}) {
    const { speed = 1, sentenceGap = 0.18 } = opts || {};
    /* a stop that ended the last run must not silence this one: clear it before the guard below, so only
       a stop issued while this run is starting cancels it */
    this.stopFlag = false;
    const run = (this.run = (this.run || 0) + 1);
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

    const id = active ? active.id : null;
    const gap = (id === PREFERRED || id === 'remote') ? 0 : sentenceGap;      // Bayan: one take per sentence, joined back to back
    const stretch = !!(id && VOICES[id] && VOICES[id].stretch);

    const queue = [];
    let producerDone = false;
    const startedAt = this.nextTime;
    let audioSec = 0, computeSec = 0;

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
        this.words.push({ text: w.text, start: offset + w.start, end: offset + w.end, src: w.src, span: w.span });
      }
      this.srcs.add(src);
      src.onended = () => { this.srcs.delete(src); };
    };

    const producer = (async () => {
      for (const part of texts) {
        if (this.stopFlag || run !== this.run) break;
        if (part.gapBefore) this.nextTime += part.gapBefore;
        const prepped = prepText(part.text);
        let cursor = 0;                       // how many spoken words of this part we have handed out
        const chunks = chunkText(prepped.text);
        /* the very first sound should come as fast as the service allows: open with a short piece */
        if (part === texts[0] && chunks.length && chunks[0].length > 90) {
          const cut = chunks[0].lastIndexOf(' ', 90);
          if (cut > 30) { chunks.splice(0, 1, chunks[0].slice(0, cut), chunks[0].slice(cut + 1)); }
        }
        for (let ci = 0; ci < chunks.length; ci++) {
          const chunk = chunks[ci];
          if (this.stopFlag || run !== this.run) break;
          if (v.id === 'remote' && chunks[ci + 1]) prefetchRemote(chunks[ci + 1], null);
          for await (const piece of v.stream(chunk, { speed, sentenceGap: gap, stretch })) {
            if (this.stopFlag || run !== this.run) break;
            if (piece.words) {
              for (const w of piece.words) {
                const k = cursor++;
                w.src = prepped.map[k] !== undefined ? prepped.map[k] : -1;
                w.span = !!part.span;
              }
            }
            try { handlers.onPiece && handlers.onPiece(piece); } catch (e) {}
            audioSec += (piece.audio.length / (piece.sampleRate || 22050));
            queue.push(piece);
          }
        }
      }
      producerDone = true;
    })();

    const pump = () => {
      if (run !== this.run) return;         /* a newer run, or a stop, owns the clock now */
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
    const t0 = performance.now();
    producer.then(() => {
      computeSec = (performance.now() - t0) / 1000;
      if (audioSec > 0) {
        diag.rtf = +(computeSec / audioSec).toFixed(2);
        diag.audioSec = +audioSec.toFixed(1);
        diag.computeSec = +computeSec.toFixed(1);
        saveDiag();
      }
    }).catch(err => { this.onState && this.onState('error', err); });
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
    this.run = (this.run || 0) + 1;        /* retire the pump of the run we are stopping */
    this.playing = false;
    this.paused = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    for (const s of this.srcs) { try { s.stop(); } catch (e) {} }
    this.srcs.clear();
    if (this.ctx) { try { this.ctx.close(); } catch (e) {} this.ctx = null; }
  }
}
