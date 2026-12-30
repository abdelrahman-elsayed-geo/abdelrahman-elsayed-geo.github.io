// Runs one Nutuq voice off the main thread: G2P, model and vocoder, with model files cached in Cache Storage.
// Messages in:  load {voice, baseUrl, device, precision, ortUrl, threads, cacheName}
//               split {text, options}  -> the pieces the voice says one model call at a time (kept here)
//               synth {index, options} -> audio of piece `index` from the last split
//               cancel                 -> stop the download in flight; what arrived is kept for the next try
//               selftest
// Messages out: progress {...}, result {id, ...}, error {id, error}
import { VOICES, splitFor, synthesizePiece } from "./voices.js";

let engine = null, voice = null, cacheName = null, pieces = [];
let abortCtl = null;
let manifest;
let overall = { done: 0, total: 0 };

/* ---------- resumable, cancellable model download ----------
   Each file is fetched with a Range request from wherever the last attempt stopped, written to IndexedDB in
   8 MB pieces (so a phone never holds 200 MB in memory), and only moved into Cache Storage once its last byte
   arrives and its length matches the manifest. A cancel, a dropped connection or a closed tab leaves the pieces
   in place, and the next attempt continues from there instead of starting over. */

const DB = "sanad-voice-dl";
const CHUNK = 8 * 1048576;

function openDB() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("parts")) db.createObjectStore("parts");
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function idb(fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction("parts", "readwrite");
    const store = t.objectStore("parts");
    let out;
    try { out = fn(store); } catch (e) { reject(e); return; }
    t.oncomplete = () => resolve(out && out.result !== undefined ? out.result : out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

const metaKey = (url) => url + "|meta";
const chunkKey = (url, i) => url + "|" + i;

async function savedBytes(url) {
  try {
    const m = await idb((s) => s.get(metaKey(url)));
    return m && m.received ? m.received : 0;
  } catch (e) { return 0; }
}

async function saveChunk(url, index, blob, received) {
  await idb((s) => {
    s.put(blob, chunkKey(url, index));
    s.put({ received }, metaKey(url));
  });
}

async function clearParts(url) {
  try {
    const keys = await idb((s) => s.getAllKeys());
    const mine = (keys || []).filter((k) => typeof k === "string" && k.startsWith(url + "|"));
    if (mine.length) await idb((s) => { for (const k of mine) s.delete(k); });
  } catch (e) {}
}

async function readParts(url, received) {
  const blobs = [];
  const count = Math.ceil(received / CHUNK);
  for (let i = 0; i < count; i++) {
    const b = await idb((s) => s.get(chunkKey(url, i)));
    if (!b) return null; // a hole: start over rather than hand the engine a broken model
    blobs.push(b);
  }
  return new Blob(blobs);
}

function basename(url) {
  try { return new URL(url).pathname.split("/").pop(); } catch (e) { return String(url).split("/").pop(); }
}

async function loadManifest(voiceId) {
  if (manifest !== undefined) return manifest;
  manifest = null;
  if (voiceId !== "bayan") return manifest;   // only Bayan has a pinned file list; the Piper voice is one file
  try {
    const res = await fetch(new URL("../tts/bayan-manifest.json", self.location.href), { cache: "no-cache" });
    if (res.ok) {
      const m = await res.json();
      if (!m.voice || m.voice === voiceId) manifest = m;
    }
  } catch (e) { manifest = null; }
  return manifest;
}

function sizeOf(url) {
  if (!manifest || !manifest.files) return 0;
  const f = manifest.files[basename(url)];
  return f && f.bytes ? f.bytes : 0;
}

function report(p) {
  try { self.postMessage({ type: "progress", voice, ...p }); } catch (e) {}
}

function cachedFetchFactory(name, baseUrl) {
  return async function fetchModel(url, onProgress) {
    const want = sizeOf(url);
    let cache = null;
    try { cache = await caches.open(name); } catch (e) { /* no Cache Storage (private mode, file://) */ }

    if (cache) {
      const hit = await cache.match(url);
      if (hit) {
        const buf = await hit.arrayBuffer();
        overall.done += buf.byteLength;
        onProgress?.({ loaded: buf.byteLength, totalBytes: want || buf.byteLength, cached: true });
        report({ stage: "download", file: basename(url), loaded: buf.byteLength, totalBytes: want || buf.byteLength, cached: true,
          overallLoaded: want ? overall.done + buf.byteLength : buf.byteLength, overallTotal: want ? overall.total : (want || buf.byteLength) });
        return buf;
      }
    }

    let have = await savedBytes(url);
    if (want && have >= want) { await clearParts(url); have = 0; } // a stale partial that already has every byte

    let res;
    const headers = have ? { Range: "bytes=" + have + "-" } : undefined;
    try {
      res = await fetch(url, { headers, signal: abortCtl ? abortCtl.signal : undefined });
    } catch (e) {
      throw new Error(String(e && e.message === "The user aborted a request." ? "cancelled" : e));
    }
    if (res.status === 416 && have) { // range no longer satisfiable: the partial is useless
      await clearParts(url);
      throw new Error("range-reset");
    }
    if (res.status === 200 && have) { // the server ignored the Range header
      await clearParts(url);
      have = 0;
    }
    if (!res.ok && res.status !== 206) throw new Error(`${url}: HTTP ${res.status}`);

    const total = want || (res.status === 206 && /bytes \d+-\d+\/(\d+)/.test(res.headers.get("content-range") || "")
      ? Number(RegExp.$1)
      : Number(res.headers.get("content-length") || 0) + have);

    const reader = res.body.getReader();
    let loaded = have;
    let pending = [];
    let pendingBytes = 0;
    let chunkIndex = Math.floor(have / CHUNK);

    const flush = async (force) => {
      if (!pendingBytes) return;
      if (!force && pendingBytes < CHUNK) return;
      const blob = new Blob(pending);
      pending = [];
      pendingBytes = 0;
      await saveChunk(url, chunkIndex++, blob, loaded);
    };

    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        pending.push(value);
        pendingBytes += value.length;
        loaded += value.length;
        if (pendingBytes >= CHUNK) await flush(true);
        onProgress?.({ loaded, totalBytes: total });
        report({ stage: "download", file: basename(url), loaded, totalBytes: total,
          overallLoaded: want ? overall.done + loaded : loaded, overallTotal: want ? overall.total : total });
      }
      await flush(true);
    } catch (e) {
      await flush(true).catch(() => {});
      throw new Error(abortCtl && abortCtl.signal.aborted ? "cancelled" : String(e && e.message || e));
    }

    if (total && loaded !== total) throw new Error("short-read");
    const blob = await readParts(url, loaded);
    if (!blob) { await clearParts(url); throw new Error("holes"); }
    if (cache) { try { await cache.put(url, new Response(blob)); } catch (e) { /* quota */ } }
    await clearParts(url);
    overall.done += loaded;
    return blob.arrayBuffer();
  };
}

async function load(msg) {
  const ortBase = new URL(".", msg.ortUrl).href;
  const ort = await import(msg.ortUrl);
  ort.env.wasm.wasmPaths = ortBase;
  // Threads need cross-origin isolation, and onnxruntime-web starts its thread workers from wasmPaths,
  // which only works from the page's own origin.
  const sameOrigin = new URL(ortBase).origin === self.location.origin;
  ort.env.wasm.numThreads = msg.threads ?? (self.crossOriginIsolated && sameOrigin ? Math.min(4, navigator.hardwareConcurrency || 1) : 1);
  voice = msg.voice;
  cacheName = msg.cacheName;
  abortCtl = new AbortController();
  overall = { done: 0, total: 0 };
  await loadManifest(msg.voice);
  if (manifest && manifest.files) {
    overall.total = Object.values(manifest.files).reduce((n, f) => n + (f.bytes || 0), 0);
    report({ stage: "plan", totalBytes: overall.total, files: Object.keys(manifest.files).length });
  } else {
    report({ stage: "plan", totalBytes: 0, files: 1 });
  }
  const Engine = await VOICES[voice].engine();
  engine = new Engine(ort);
  await engine.load({
    baseUrl: msg.baseUrl, device: msg.device, precision: msg.precision,
    fetchModel: cachedFetchFactory(cacheName, msg.baseUrl),
    onProgress: (p) => report(p),
  });
  abortCtl = null;
  return { sampleRate: engine.cfg.sample_rate, threads: ort.env.wasm.numThreads };
}

/** Time-stretch that keeps the pitch: overlap-add with a short similarity search (WSOLA). */
function stretch(audio, factor) {
  if (!(factor > 0) || Math.abs(factor - 1) < 0.01) return audio;
  const n = audio.length;
  const outLen = Math.max(1, Math.round(n / factor));
  const win = 1024, hop = 512;
  const out = new Float32Array(outLen + win);
  const hann = new Float32Array(win);
  for (let i = 0; i < win; i++) hann[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (win - 1));
  const search = 256;
  let inPos = 0, outPos = 0, prevEnd = 0;
  while (outPos + win < outLen && inPos + win + search < n) {
    let best = inPos, bestScore = -Infinity;
    for (let d = -search; d <= search; d += 8) {
      const p = inPos + d;
      if (p < 0 || p + win > n) continue;
      let s = 0;
      for (let i = 0; i < win; i += 8) s += audio[p + i] * audio[prevEnd + i < n ? prevEnd + i : 0];
      if (s > bestScore) { bestScore = s; best = p; }
    }
    for (let i = 0; i < win && outPos + i < outLen; i++) out[outPos + i] += audio[best + i] * hann[i];
    prevEnd = best + hop;
    inPos += hop;
    outPos += Math.round(hop / factor);
  }
  const tail = Math.min(win, outLen);
  for (let i = Math.max(0, outLen - tail); i < outLen; i++) if (!out[i]) out[i] = audio[Math.min(n - 1, i)];
  return out.slice(0, outLen);
}

self.onmessage = async ({ data: msg }) => {
  try {
    if (msg.type === "load") {
      self.postMessage({ type: "result", id: msg.id, ...(await load(msg)) });
    } else if (msg.type === "cancel") {
      if (abortCtl) { try { abortCtl.abort(); } catch (e) {} }
      self.postMessage({ type: "cancelled" });
    } else if (msg.type === "split") {
      pieces = await splitFor(voice, engine, msg.text, msg.options);
      self.postMessage({ type: "result", id: msg.id, pieces: pieces.map((p) => (typeof p === "string" ? p : p.text)) });
    } else if (msg.type === "synth") {
      const opts = msg.options || {};
      const r = await synthesizePiece(voice, engine, pieces[msg.index], opts);
      // Bayan has no duration control of its own, so the speed control is applied here, on the audio.
      if (opts.stretch && opts.speed && Math.abs(opts.speed - 1) > 0.01) {
        const t0 = performance.now();
        const audio = stretch(r.audio, opts.speed);
        const k = audio.length / r.audio.length;
        r.words = (r.words || []).map((w) => ({ text: w.text, start: w.start * k, end: w.end * k }));
        r.audio = audio;
        r.stretchMs = performance.now() - t0;
      }
      self.postMessage({ type: "result", id: msg.id, ...r }, [r.audio.buffer]);
    } else if (msg.type === "selftest") {
      const result = await engine.selfTest();
      self.postMessage({ type: "result", id: msg.id, result });
    }
  } catch (e) {
    self.postMessage({ type: "error", id: msg.id, error: String(e?.message || e) });
  }
};
