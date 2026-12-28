'use strict';
/* شبكة كل الرواة على مدارات: النبي ﷺ في المركز (اسمه مكتوب فقط)، ثم الصحابة، ثم الطبقات، ثم أصحاب الكتب الستة.
   المواضع محسوبة مسبقًا في data/net.json، والرسم على canvas ليتحمل آلاف الرواة. */
const Galaxy = (() => {
  const COL = { c: '#f6cd73', a: '#7fe0b4', s: '#c9b8ff', m: '#9ccbff', k: '#c3c8d8', l: '#ffb07c', x: '#ff7f8d', n: '#93a0c6' };
  const RING = ['', 'الصحابة', 'كبار التابعين', 'أوساط التابعين', 'يلون أوساط التابعين', 'صغار التابعين', 'عاصروا صغار التابعين', 'كبار أتباع التابعين', 'أوساط أتباع التابعين', 'صغار أتباع التابعين', 'كبار شيوخ الأئمة', 'أوساط شيوخ الأئمة', 'صغار شيوخ الأئمة'];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
  function mount(box, D, { cls, name, size, books, onpick, onclear, hover, inset }) {
    const n = D.n.length / 4, id = new Int32Array(n), X = new Float32Array(n), Y = new Float32Array(n), R = new Float32Array(n), ix = new Map(), C = [], vis = new Uint8Array(n), hot = new Uint8Array(n);
    for (let i = 0; i < n; i++) { id[i] = D.n[i * 4]; ix.set(id[i], i); C.push(cls(id[i])); R[i] = 2 + Math.sqrt(size(id[i])) * .45; }
    const m = D.e.length / 4, order = [...Array(n).keys()].sort((a, b) => R[b] - R[a]);
    const out = Array.from({ length: n }, () => []), inn = Array.from({ length: n }, () => []); for (let i = 0; i < m; i++) { out[D.e[i * 4]].push(i); inn[D.e[i * 4 + 1]].push(i); }
    const pOf = new Map(), zOf = new Map(); for (let i = 0; i < D.p.length; i += 3) pOf.set(D.p[i], [D.p[i + 1], D.p[i + 2]]); for (let i = 0; i < D.z.length; i += 3) { if (!zOf.has(D.z[i])) zOf.set(D.z[i], []); zOf.get(D.z[i]).push([D.z[i + 1], D.z[i + 2]]); }
    const fr = document.createElement('div'); fr.className = 'frame fill gal'; fr.innerHTML = '<canvas role="img" aria-label="شبكة كل رواة الكتب الستة على مدارات حول اسم النبي صلى الله عليه وسلم. ابحث عن راوٍ من اللوحة لتصل إليه."></canvas><div class="zoom"><button data-z="+" aria-label="تقريب">+</button><button data-z="-" aria-label="إبعاد">−</button><button data-z="0">الكل</button></div>';
    box.replaceChildren(fr); const cv = fr.firstChild, g = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, z = 1, x = 0, y = 0, ax = 1, ay = 1, fitZ = 1, book = -1, test = null, sel = -1, hov = -1, busy = 0, raf = 0, moved = false, anim = 0;
    const px = (i) => D.n[i * 4 + 1] * ax, py = (i) => D.n[i * 4 + 2] * ay;
    const area = () => { const i = { l: 10, r: 10, t: 10, b: 10, ...inset() }; return { i, w: Math.max(160, W - i.l - i.r), h: Math.max(160, H - i.t - i.b) }; };
    const resize = () => {
      W = fr.clientWidth; H = fr.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr;
      const s = area(), k = s.w / s.h; ax = clamp(k, 1, 1.6); ay = clamp(1 / k, 1, 1.5); for (let i = 0; i < n; i++) { X[i] = px(i); Y[i] = py(i); }
      fitZ = Math.min(s.w / (2 * (D.ra + 70) * ax), s.h / (2 * (D.ra + 45) * ay));
    };
    const home = () => { const s = area(); z = fitZ; x = s.i.l + s.w / 2; y = s.i.t + s.h / 2; };
    const mask = () => { for (let i = 0; i < n; i++) vis[i] = (book < 0 || size(id[i], book) > 0) && (!test || test(id[i])) ? 1 : 0; };
    const eOn = (i) => (book < 0 || D.e[i * 4 + 3] >> book & 1);
    const au = (b) => [Math.cos(D.au[b]) * D.ra * ax, Math.sin(D.au[b]) * D.ra * ay];
    const line = (x1, y1, x2, y2) => { g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) * .47, (y1 + y2) * .47, x2, y2); };
    const draw = () => {
      raf = 0; if (!fr.isConnected) return; const on = sel >= 0, moving = performance.now() < busy, L = (-x) / z, T = (-y) / z, Rr = (W - x) / z, B = (H - y) / z;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(dpr * z, 0, 0, dpr * z, dpr * x, dpr * y); g.lineCap = 'round';
      for (const [l, a, b] of D.b) { g.beginPath(); g.ellipse(0, 0, b * ax, b * ay, 0, 0, TAU); g.ellipse(0, 0, a * ax, a * ay, 0, 0, TAU, true); g.fillStyle = l === 1 ? '#f6cd7314' : l % 2 ? '#8fa4ff0d' : '#8fa4ff05'; g.fill(); }
      const lw = 1 / z, inV = (i) => X[i] > L - 40 && X[i] < Rr + 40 && Y[i] > T - 40 && Y[i] < B + 40;
      /* الصلات: الأقوى أوضح. أثناء الحركة نرسم أقواها فقط ليبقى التحريك سلسًا. */
      const dim = on ? .12 : 1, near = z / fitZ, top = moving ? 3500 : m;
      const bucket = [[40, .5, 1.5], [12, .24, 1], [4, .12, .8], [0, .055, .7]]; let i = 0;
      const seg = []; for (const [lo] of bucket) { const s = i; while (i < top && D.e[i * 4 + 2] > lo) i++; seg.push([s, i]); }
      for (let q = 3; q >= 0; q--) { const [s, e] = seg[q]; g.beginPath(); for (let k = s; k < e; k++) { const a = D.e[k * 4], b = D.e[k * 4 + 1]; if (vis[a] && vis[b] && eOn(k) && (near < 2.2 || inV(a) || inV(b))) line(X[a], Y[a], X[b], Y[b]); } g.strokeStyle = `rgba(143,164,255,${Math.min(.8, bucket[q][1] * dim * Math.min(2, Math.sqrt(near)))})`; g.lineWidth = bucket[q][2] * lw; g.stroke(); }
      g.beginPath(); for (let k = 0; k < D.p.length; k += 3) { const a = D.p[k]; if (vis[a] && (book < 0 || D.p[k + 2] >> book & 1)) { g.moveTo(0, 0); g.lineTo(X[a], Y[a]); } } g.strokeStyle = `rgba(246,205,115,${.22 * dim})`; g.lineWidth = .8 * lw; g.stroke();
      g.beginPath(); for (let k = 0; k < D.z.length; k += 3) { const a = D.z[k], b = D.z[k + 1]; if (vis[a] && (book < 0 || b === book)) { const p = au(b); line(X[a], Y[a], ...p); } } g.strokeStyle = `rgba(252,246,232,${.13 * dim})`; g.lineWidth = .8 * lw; g.stroke();
      if (on) {
        const dn = new Map(), ribbon = (list, col, other) => { g.strokeStyle = col; for (const k of list) { const o = D.e[k * 4 + other]; if (!eOn(k) || !vis[o]) continue; g.lineWidth = (1 + Math.min(4, Math.sqrt(D.e[k * 4 + 2]) / 4)) * lw; g.beginPath(); line(X[D.e[k * 4]], Y[D.e[k * 4]], X[D.e[k * 4 + 1]], Y[D.e[k * 4 + 1]]); g.stroke(); } };
        ribbon(inn[sel], '#f6cd73', 0); ribbon(out[sel], '#74b4ff', 1); const p = pOf.get(sel); if (p && (book < 0 || p[1] >> book & 1)) { g.strokeStyle = '#f6cd73'; g.lineWidth = 2.6 * lw; g.beginPath(); g.moveTo(0, 0); g.lineTo(X[sel], Y[sel]); g.stroke(); }
        for (const [b, c] of zOf.get(sel) || []) if (book < 0 || b === book) { g.strokeStyle = '#fcf6e8'; g.lineWidth = (1 + Math.min(3, Math.sqrt(c) / 6)) * lw; g.beginPath(); line(X[sel], Y[sel], ...au(b)); g.stroke(); }
      }
      const min = 1.15 / z; for (let pass = 0; pass < 2; pass++) { const by = {}; for (let i = 0; i < n; i++) { const h = !on || hot[i]; if (!inV(i) || (pass ? !(vis[i] && h) : vis[i] && h)) continue; (by[C[i]] ||= []).push(i); } g.globalAlpha = pass ? 1 : .13; for (const c in by) { g.fillStyle = COL[c]; g.beginPath(); for (const i of by[c]) { const r = Math.max(min, R[i]); g.moveTo(X[i] + r, Y[i]); g.arc(X[i], Y[i], r, 0, TAU); } g.fill(); } } g.globalAlpha = 1;
      if (sel >= 0) { g.strokeStyle = '#fff'; g.lineWidth = 2.5 * lw; g.beginPath(); g.arc(X[sel], Y[sel], Math.max(min, R[sel]) + 4 * lw, 0, TAU); g.stroke(); }
      if (hov >= 0) { g.strokeStyle = '#fff'; g.lineWidth = 1.6 * lw; g.beginPath(); g.arc(X[hov], Y[hov], Math.max(min, R[hov]) + 3 * lw, 0, TAU); g.stroke(); }
      labels(on);
    };
    const labels = (on) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; const used = [], hit = (a, b, w, h) => used.some((q) => a < q[0] + q[2] && a + w > q[0] && b < q[1] + q[3] && b + h > q[1]);
      const pill = (t, cx, cy, font, bg, fg, pad = 12, hh = 30) => { g.font = font; const w = g.measureText(t).width + pad * 2; g.fillStyle = bg; g.beginPath(); g.roundRect(cx - w / 2, cy - hh / 2, w, hh, hh / 2); g.fill(); g.fillStyle = fg; g.fillText(t, cx, cy + 1); used.push([cx - w / 2, cy - hh / 2, w, hh]); };
      const pr = clamp(z * 105, 26, 120); g.shadowColor = '#f6cd73'; g.shadowBlur = 40; pill('النبي ﷺ', x, y, `700 ${clamp(pr * .42, 16, 40)}px Naskh,serif`, '#f6cd73', '#2a1d04', clamp(pr * .3, 10, 30), clamp(pr * .8, 28, 76)); g.shadowBlur = 0;
      books.forEach((b, k) => { const p = au(k); g.globalAlpha = book >= 0 && book !== k ? .35 : 1; pill(b.s, x + p[0] * z, y + p[1] * z, '600 15px Readex,sans-serif', '#fcf6e8', '#291f10', 14, 32); }); g.globalAlpha = 1;
      if (!on && z / fitZ < 5) { g.font = '500 12px Readex,sans-serif'; for (const [l, a, b] of D.b) { const cy = y - (a + b) / 2 * ay * z, w = g.measureText(RING[l]).width + 12; if (cy < 8 || cy > H - 8 || hit(x - w / 2, cy - 9, w, 18)) continue; used.push([x - w / 2, cy - 9, w, 18]); g.fillStyle = '#0b1022b8'; g.beginPath(); g.roundRect(x - w / 2, cy - 9, w, 18, 9); g.fill(); g.fillStyle = l === 1 ? '#f6cd73' : '#aab6dd'; g.fillText(RING[l], x, cy + 1); } }
      const put = (i, strong) => { const sx = x + X[i] * z, sy = y + Y[i] * z; if (sx < -60 || sx > W + 60 || sy < -20 || sy > H + 20) return; const r = Math.max(1.15, R[i] * z), f = strong ? 15 : clamp(10.5 + r * .22, 11.5, 17); g.font = `${strong || r > 14 ? 600 : 400} ${f}px Readex,sans-serif`; const t = name(id[i]), w = g.measureText(t).width + 6, inside = w < r * 1.9, cy = inside ? sy : sy + r + f * .75; if (hit(sx - w / 2, cy - f * .7, w, f * 1.4)) return; used.push([sx - w / 2, cy - f * .7, w, f * 1.4]); if (inside) { g.fillStyle = '#0b1022'; } else { g.strokeStyle = '#0b1022e6'; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeText(t, sx, cy); g.fillStyle = strong ? '#fff' : '#e4e9fb'; } g.fillText(t, sx, cy); };
      if (sel >= 0) put(sel, 1); if (hov >= 0 && hov !== sel) put(hov, 1);
      let c = 0; const cap = W < 700 ? 34 : 110; for (const i of order) { if (c > cap || (!on && R[i] * z < 3.4 && z < fitZ * 2)) break; if (!vis[i] || (on && !hot[i]) || i === sel || i === hov) continue; if (R[i] * z < 1.6 && z < fitZ * 5) break; const sx = x + X[i] * z, sy = y + Y[i] * z; if (sx < 0 || sx > W || sy < 0 || sy > H) continue; put(i); c++; }
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(draw); }, soon = () => { busy = performance.now() + 130; clearTimeout(soon.t); soon.t = setTimeout(ask, 150); ask(); };
    const keep = () => { const m = 120, ex = D.ra * ax * z, ey = D.ra * ay * z; x = clamp(x, m - ex, W - m + ex); y = clamp(y, m - ey, H - m + ey); };
    const zoom = (k, cx = W / 2, cy = H / 2) => { cancelAnimationFrame(anim); const v = clamp(z * k, fitZ * .7, 6); x = cx - (cx - x) * v / z; y = cy - (cy - y) * v / z; z = v; moved = true; keep(); soon(); };
    const fly = (tz, tx, ty) => { cancelAnimationFrame(anim); const s = [z, x, y], t0 = performance.now(), dur = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 520; const step = (t) => { const k = clamp((t - t0) / dur, 0, 1), e = 1 - (1 - k) ** 3; z = s[0] * (tz / s[0]) ** e; const w = Math.abs(tz - s[0]) < 1e-6 ? e : (z - s[0]) / (tz - s[0]); x = s[1] + (tx - s[1]) * w; y = s[2] + (ty - s[2]) * w; soon(); if (k < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step); };
    const all = () => { moved = false; resize(); const s = area(); fly(fitZ, s.i.l + s.w / 2, s.i.t + s.h / 2); };
    const find = (cx, cy, slack) => { const u = (cx - x) / z, v = (cy - y) / z; let best = -1, bd = 1e9; for (let i = 0; i < n; i++) { if (!vis[i] || (sel >= 0 && !hot[i] && R[i] * z < 3)) continue; const d = Math.hypot(X[i] - u, Y[i] - v) - R[i]; if (d < slack / z && d < bd) { bd = d; best = i; } } return best; };
    const hits = () => { hot.fill(0); if (sel < 0) return; hot[sel] = 1; for (const k of inn[sel]) if (eOn(k)) hot[D.e[k * 4]] = 1; for (const k of out[sel]) if (eOn(k)) hot[D.e[k * 4 + 1]] = 1; };
    const select = (k, go) => { sel = k === null ? -1 : ix.get(k) ?? -1; hits(); if (sel >= 0 && go) { moved = true; const s = area(), tz = Math.max(z, fitZ * 1.7); fly(tz, s.i.l + s.w / 2 - X[sel] * tz, s.i.t + s.h / 2 - Y[sel] * tz); } ask(); return sel >= 0; };
    fr.querySelector('.zoom').onclick = (e) => { const d = e.target.closest('button')?.dataset.z; if (d) d === '0' ? all() : zoom(d === '+' ? 1.5 : 1 / 1.5); };
    const at = (e) => { const r = fr.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    fr.addEventListener('wheel', (e) => { e.preventDefault(); point(-1); zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * .0024), ...at(e)); }, { passive: false });
    const F = new Map(); let drag = false, gap = null;
    const two = () => { const [a, b] = [...F.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
    const point = (i) => { if (i === hov) return; hov = i; cv.style.cursor = i >= 0 ? 'pointer' : ''; ask(); if (i < 0) return hover(null); const r = fr.getBoundingClientRect(), sx = r.left + x + X[i] * z, sy = r.top + y + Y[i] * z, q = R[i] * z + 3; hover(id[i], { isConnected: true, matches: () => hov === i && fr.isConnected, getBoundingClientRect: () => ({ left: sx - q, width: q * 2, top: sy - q, bottom: sy + q }) }); };
    cv.onpointerdown = (e) => { if (e.button > 0) return; cancelAnimationFrame(anim); if (!F.size) drag = false; F.set(e.pointerId, [...at(e), ...at(e)]); cv.setPointerCapture(e.pointerId); if (F.size === 2) { gap = two(); drag = true; } };
    cv.onpointermove = (e) => {
      const p = at(e), q = F.get(e.pointerId); if (!q) { if (e.pointerType === 'mouse') point(find(...p, 5)); return; }
      if (!drag && Math.hypot(p[0] - q[2], p[1] - q[3]) < 6) return; if (!drag) { drag = true; point(-1); } fr.classList.add('grab'); const dx = p[0] - q[0], dy = p[1] - q[1]; q[0] = p[0]; q[1] = p[1];
      if (F.size > 1) { const w = two(); x += w.m[0] - gap.m[0]; y += w.m[1] - gap.m[1]; zoom(w.d / gap.d, ...w.m); gap = w; } else { x += dx; y += dy; moved = true; keep(); soon(); }
    };
    cv.onpointerup = (e) => { const q = F.get(e.pointerId); F.delete(e.pointerId); if (F.size) return; fr.classList.remove('grab'); if (drag || !q) return; const i = find(...at(e), e.pointerType === 'mouse' ? 5 : 16); if (i >= 0) { hover(null); select(id[i]); onpick(id[i]); } else { select(null); onclear(); } };
    cv.onpointercancel = (e) => { F.delete(e.pointerId); fr.classList.remove('grab'); }; cv.onpointerleave = () => point(-1);
    resize(); mask(); home(); ask(); document.fonts?.load('600 15px Readex', 'ا').then(ask); document.fonts?.load('700 20px Naskh', 'ا').then(ask);
    const ro = new ResizeObserver(() => { if (!fr.isConnected) return ro.disconnect(); if (fr.clientWidth === W && fr.clientHeight === H) return; const k = z / fitZ, cx = (W / 2 - x) / (z * ax), cy = (H / 2 - y) / (z * ay); resize(); if (!moved) home(); else { z = fitZ * k; x = W / 2 - cx * z * ax; y = H / 2 - cy * z * ay; } ask(); }); ro.observe(fr);
    const deg = (list, b) => { let c = 0; for (const k of list) if (b < 0 || D.e[k * 4 + 3] >> b & 1) c++; return c; };
    return { select, all, refit: () => { if (!moved) all(); }, fit: () => { if (!moved) { resize(); home(); ask(); } }, filter: (b, t) => { book = b; test = t; mask(); hits(); ask(); let c = 0; for (const v of vis) c += v; return c; },
      links: () => { let c = 0; for (let k = 0; k < m; k++) if (eOn(k) && vis[D.e[k * 4]] && vis[D.e[k * 4 + 1]]) c++; return c; }, deg: (k, b = book) => { const i = ix.get(k); return i === undefined ? [0, 0] : [deg(inn[i], b), deg(out[i], b)]; },
      rank: (w, b, c = 10) => order.map((i) => [id[i], deg(w ? out[i] : inn[i], b)]).sort((p, q) => q[1] - p[1]).slice(0, c), at: (k) => { const i = ix.get(k); return [x + X[i] * z, y + Y[i] * z]; }, state: () => ({ z, fitZ, x, y }) };
  }
  return { mount, RING };
})();
