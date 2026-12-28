'use strict';
/* رسم خريطة السند: طرق (من الأعلى إلى الأسفل) تتحول إلى طبقات، وكل راوٍ يظهر مرة واحدة. */
const Graph = (() => {
  /* routes: مصفوفات مفاتيح. level(k): طبقة ثابتة اختيارية. */
  function build(routes, level) {
    const nodes = new Set(), edges = new Map(), dn = new Map(), up = new Map();
    const add = (m, a, b) => { if (!m.has(a)) m.set(a, new Set()); m.get(a).add(b); };
    const reach = (a, b) => { const q = [a], s = new Set(q); while (q.length) { const x = q.pop(); if (x === b) return true; for (const y of dn.get(x) || []) if (!s.has(y)) { s.add(y); q.push(y); } } return false; };
    routes.forEach((r, i) => r.forEach((k, j) => {
      nodes.add(k); if (!j) return;
      const a = r[j - 1], id = a + '>' + k;
      if (!edges.has(id)) { edges.set(id, { a, b: k, r: new Set() }); if (a !== k && !reach(k, a)) { add(dn, a, k); add(up, k, a); } }
      edges.get(id).r.add(i);
    }));
    const L = new Map(), depth = (k) => { if (L.has(k)) return L.get(k); L.set(k, 0); let d = 0; for (const p of up.get(k) || []) d = Math.max(d, depth(p) + 1); L.set(k, d); return d; };
    for (const k of nodes) level ? L.set(k, level(k)) : depth(k);
    // اسحب كل راوٍ إلى أسفل حتى يقترب من تلميذه، كي لا تطول الخطوط.
    if (!level) for (const k of [...nodes].sort((a, b) => L.get(b) - L.get(a))) { const c = [...(dn.get(k) || [])].map((x) => L.get(x)); if (c.length && (up.get(k) || new Set()).size) L.set(k, Math.min(...c) - 1); }
    return { nodes: [...nodes], edges: [...edges.values()], L };
  }
  function layout(g, W, H, gx, gy) {
    const vals = [...new Set(g.nodes.map((k) => g.L.get(k)))].sort((a, b) => a - b), rows = vals.map((v) => g.nodes.filter((k) => g.L.get(k) === v));
    const X = new Map(), nb = new Map(g.nodes.map((k) => [k, []])), ri = new Map();
    rows.forEach((r, i) => r.forEach((k, j) => { ri.set(k, i); X.set(k, (j - (r.length - 1) / 2) * (W + gx)); }));
    for (const e of g.edges) if (ri.get(e.a) !== ri.get(e.b)) { nb.get(e.a).push(e.b); nb.get(e.b).push(e.a); }
    const step = W + gx;
    for (let t = 0; t < 26; t++) {
      const order = t % 2 ? rows.slice().reverse() : rows;
      for (const r of order) {
        const want = new Map(r.map((k) => { const n = nb.get(k).filter((x) => (t % 2 ? ri.get(x) > ri.get(k) : ri.get(x) < ri.get(k)) || t > 20); return [k, n.length ? n.reduce((s, x) => s + X.get(x), 0) / n.length : X.get(k)]; }));
        r.sort((a, b) => want.get(a) - want.get(b));
        // تباعد أدنى مع أقل إزاحة ممكنة عن الموضع المطلوب.
        const bl = [];
        r.forEach((k, i) => { let b = { s: want.get(k) - i * step, n: 1 }; while (bl.length && bl[bl.length - 1].s / bl[bl.length - 1].n >= b.s / b.n) { const p = bl.pop(); b = { s: b.s + p.s, n: b.n + p.n }; } bl.push(b); });
        let i = 0; for (const b of bl) for (let j = 0; j < b.n; j++, i++) X.set(r[i], b.s / b.n + i * step);
      }
    }
    const mn = Math.min(...X.values()), mx = Math.max(...X.values());
    const pos = new Map(g.nodes.map((k) => [k, { x: X.get(k) - mn + 14, y: ri.get(k) * (H + gy) + 14 }]));
    return { pos, w: mx - mn + W + 28, h: rows.length * (H + gy) - gy + 28 };
  }
  /* الاتجاه: 'v' من الأعلى إلى الأسفل، و'h' من اليمين إلى اليسار. */
  function place(g, o, dir) {
    if (dir === 'v') { const l = layout(g, o.W, o.H, o.gx, o.gy); return { ...l, dir }; }
    const l = layout(g, o.H, o.W, o.gx, o.gy * 1.3), pos = new Map(); for (const [k, p] of l.pos) pos.set(k, { x: l.h - p.y - o.W, y: p.x }); return { pos, w: l.h, h: l.w, dir };
  }
  /* املأ المساحة الفارغة بمباعدة الصفوف أو الأعمدة، دون تكبير الخانات. */
  function spread(l, o, vw, vh) {
    const s = Math.min(vw / l.w, vh / l.h, 1), f = (have, size, node) => (size - node - 28 < 1 ? 1 : Math.max(1, Math.min(1.9, (have / s - node - 28) / (size - node - 28)))), fx = f(vw, l.w, o.W), fy = f(vh, l.h, o.H);
    const pos = new Map(); for (const [k, p] of l.pos) pos.set(k, { x: 14 + (p.x - 14) * fx, y: 14 + (p.y - 14) * fy });
    return { pos, dir: l.dir, w: (l.w - o.W - 28) * fx + o.W + 28, h: (l.h - o.H - 28) * fy + o.H + 28 };
  }
  const ZMAX = 2.2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /* node(k) ترجع {cls, html, label}.
     fill: الرسم يملأ ارتفاع مكانه وتُختار له الجهة الأنسب، وإلا فارتفاعه بقدر محتواه.
     free(): هل تتحكم العجلة والإصبع الواحد في الرسم؟ inset(): ما تغطيه اللوحات فوق الرسم. */
  function mount(box, routes, { node, onpick, onclear, level, weight, W = 148, H = 70, gx = 14, gy = 40, fill = false, free = () => false, inset = () => ({}), tools = '' }) {
    const o = { W, H, gx, gy }, g = build(routes, level), base = fill ? [place(g, o, 'v'), place(g, o, 'h')] : [place(g, o, 'v')];
    const fr = document.createElement('div'); fr.className = 'frame' + (fill ? ' fill' : '');
    fr.innerHTML = `<div class="g"><svg width="1" height="1" aria-hidden="true">${g.edges.map((e) => `<path style="--w:${(weight ? weight(e) : 1.6).toFixed(2)}"/>`).join('')}</svg>${g.nodes.map((k, i) => { const n = node(k); return `<button class="nd ${n.cls}" data-i="${i}" style="--k:${i};width:${W}px;height:${H}px" aria-label="${n.label}">${n.html}</button>`; }).join('')}</div><div class="zoom"><button data-z="+" aria-label="تقريب">+</button><button data-z="-" aria-label="إبعاد">−</button><button data-z="0">الكل</button>${tools}</div>`;
    box.replaceChildren(fr);
    const el = fr.firstChild, btns = [...el.querySelectorAll('.nd')], ps = [...el.querySelectorAll('path')];
    let l, z = 1, x = 0, y = 0, moved = false, zmin = .2;
    const size = () => { const i = { l: 10, r: 10, t: 10, b: 10, ...inset() }; return { i, w: Math.max(120, fr.clientWidth - i.l - i.r), h: Math.max(120, fr.clientHeight - i.t - i.b) }; };
    const curve = (e) => {
      const a = l.pos.get(e.a), b = l.pos.get(e.b), n = (v) => v.toFixed(1);
      if (l.dir === 'v') {
        const x1 = a.x + W / 2, x2 = b.x + W / 2; if (Math.abs(a.y - b.y) < 2) { const yb = a.y + H, d = yb + gy * .7; return `M${n(x1)} ${n(yb)}C${n(x1)} ${n(d)} ${n(x2)} ${n(d)} ${n(x2)} ${n(yb)}`; }
        const dn = b.y > a.y, y1 = dn ? a.y + H : a.y, y2 = dn ? b.y : b.y + H, m = (y1 + y2) / 2; return `M${n(x1)} ${n(y1)}C${n(x1)} ${n(m)} ${n(x2)} ${n(m)} ${n(x2)} ${n(y2)}`;
      }
      const y1 = a.y + H / 2, y2 = b.y + H / 2; if (Math.abs(a.x - b.x) < 2) { const d = a.x - gy * .9; return `M${n(a.x)} ${n(y1)}C${n(d)} ${n(y1)} ${n(d)} ${n(y2)} ${n(a.x)} ${n(y2)}`; }
      const lf = b.x < a.x, x1 = lf ? a.x : a.x + W, x2 = lf ? b.x + W : b.x, m = (x1 + x2) / 2; return `M${n(x1)} ${n(y1)}C${n(m)} ${n(y1)} ${n(m)} ${n(y2)} ${n(x2)} ${n(y2)}`;
    };
    const paint = () => {
      // لا يخرج الرسم كله من الشاشة مهما سُحب.
      const m = 90; x = clamp(x, m - l.w * z, fr.clientWidth - m); y = clamp(y, m - l.h * z, fr.clientHeight - m);
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${z.toFixed(4)})`; el.classList.toggle('far', z < .62);
    };
    const arrange = () => {
      const s = size();
      if (fill) { const small = fr.clientWidth < 700, k = (b) => Math.min(s.w / b.w, s.h / b.h); l = spread(small ? base[0] : base.reduce((a, b) => (k(b) > k(a) * 1.06 ? b : a)), o, s.w, s.h); } else l = base[0];
      g.nodes.forEach((k, i) => { const p = l.pos.get(k); btns[i].style.left = p.x + 'px'; btns[i].style.top = p.y + 'px'; }); ps.forEach((p, i) => p.setAttribute('d', curve(g.edges[i])));
    };
    const all = () => { const s = size(); return Math.min(1.15, s.w / l.w, fill ? s.h / l.h : 1); };
    const center = (v) => { const s = size(); z = v; x = s.i.l + (s.w - l.w * z) / 2; y = s.i.t + (s.h - l.h * z) / 2; paint(); };
    /* البداية: الكل إن كان مقروءًا، وإلا فتكبير يُقرأ من أول الشبكة. */
    const start = (whole) => {
      moved = false; arrange(); const f = all(); zmin = Math.min(f * .8, .5);
      const v = whole ? f : Math.max(f, fr.clientWidth < 700 ? .62 : .45); if (!fill) fr.style.height = Math.ceil(l.h * v + 20) + 'px';
      center(v); if (v > f * 1.02) { const p = l.pos.get(g.nodes[0]), s = size(); if (l.w * z > s.w) x = l.dir === 'h' ? fr.clientWidth - s.i.r - l.w * z : s.i.l + s.w / 2 - (p.x + W / 2) * z; if (l.h * z > s.h) y = l.dir === 'v' ? s.i.t : s.i.t + s.h / 2 - (p.y + H / 2) * z; paint(); }
    };
    const zoom = (k, cx = fr.clientWidth / 2, cy = fr.clientHeight / 2) => { const n = clamp(z * k, zmin, ZMAX); x = cx - (cx - x) * n / z; y = cy - (cy - y) * n / z; z = n; moved = true; window.graphHover?.(null); paint(); };
    fr.querySelector('.zoom').onclick = (e) => { const d = e.target.closest('button')?.dataset.z; if (d) d === '0' ? start(true) : zoom(d === '+' ? 1.3 : 1 / 1.3); };
    const at = (e) => { const r = fr.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    fr.addEventListener('wheel', (e) => { if (!free() && !e.ctrlKey) return; e.preventDefault(); zoom(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * .0021), ...at(e)); }, { passive: false });
    const F = new Map(); let drag = false, stop = false, gap = 0;
    const two = () => { const [a, b] = [...F.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; };
    fr.onpointerdown = (e) => { if (e.target.closest('.zoom') || e.button > 0) return; if (!F.size) { drag = false; stop = false; } F.set(e.pointerId, [...at(e), ...at(e)]); if (F.size === 2) { gap = two(); drag = true; } };
    fr.onpointermove = (e) => {
      const q = F.get(e.pointerId); if (!q) return; const [a, b] = at(e);
      if (!drag && Math.hypot(a - q[2], b - q[3]) < 7) return;
      if (!drag) { drag = true; window.graphHover?.(null); } stop = true; if (!fr.hasPointerCapture(e.pointerId)) fr.setPointerCapture(e.pointerId); fr.classList.add('grab');
      const dx = a - q[0], dy = b - q[1]; q[0] = a; q[1] = b;
      if (F.size > 1) { const n = two(); x += n.m[0] - gap.m[0]; y += n.m[1] - gap.m[1]; zoom(n.d / gap.d, ...n.m); gap = n; } else { x += dx; y += dy; moved = true; paint(); }
    };
    fr.onpointerup = fr.onpointercancel = (e) => { F.delete(e.pointerId); if (!F.size) { drag = false; fr.classList.remove('grab'); } };
    fr.addEventListener('click', (e) => { if (stop) { stop = false; e.stopPropagation(); e.preventDefault(); return; } if (!e.target.closest('button')) { keep = null; light(null); onclear?.(); } }, true);
    fr.addEventListener('dragstart', (e) => e.preventDefault());
    const show = (k) => { const p = l.pos.get(k), s = size(); if (!p) return; const a = x + p.x * z, b = y + p.y * z; if (a < s.i.l) x += s.i.l + 20 - a; if (a + W * z > s.i.l + s.w) x -= a + W * z - s.i.l - s.w + 20; if (b < s.i.t) y += s.i.t + 20 - b; if (b + H * z > s.i.t + s.h) y -= b + H * z - s.i.t - s.h + 20; paint(); };
    const light = (keys, test, down) => { el.classList.toggle('dim', !!keys); btns.forEach((b, i) => b.classList.toggle('on', !!keys && keys.has(g.nodes[i]))); ps.forEach((p, i) => { const on = !!keys && test(g.edges[i]); p.classList.toggle('on', on); p.classList.toggle('dn', on && !!down?.(g.edges[i])); }); };
    /* الخطوط فوق الراوي (شيوخه) ذهبية، وتحته (تلاميذه) زرقاء. */
    const through = (k) => { const rs = new Set(), ks = new Set(); routes.forEach((r, i) => { if (r.includes(k)) { rs.add(i); r.forEach((q) => ks.add(q)); } }); light(ks, (e) => [...e.r].some((i) => rs.has(i)), (e) => e.a === k || (e.b !== k && [...e.r].some((i) => rs.has(i) && routes[i].indexOf(e.a) >= routes[i].indexOf(k)))); return rs.size; };
    let keep = null; const hover = (k, b) => window.graphHover?.(k, b);
    btns.forEach((b, i) => {
      const k = g.nodes[i]; b.onclick = () => onpick(k, b); b.onfocus = () => { if (b.matches(':focus-visible')) show(k); };
      b.onpointerenter = (e) => { if (e.pointerType === 'mouse' && !F.size) { through(k); hover(k, b); } }; b.onpointerleave = () => { if (F.size) return; keep === null ? light(null) : through(keep); hover(null); };
    });
    start(); let was = fr.clientWidth + 'x' + fr.clientHeight;
    const ro = new ResizeObserver(() => { if (!fr.isConnected) return ro.disconnect(); const n = fr.clientWidth + (fill ? 'x' + fr.clientHeight : ''); if (was.startsWith(n) && (!fill || was === n)) return; was = n + (fill ? '' : 'x'); start(); }); ro.observe(fr);
    return { through: (k) => { keep = k; return k !== null ? through(k) : light(null); }, g, light, show, fit: () => { if (!moved) start(); }, reset: () => start() };
  }
  return { build, mount };
})();
