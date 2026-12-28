'use strict';
/* المقارنة الآلية لروايات أي حديث: تقسيم المتن إلى أجزاء، ثم البحث عن كل جزء وعن الألفاظ البديلة والزيادات في بقية الروايات.
   حساب كلمات فقط: لا يحكم بأن الروايات حديث واحد، ولا يرجّح لفظًا على لفظ. */
const Variants = (() => {
  const N = (w) => w.replace(/[\u064b-\u0652\u0640\u0670\u06d6-\u06ed]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^ء-ي]/g, '');
  const stem = (w) => { let s = N(w); if (s.length > 3) s = s.replace(/^[وف](?=...)/, ''); return s.length > 4 ? s.replace(/^(بال|كال|لل|ال)/, '') : s; };
  const STOP = new Set('من اذ في عن علي الي ان انه انها ما لا لم لن قد هو هي هم هذا هذه ذلك تلك ثم او اذا حتي كان كانت يكون قال قالت قلت فقال يقول نبي رسول الله له لها لهم به بها فيه فيها منه منها عليه عليها اليه وهو وهي يا ايها الذي التي بن ابن ابو ابي ابا وسلم صلي كل بعد قبل عند مع اي الا اني انا انما فان وان ولا وما وعن وفي ومن وعلي والي'.split(' ').map(stem));
  const wt = (s) => (STOP.has(s) ? .25 : 1), sum = (a) => a.reduce((n, s) => n + wt(s), 0);
  const REF = /(^| )(ب?مثله|ب?نحوه|بمعناه|معناه|مثل حديث|نحو حديث|بمثل حديث|بنحو حديث|بمثل معناه|وساق الحديث|بهذا الاسناد|بهذا الحديث|فذكر الحديث|فذكره|الحديث بطوله)( |$)/;
  /* المتن وحده، بلا كلام المؤلف بعده */
  const text = (x) => { x = x.replace(/\{\d+\|([^}]*)\}/g, '$1'); if (x.includes('\x01')) return x.split('\x01').slice(1).map((p) => p.split('\x02')[0]).join(' '); const i = x.indexOf('«'), j = x.lastIndexOf('»'); return i < 0 ? '' : x.slice(i, j > i ? j + 1 : undefined); };
  /* كلام أصحاب السنن بعد المتن، وقد يقع داخل علامات المتن في بيانات المصدر */
  const D = '[\u064b-\u0652]*', lit = (t) => [...t].map((c) => (c === ' ' ? '\\s+' : c + D)).join('');
  const TAIL = { d: ['قال أبو داود', 'وبعضهم يزيد على بعض'], t: ['قال أبو عيسى', 'هذا حديث حسن', 'هذا حديث صحيح', 'هذا حديث غريب', 'حديث حسن صحيح', 'وفي الباب عن'], n: ['قال أبو عبد الرحمن', 'رواه ابن إسحاق'], q: ['قال أبو عبد الله', 'قال أبو الحسن', 'قال أبو إسحاق'], b: ['قال أبو عبد الله'], m: [] };
  const TR = Object.fromEntries(Object.entries(TAIL).map(([k, l]) => [k, l.length ? new RegExp(l.map(lit).join('|')) : null]));
  const N3 = (t) => t.split(/\s+/).map(N).join(' '), ISN = /(^| )(و?حدثنا|و?حدثني|و?اخبرنا|و?اخبرني|تابعه)( |$)/;
  const body = (r) => { let t = text(r.x); const q = TR[r.b?.c ?? r.b], i = q ? t.search(q) : -1; if (i > 24) t = t.slice(0, i);
    const e = t.lastIndexOf('»'); if (e > 24 && ISN.test(N3(t.slice(e)))) t = t.slice(0, e + 1); /* سند آخر بعد المتن */
    return t.replace(/[\s،.(-]*م[\u064b-\u0652]*خ[\u064b-\u0652]*ت[\u064b-\u0652]*ص[\u064b-\u0652]*ر[\u064b-\u0652]*[ً.)»\s]*$/, ''); };
  const parse = (r) => { const raw = body(r).replace(/\([٠-٩\d]+\)/g, ' ').replace(/\s+([.،؛:؟!»])/g, '$1').split(/\s+/).filter(Boolean), W = []; for (const w of raw) { const s = stem(w); if (s) W.push({ w, s, end: /[،.؛:؟!»]["»)]*$/.test(w) }); else if (W.length) W.at(-1).w += ' ' + w; } return W; };
  const near = (a, b) => { if (a === b) return true; if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; let j = 0; while (j < Math.min(a.length, b.length) - i && a.at(-1 - j) === b.at(-1 - j)) j++; return Math.max(a.length, b.length) - i - j <= 1; };
  function align(a, b) {
    const n = a.length, m = b.length, T = Array.from({ length: n + 1 }, () => new Float32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = Math.max(T[i + 1][j], T[i][j + 1], near(a[i].s, b[j].s) ? T[i + 1][j + 1] + wt(a[i].s) : 0);
    const P = []; let i = 0, j = 0;
    while (i < n && j < m) { if (near(a[i].s, b[j].s) && T[i][j] === Math.fround(T[i + 1][j + 1] + wt(a[i].s))) P.push([i++, j++]); else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
    return P;
  }
  /* أجزاء عند علامات الترقيم، لا تزيد على max */
  function segs(W, max) {
    const size = Math.max(3, Math.ceil(W.length / max)), out = []; let a = 0;
    for (let i = 0; i < W.length; i++) { const n = i - a + 1; if ((W[i].end && n >= size) || n >= Math.max(12, size * 2)) { out.push([a, i + 1]); a = i + 1; } }
    if (a < W.length) { if (out.length && (W.length - a < 3 || out.length >= max)) out.at(-1)[1] = W.length; else out.push([a, W.length]); }
    return out.slice(0, max - 1).concat(out.length >= max ? [[out[max - 1][0], W.length]] : []);
  }
  const str = (W, a, b) => W.slice(a, b).map((x) => x.w).join(' ').replace(/^[«»،.؛:\s]+|[«»،؛:.\s]+$/g, '');
  function run(base, others) {
    const B0 = parse(base), B = REF.test(N2(base.x)) && B0.length < 30 ? [] : B0, S = segs(B, 8), rows = [], subs = new Map(), adds = [];
    const all = sum(B.map((x) => x.s));
    for (const r of others) {
      const O = parse(r), plain = N2(r.x), ref = REF.test(plain) && O.length < 30, P = align(B, O), hit = new Set(P.map((p) => p[0])), hb = new Set(P.map((p) => p[1]));
      const bag = (l, o) => { const t = sum(l.map((x) => x.s)); return t ? sum(l.filter((x) => o.some((y) => near(x.s, y.s))).map((x) => x.s)) / t : 0; };
      const got = sum(P.map((p) => B[p[0]].s)), cov = all ? got / all : 0, own = O.length ? got / sum(O.map((x) => x.s)) : 0, far = !ref && Math.max(cov, own) < .34;
      const cells = S.map(([a, b]) => { const l = B.slice(a, b), t = sum(l.map((x) => x.s)), v = t ? sum(l.filter((_, i) => hit.has(a + i)).map((x) => x.s)) / t : 0, n = O.length < 160 ? bag(l, O) : 0; return v >= .6 ? 2 : n >= .8 && b - a >= 4 && l.filter((x) => !STOP.has(x.s)).length >= 3 ? 3 : v >= .3 ? 1 : 0; });
      rows.push({ r, ref, far, cells, cov });
      if (ref || far) continue;
      for (let k = 1; k < P.length; k++) {
        const [i0, j0] = P[k - 1], [i1, j1] = P[k], n = i1 - i0 - 1, m = j1 - j0 - 1;
        if (n < 1 || m < 1 || n > 2 || m > 2) continue;
        /* كلمتان مقابل كلمتين: كل كلمة وحدها */
        const Q = n === m && n === 2 ? [[i0 + 1, i0 + 2, j0 + 1, j0 + 2], [i0 + 2, i1, j0 + 2, j1]] : [[i0 + 1, i1, j0 + 1, j1]];
        for (const [p, q, u, v] of Q) {
          const x = B.slice(p, q), y = O.slice(u, v);
          if (![x, y].every((l) => l.some((w) => !STOP.has(w.s))) || x.some((w) => y.some((z) => w.s.slice(0, 3) === z.s.slice(0, 3)))) continue;
          if (y.some((w) => !STOP.has(w.s) && B.some((z) => near(w.s, z.s))) || x.some((w) => !STOP.has(w.s) && O.some((z) => near(w.s, z.s)))) continue; /* تقديم وتأخير، لا بديل */
          const key = p + '-' + q, z = subs.get(key) || { p, q, alt: new Map() }, kk = y.map((w) => w.s).join(' '), t = z.alt.get(kk) || { t: str(y, 0, y.length), g: [] };
          if (!t.g.includes(r.g)) t.g.push(r.g); z.alt.set(kk, t); subs.set(key, z);
        }
      }
      let a = 0; const cut = []; O.forEach((x, i) => { if (x.end || i === O.length - 1 || i - a >= 13) { cut.push([a, i + 1]); a = i + 1; } });
      let run = null; const fl = () => { if (run && run[1] - run[0] >= 3 && O.slice(run[0], run[1]).filter((x) => !STOP.has(x.s)).length >= 2 && !ISN.test(O.slice(run[0], run[1]).map((x) => N(x.w)).join(' '))) adds.push({ l: O.slice(run[0], run[1]), t: str(O, run[0], run[1]), g: r.g }); run = null; };
      for (const [p, q] of cut) { const l = O.slice(p, q), t = sum(l.map((x) => x.s)), v = sum(l.filter((_, i) => hb.has(p + i)).map((x) => x.s)) / t; if (v <= .34 && bag(l, B) <= .5) { if (run && q - run[0] <= 16) run[1] = q; else { fl(); run = [p, q]; } } else fl(); } fl();
    }
    const G = []; adds.sort((a, b) => a.l.length - b.l.length);
    const sim = (a, b) => { const t = sum(a.map((x) => x.s)); return sum(a.filter((x) => b.some((y) => near(x.s, y.s))).map((x) => x.s)) / t; };
    for (const x of adds) { const q = G.find((z) => sim(x.l, z.l) >= .6 && sim(z.l, x.l) >= .6); if (q) { if (!q.g.includes(x.g)) q.g.push(x.g); } else G.push({ l: x.l, t: x.t, g: [x.g] }); }
    G.sort((a, b) => b.g.length - a.g.length || a.l.length - b.l.length);
    const cmp = rows.filter((q) => !q.ref && !q.far);
    const V = [...subs.values()].map((z) => ({ pre: str(B, Math.max(0, z.p - 2), z.p), w: str(B, z.p, z.q), post: str(B, z.q, z.q + 2), alt: [...z.alt.values()].sort((a, b) => b.g.length - a.g.length) })).sort((a, b) => b.alt.reduce((n, q) => n + q.g.length, 0) - a.alt.reduce((n, q) => n + q.g.length, 0));
    const only = cmp.length ? S.map((s, i) => i).filter((i) => cmp.every((q) => !q.cells[i])) : [];
    return { words: B.length, parts: S.map(([a, b]) => B.slice(a, b).map((x) => x.w).join(' ')), rows, subs: V, adds: G, only, cmp: cmp.length };
  }
  const N2 = (x) => x.replace(/\{\d+\|([^}]*)\}/g, '$1').split(/\s+/).map(N).filter(Boolean).join(' ');
  return { run, body };
})();

async function autoCompare(box, r, same, auto) {
  const first = 24, MK = ['', '~', '✓', '⇅'], MT = ['لم يرد في هذا اللفظ', 'ورد بعضه', 'ورد', 'ورد بترتيب مختلف'], my = runId;
  let more = same.length > first, picked = null;
  const refs = (l, name) => l.slice(0, 3).map((g) => `<button class="lk" data-cmp="${g}">${esc(name.get(g))}</button>`).join('، ') + (l.length > 3 ? ` <span class="small soft">${l.length === 4 ? 'وموضع آخر' : 'و' + ar(l.length - 3) + ' غيرها'}</span>` : '');
  const draw = async () => {
    box.innerHTML = '<h2>قارن الروايات</h2><p class="load">نقارن ألفاظ الروايات…</p>';
    const list = await Promise.all((more ? same.slice(0, first) : same).map(rec)); if (my !== runId) return;
    const z = Variants.run(r, list), rows = z.rows.slice().sort((a, b) => (a.ref || a.far) - (b.ref || b.far));
    const seen = new Map(), name = new Map(); /* في مسلم أكثر من طريق تحت الرقم الواحد */
    for (const x of [r, ...list]) { const c = cite(x).replace('، حديث', ''), k = (seen.get(c) || 0) + 1; seen.set(c, k); name.set(x.g, k > 1 ? `${c} (موضع ${ar(k)})` : c); }
    const ref = !z.words, subs = z.subs.slice(0, 6), adds = z.adds.slice(0, 5), only = z.only;
    const table = z.words && z.cmp ? `<div><h3>كل الروايات في نظرة واحدة</h3><p class="small soft">قسمنا متن هذه الرواية إلى أجزاء. اضغط على أي رواية لتقارنها بها كلمة كلمة.</p></div>
    <ol class="pt">${z.parts.map((p) => `<li>${esc(p)}</li>`).join('')}</ol>
    <div class="all" style="--k:${z.parts.length}"><div class="rw hd"><span class="small soft">الرواية</span>${z.parts.map((_, i) => `<b>${ar(i + 1)}</b>`).join('')}</div>${rows.map((q) => `<button class="rw" data-cmp="${q.r.g}"><span>${esc(name.get(q.r.g))}${q.ref ? '<small>أحال على رواية قبلها</small>' : q.far ? '<small>لفظه بعيد عن هذا</small>' : ''}</span>${q.cells.map((c, i) => `<i class="${q.ref ? 'h' : ['', 'p', 'y', 'w'][c]}" role="img" aria-label="الجزء ${ar(i + 1)}: ${q.ref ? 'أحال على ما قبله' : MT[c]}">${q.ref ? '' : MK[c]}</i>`).join('')}</button>`).join('')}</div>
    <div class="lg"><span style="--g:#7fe0b4"><i></i>ورد</span><span style="--g:#f6cd73"><i></i>ورد بعضه</span><span style="--g:#ffab91"><i></i>ورد بترتيب مختلف</span><span style="--g:transparent"><i style="border:1px solid #8b98c9"></i>لم يرد في هذا اللفظ</span></div>
    <p class="small soft">عدم ذكر الجزء في رواية لا يعني نفيه، فالراوي قد يختصر، والمصنف قد يقطّع الحديث على الأبواب. ${link(1565, 93, 'نزهة النظر، ص97')} ${link(22870, 214, 'مقدمة ابن الصلاح، ص217')}</p>` : `<div class="all">${rows.map((q) => `<button class="rw one" data-cmp="${q.r.g}"><span>${esc(name.get(q.r.g))}</span></button>`).join('')}</div>`;
    box.innerHTML = `<div class="cx"><div><h2>قارن الروايات</h2><p class="soft">${auto ? 'مواضع متشابهة اللفظ عن الصحابي نفسه، جمعناها آليًا.' : 'المواضع الأخرى المرتبطة بهذا الحديث.'} والمقارنة حساب للكلمات: لا تحكم على لفظ، ولا تقول أيّها أصح.</p>${r.g !== META.demo && same.includes(META.demo) ? `<p><a class="btn" href="#h-${META.demo}">افتح المقارنة التفصيلية لهذا الحديث</a></p>` : ''}</div>
    ${ref ? '<p class="card">لم يسق المؤلف هنا متنًا كاملًا، وأحال على رواية أخرى. اختر رواية من القائمة لتقرأ لفظها.</p>' : !z.cmp ? '<p class="card">المواضع المرتبطة بهذا الحديث أحالت على غيرها أو لفظها بعيد عنه، فلا يصلح لها جدول. اختر أي موضع لتقرأه بجانب هذا.</p>' : `<h3>أهم الاختلافات</h3>${subs.length || adds.length || only.length ? `<div class="says">
      ${subs.length ? `<div class="leaf"><b>لفظ مكان لفظ</b>${subs.map((v) => `<div><p class="q">${esc(v.pre)} <em>${esc(v.w)}</em> ${esc(v.post)}</p>${v.alt.slice(0, 4).map((a) => `<p>وجاء <em class="b">${esc(a.t)}</em> في ${refs(a.g, name)}</p>`).join('')}</div>`).join('')}</div>` : ''}
      ${adds.length ? `<div class="leaf"><b>في روايات أخرى، وليس هنا</b>${adds.map((a) => `<div><p class="q">«${esc(a.t)}»</p><p>${refs(a.g, name)}</p></div>`).join('')}</div>` : ''}
      ${only.length ? `<div class="leaf"><b>هنا، ولم نجده في الروايات المعروضة</b>${only.slice(0, 5).map((i) => `<p class="q">«${esc(z.parts[i].replace(/^[«\s]+|[»،؛:.\s]+$/g, ''))}»</p>`).join('')}</div>` : ''}</div>` : '<p class="card">الألفاظ متقاربة جدًا، ولم نجد اختلافًا ظاهرًا غير الصيغة أو الترتيب.</p>'}`}
    <div id="cmp"></div>${table}${more ? `<button class="btn" id="cmore">أضف بقية الروايات (${ar(same.length - first)})</button>` : ''}</div>`;
    if ($('#cmore', box)) $('#cmore', box).onclick = () => { more = false; draw().catch(fail); };
    if (picked) pickOne(picked);
  };
  const fail = () => { box.innerHTML = '<h2>قارن الروايات</h2><p class="load">تعذّر تحميل الروايات. تأكد من الاتصال، ثم حدّث الصفحة.</p>'; };
  const pickOne = async (g) => {
    picked = g; const x = await rec(+g), [A, B] = diff(Variants.body(r) || plain(r.x), Variants.body(x) || plain(x.x)), col = (q, t) => `<div class="hadith li"><p class="bab"><b>${esc(cite(q))}</b></p><p class="matn">${t}</p>${q === r ? '' : `<a class="btn" href="#h-${g}">افتح الحديث وسنده</a>`}</div>`;
    $('#cmp', box).innerHTML = `<div class="two">${col(r, A)}${col(x, B)}</div><p class="soft small">الملوّن ورد في رواية دون الأخرى، أو جاء في موضع مختلف.</p>`;
    $$('.rw[data-cmp]', box).forEach((q) => q.setAttribute('aria-current', String(q.dataset.cmp === String(g))));
  };
  box.onclick = async (e) => { const g = e.target.closest('[data-cmp]')?.dataset.cmp; if (!g) return; try { await pickOne(g); $('#cmp', box).scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch { toast('تعذّر التحميل، حاول مرة أخرى'); } };
  await draw().catch(fail);
}
if (typeof module !== 'undefined') module.exports = Variants;
