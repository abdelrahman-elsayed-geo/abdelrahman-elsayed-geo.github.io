// سند — the voice from our own service.
//
// The app no longer carries a voice model. «استمع» sends the prepared text to the سند voice service, which
// returns mp3 audio (and per-word timings when the engine can give them). Nothing is downloaded onto the
// phone and nothing is stored on it beyond the browser's ordinary HTTP cache.
//
// The service decides which engine speaks; the app only names a voice. If the service cannot be reached at
// all, player.js falls back to the voice already on the device, so the reader never goes silent.

const FALLBACK_BASE = 'https://sanad-voice-api.netlify.app';
const LS_KEY = 'sanad.tts.base';

export function ttsBase() {
  try {
    const o = localStorage.getItem(LS_KEY);
    if (o) return o.replace(/\/$/, '');
  } catch (e) {}
  return FALLBACK_BASE;
}

export function setTtsBase(u) {
  try { localStorage.setItem(LS_KEY, String(u || '').replace(/\/$/, '')); } catch (e) {}
}

const SR = 24000;
const MAX_CACHE = 24;
const pending = new Map();          // text -> Promise<{buf, words, dur, engine, voice, fellBack}>
const order = [];

function keyOf(text, voice) { return (voice || '') + '|' + text; }

function remember(k, p) {
  pending.set(k, p);
  order.push(k);
  while (order.length > MAX_CACHE) {
    const old = order.shift();
    if (old !== k) pending.delete(old);
  }
  p.catch(() => { pending.delete(k); });
  return p;
}

async function request(text, voice) {
  const base = ttsBase();
  const r = await fetch(base + '/api/speak', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voice: voice || null })
  });
  if (!r.ok) throw new Error('tts ' + r.status);
  const j = await r.json();
  let buf;
  if (j.audio) {                       // the service hands the mp3 back inline
    const bin = atob(j.audio);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    buf = u8.buffer;
  } else if (j.audio_url) {            // or points at it
    const a = await fetch(base + j.audio_url);
    if (!a.ok) throw new Error('audio ' + a.status);
    buf = await a.arrayBuffer();
  } else {
    throw new Error('no audio in response');
  }
  return {
    buf,
    words: j.words || null,
    dur: j.duration || 0,
    engine: j.engine || '',
    voice: j.voice || '',
    fellBack: !!j.fell_back,
    ms: j.ms || 0
  };
}

/** One request, shared by everyone who asks for the same text (the prefetch and the reader). */
export function fetchPiece(text, voice) {
  const k = keyOf(text, voice);
  const hit = pending.get(k);
  if (hit) return hit;
  return remember(k, request(text, voice));
}

/** Warm the next piece while the current one plays. Never throws. */
export function prefetch(text, voice) {
  if (!text || !String(text).trim()) return;
  const k = keyOf(text, voice);
  if (pending.has(k)) return;
  remember(k, request(text, voice)).catch(() => {});
}

let decoder = null;
async function decode(buf) {
  if (!decoder) {
    const C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    decoder = new C(1, 1, SR);
  }
  const ab = await decoder.decodeAudioData(buf.slice(0));
  return ab;
}

/**
 * Word times when the engine gave them; otherwise spread over the duration by word length.
 * A word the engine does not time is still better than a highlight that dies.
 */
export function estimateWords(text, dur) {
  const ws = String(text || '').split(/\s+/).filter(Boolean);
  if (!ws.length || !(dur > 0)) return [];
  const weights = ws.map(w => w.replace(/[^\p{L}\p{N}]/gu, '').length + 1.6);
  const total = weights.reduce((a, b) => a + b, 0);
  let t = 0;
  return ws.map((w, i) => {
    const d = (dur * weights[i]) / total;
    const out = { text: w, start: t, end: t + d };
    t += d;
    return out;
  });
}

/** A voice object shaped like the on-device one, so Player needs no special case. */
export function createRemoteVoice(voiceName) {
  return {
    id: 'remote',
    name: 'سند',
    stream: async function* (text, opts) {
      const speed = (opts && opts.speed) || 1;
      const got = await fetchPiece(text, voiceName);
      const ab = await decode(got.buf);
      const audio = ab.getChannelData(0);
      const dur = got.dur || ab.duration;
      let words = got.words;
      if (!words || !words.length) words = estimateWords(text, dur);
      else words = words.map(w => ({ text: w.w, start: w.start, end: w.end }));
      if (speed !== 1) words = words.map(w => ({ text: w.text, start: w.start / speed, end: w.end / speed }));
      yield {
        audio,
        sampleRate: SR * speed,          // the player resamples, so speed costs nothing and pitch survives
        words,
        engine: got.engine,
        voice: got.voice,
        fellBack: got.fellBack,
        ms: got.ms,
        timed: !!(got.words && got.words.length)
      };
    }
  };
}

/** Is the service up? One cheap call, cached for a minute. */
let healthAt = 0;
let healthOk = false;
export async function serviceReady() {
  if (Date.now() - healthAt < 60000) return healthOk;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 2500);
    const r = await fetch(ttsBase() + '/api/speak', { signal: ctl.signal });
    clearTimeout(t);
    healthOk = r.ok;
  } catch (e) {
    healthOk = false;
  }
  healthAt = Date.now();
  return healthOk;
}
