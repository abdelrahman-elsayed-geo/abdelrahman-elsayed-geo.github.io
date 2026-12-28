'use strict';
/* مدارات الحديث: صفحة واحدة، والعنوان بعد # يحدد القسم. البيانات في data/ وتُحمَّل عند الحاجة. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ar = (n) => Number(n).toLocaleString('ar-EG', { useGrouping: n > 9999 });
const ad = (s) => String(s).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const nd = (s) => s.replace(/[\u064b-\u0652\u0640\u0670\u06d6-\u06ed]/g, '');
const store = (k, v) => { try { return v === undefined ? localStorage.getItem('hadith.' + k) : localStorage.setItem('hadith.' + k, v); } catch { return null; } };
const cache = new Map();
const get = (p) => { if (!cache.has(p)) cache.set(p, fetch('data/' + p).then((r) => { if (!r.ok) throw Error(r.status); return r.json(); }).catch((e) => { cache.delete(p); throw e; })); return cache.get(p); };
const undelta = (a) => { let s = 0; return a.map((x) => (s += x)); };
const view = $('#view'), sheet = $('#sheet'), tip = $('#tip');
let META, NAR = new Map(), mode = store('mode') === '1' ? 1 : 0, runId = 0;

const GR = { c: ['صحابي', 'الصحابة'], a: ['ثقة وما فوقها', 'ثقة وما فوقها'], s: ['صدوق', 'صدوق ونحوه'], m: ['مقبول', 'مقبول'], k: ['مجهول أو مستور', 'مجهول أو مستور'], l: ['ضعيف أو ليّن', 'ضعيف أو ليّن'], x: ['متروك أو متهم', 'متروك أو متهم'], n: ['غير مصنّف', 'غير مصنّف'] };
const TB = ['', 'الصحابة', 'كبار التابعين', 'الثالثة: أوساط التابعين', 'الرابعة: تلي أوساط التابعين', 'الخامسة: صغار التابعين', 'السادسة: عاصروا صغار التابعين', 'السابعة: كبار أتباع التابعين', 'الثامنة: أوساط أتباع التابعين', 'التاسعة: صغار أتباع التابعين', 'العاشرة: كبار الآخذين عن أتباع التابعين', 'الحادية عشرة: أوساطهم', 'الثانية عشرة: صغارهم'];
const SRC = { 1681: 'صحيح البخاري، ط السلطانية', 711: 'صحيح مسلم، ط التركية', 654: 'سنن أبي داود، مع عون المعبود', 7895: 'سنن الترمذي، ت بشار', 829: 'سنن النسائي، ط المصرية', 1198: 'سنن ابن ماجه، ت عبد الباقي', 1726: 'حكم الألباني، في سنن أبي داود', 1435: 'حكم الألباني، في سنن الترمذي', 1147: 'الألباني، صحيح سنن النسائي', 1148: 'الألباني، ضعيف سنن النسائي', 2671: 'الفوائد المجموعة للشوكاني', 1266: 'المقاصد الحسنة للسخاوي', 1565: 'نزهة النظر لابن حجر', 22870: 'مقدمة ابن الصلاح' };
/* صاحب ترقيم الأحاديث في كل كتاب، كما في بطاقة الكتاب على المكتبة الشاملة. */
const NUMBY = { b: 'محمد فؤاد عبد الباقي', m: 'محمد فؤاد عبد الباقي', d: 'محمد محيي الدين عبد الحميد', t: 'بشار عواد معروف', n: 'عبد الفتاح أبي غدة', q: 'محمد فؤاد عبد الباقي' };
const link = (b, p, t) => `<a href="https://shamela.ws/book/${b}/${p}" target="_blank" rel="noopener">${ad(esc(t || SRC[b]))}</a>`;
const bookOf = (g) => META.books.find((b) => g >= b.off && g < b.off + b.len);
const rec = async (g) => { const b = bookOf(g), k = g - b.off, r = (await get(`h/${b.c}${Math.floor(k / META.chunk)}.json`))[k % META.chunk]; return { g, b, k, id: r[0], n: r[1], p: r[2], bab: r[3], x: r[4], c: r[5], same: r[6], sim: r[7], gr: r[8], w: r[9] || [], own: r[10], ct: r[11] }; };
const kitabOf = (b, k) => { let i = b.k.length - 1; while (i && b.k[i][1] > k) i--; return i; };
const cite = (r) => `${r.b.n}${r.n ? '، حديث ' + ar(r.n) : r.c.length ? '' : '، من كلام المؤلف في الباب'}`;
const cnt = (b) => b.len - (b.txt || 0);
const nar = (i) => NAR.get(i);
const nick = (o) => { const a = (o[13] || '').split('|').find((x) => x.length > 4 && /^(ال|ابن |أبو |أم )/.test(x)); return a && !nd(o[1]).startsWith(a) ? a : ''; };
const label = (i) => { const o = nar(i); if (!o) return 'راوٍ غير مسجّل'; if (o[1] === 'البخاري') return o[1]; const al = (o[13] || '').split('|').filter((a) => a && !(a[0] === 'و' && nd(o[1]).startsWith(a.slice(1).split(' ')[0]))); return nick(o) || (o[1].length > 20 && (al.find((a) => / بن /.test(a) && a.length < 26) || (o[2] === 'c' && o[6] > 300 && al[0]))) || o[1]; };
/* نقدّم أقوال أئمة الجرح والتعديل المعروفين، ثم الأقصر، ليقرأ المبتدئ الخلاصة أولًا. كل الأقوال تبقى متاحة. */
const FAME = ['أحمد بن حنبل', 'يحيى بن معين', 'أبو حاتم الرازي', 'أبو زرعة الرازي', 'النسائي', 'البخاري', 'علي ابن المديني', 'الدارقطني', 'محمد بن سعد', 'العجلي', 'ابن حبان', 'أبو داود السجستاني', 'ابن عدي', 'شعبة بن الحجاج', 'عبد الرحمن بن مهدي', 'يحيى القطان', 'سفيان بن عيينة'];
const NEG = /مرسل|لم (يلق|يسمع|يدرك|يثبت)/;
const rankQ = (j) => { const k = FAME.indexOf(j[0]); return (k < 0 ? 30 : k) + (Math.min(...j[1].map((q) => q[0].length)) > 260 ? 40 : 0) + (NEG.test(j[1][0][0]) ? 35 : 0); };
const NF = (i) => get(`n/${Math.floor(i / 50)}.json`).then((f) => { const v = f[i]; if (!v.z) { v.z = 1; v[2] = v[2].filter((j) => j[1].length).map((j) => [j[0], j[1].slice().sort((a, b) => NEG.test(a[0]) - NEG.test(b[0]) || a[0].length - b[0].length)]).sort((a, b) => rankQ(a) - rankQ(b)); } return v; });
const toast = (t) => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { e.hidden = true; }, 2600); };
const CAUTION = 'تجربة آلية لم يراجعها متخصص. ارجع إلى المصدر قبل أن تنقل الحديث أو تحكم عليه.';
const copy = async (t) => { try { await navigator.clipboard.writeText(t); toast('نُسخ النص مع المصدر والتنبيه'); } catch { toast('تعذّر النسخ في هذا المتصفح'); } };

/* ألفاظ العلماء: كل كلمة لها شرح تصبح زرًا. */
const TRE = new RegExp('(?<![\\u0600-\\u06ff])([وفب]?)(' + TERMS.map((t) => t[0]).join('|') + ')(?![\\u0600-\\u06ff])', 'g');
const mark = (s) => esc(s).replace(TRE, (m, w, t) => { const i = TERMS.findIndex((q) => q[0].split('|').includes(t)); return i < 0 ? m : `${w}<button class="term" data-term="${i}">${t}</button>`; });

/* نص الحديث: {رقم|اسم} راوٍ، وما بين \x01 و\x02 متن. */
const plain = (x) => x.replace(/\{\d+\|([^}]*)\}/g, '$1').replace(/[\x01\x02]/g, '').replace(/\s*\n\s*/g, ' ').trim();
const rich = (x, links = true) => {
  let t = esc(x).replace(/\{(\d+)\|([^}]*)\}/g, (m, i, s) => (links ? `<button class="nm" data-n="${i}">${s}</button>` : s));
  if (/\x01/.test(t)) t = '<span class="is">' + t.replace(/\s*\x01/g, ' </span>').replace(/\x02/g, '<span class="is">') + '</span>';
  return t.replace(/\n/g, '<br>');
};
const GCL = [['w', /^\(?موضوع/], ['z', /^\(?ضعيف جدا/], ['d', /^\(?(ضعيف|منكر|شاذ|باطل|لا أصل)/], ['h', /^\(?حسن/], ['s', /^\(?صحيح/]];
const gcls = (t) => (GCL.find((q) => q[1].test(t)) || ['o'])[0];
const gradeHtml = (r) => !r.n && !r.c.length ? '<span class="soft small">نص من كلام المؤلف، وليس حديثًا مسندًا</span>' : r.b.c === 'b' || r.b.c === 'm' ? `<span class="gr s">في ${r.b.n}</span>` : r.gr ? `<span class="gr ${gcls(r.gr[0])}">${esc(r.gr[0])}</span> <span class="small">${link(r.gr[1], r.gr[2])}</span>` : '<span class="soft small">لم نجد حكمًا منقولًا لهذا الموضع</span>';
const isFab = (r) => r.gr && gcls(r.gr[0]) === 'w';

/* ---------- بطاقة الراوي السريعة ---------- */
const nclass = (i) => (nar(i) || [0, 0, 'n'])[2];
const quick = async (i, max) => {
  const o = nar(i), f = await NF(i), F = f[1], says = [];
  for (const [w, q] of f[2]) if (says.length < max && q.length && w && !/ابن حجر|الذهب/.test(w)) says.push([w, q[0][0], q[0][1]]);
  return { o, f, F, says };
};
window.graphHover = (k, b) => {
  clearTimeout(window.graphHover.t); if (k === null || typeof k !== 'number') { tip.hidden = true; return; }
  window.graphHover.t = setTimeout(async () => {
    let q; try { q = await quick(k, 2); } catch { return; }
    if (!b.isConnected || !b.matches(':hover')) return;
    tip.className = q.o[2];
    tip.innerHTML = `<p><b>${esc(f1(q.f[0]))}</b></p>${q.F[12] ? `<p>ابن حجر: ${esc(q.F[12].slice(0, 120))}</p>` : ''}${q.F[13] ? `<p>الذهبي: ${esc(q.F[13].slice(0, 120))}</p>` : ''}<p class="soft">${q.F[4] ? 'المولد: ' + ad(esc(q.F[4].slice(0, 60))) + '. ' : ''}الوفاة: ${ad(esc(q.F[6].slice(0, 70) || 'غير مذكورة'))}</p>${q.says.map((s) => `<p>${esc(s[0])}: «${esc(s[1].slice(0, 90))}${s[1].length > 90 ? '…' : ''}»</p>`).join('')}<p class="soft small">اضغط لتفتح خريطته</p>`;
    tip.hidden = false; const r = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + 'px';
    tip.style.top = (r.bottom + h + 12 < innerHeight ? r.bottom + 8 : Math.max(10, r.top - h - 8)) + 'px';
  }, 220);
};
const f1 = (s) => s.split('(')[0].trim() || s;
/* فوق الشبكة الكاملة على شاشة عريضة: بطاقة جانبية، فتبقى الشبكة ظاهرة وقابلة للتحريك. */
const wide = () => innerWidth >= 1000, onStage = () => document.body.matches('.stage,.full');
const openSheet = (h) => { sheet.innerHTML = h; if (!sheet.open) { const d = onStage() && wide(); sheet.classList.toggle('dock', d); d ? sheet.show() : sheet.showModal(); } sheet.scrollTop = 0; };
const setFull = (on) => { document.body.classList.toggle('full', on); $$('[data-full]').forEach((b) => { b.textContent = on ? 'خروج' : 'ملء الشاشة'; }); };
const fullBtn = '<button data-full>ملء الشاشة</button>';
addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; if (sheet.open) { if (sheet.classList.contains('dock')) sheet.close(); } else setFull(false); });
const closeBtn = '<button class="btn" data-close>إغلاق</button>';
async function peek(i) {
  openSheet('<p class="load">نفتح ترجمة الراوي…</p>');
  try {
    const { o, f, F, says } = await quick(i, 5);
    openSheet(`<div class="top"><h2>${esc(f1(f[0]))}</h2>${closeBtn}</div><div class="stackv ${o[2]}">
    ${nick(o) ? `<p class="soft">يرد في الأسانيد باسم: ${esc(o[13].split('|').join('، '))}</p>` : ''}
    ${ranks(o, F)}<dl class="life"><dt>المولد</dt><dd>${ad(esc(F[4] || 'غير مذكور في بيانات المصدر'))}</dd><dt>الوفاة</dt><dd>${ad(esc(F[6] || 'غير مذكورة في بيانات المصدر'))}</dd>${F[8] ? `<dt>البلد</dt><dd>${esc(F[8])}</dd>` : ''}</dl>
    ${says.length ? `<h3>من أقوال العلماء</h3>${says.map((s) => say(s[0], [[s[1], s[2]]], 260)).join('')}` : ''}
    <a class="btn main" href="#n-${i}" data-close>افتح خريطته كاملة</a></div>`);
  } catch { openSheet(`<div class="top"><h2>تعذّر التحميل</h2>${closeBtn}</div><p>تأكّد من الاتصال بالإنترنت ثم حاول مرة أخرى.</p>`); }
}
const ranks = (o, F) => `<div class="big">${F[12] ? `<p><span class="soft">خلاصة ابن حجر:</span> <q>${mark(F[12])}</q></p>` : ''}${F[13] ? `<p><span class="soft">خلاصة الذهبي:</span> <q>${mark(F[13])}</q></p>` : ''}${!F[12] && !F[13] ? '<p class="soft">لا توجد خلاصة منقولة لابن حجر ولا للذهبي في بيانات المصدر.</p>' : ''}</div>`;
const say = (w, q, cut = 900) => `<div class="say">${w ? `<b>${esc(w)}</b>` : ''}${q.map((z) => `<q>${mark(z[0].slice(0, cut))}${z[0].length > cut ? '…' : ''}</q><small>${ad(esc(z[1] || 'المرجع غير مذكور'))}</small>`).join('')}</div>`;

/* ---------- عقد الرسم ---------- */
const nodeW = (w) => (k) => node(k, w);
const node = (k, w = 150) => {
  if (k === 'P') return { cls: 'P', html: 'النبي ﷺ', label: 'النبي صلى الله عليه وسلم' };
  if (typeof k === 'number') { const o = nar(k), l = label(k); return { cls: nclass(k), html: `<b>${esc(l)}</b><small>${o ? (w < 140 ? (o[4] ? 'ت ' + ad(o[4]) : GR[o[2]][0]) : GR[o[2]][0] + (o[4] ? ' · ت ' + ad(o[4]) : '')) : ''}</small>`, label: esc(o ? o[1] : l) + '، افتح ترجمته' }; }
  if (k.startsWith('B:')) { const b = META.books.find((x) => x.c === k[2]); return { cls: 'B', html: `<b>${b.s}</b>${k.length > 3 ? `<small style="color:#6a5327">${esc(k.slice(4))}</small>` : ''}`, label: b.n }; }
  if (k[0] === 'C') return { cls: 'U n', html: `<b>بقية السند</b><small>${+k.slice(2) ? 'اضغط لتراها في موضعها' : 'أحال إليها المؤلف'}</small>`, label: 'بقية السند في موضع آخر' };
  return { cls: 'U n', html: `<b>${esc(k.split('~')[1])}</b><small>غير محسوم</small>`, label: esc(k.split('~')[1]) + '، غير محسوم' };
};
const routesOf = (r, tail, full) => r.c.map((ch) => { const o = [], kind = ch[0]; ch.slice(1).forEach((x, j) => o.push(typeof x === 'number' ? Math.abs(x) : `U~${x[0]}~${o[j - 1] ?? ''}~${x.slice(1).join(',')}`)); return [...(kind === 'p' && !full ? ['C:' + (r.ct || 0)] : []), ...(kind === 's' || (kind === 'i' && !r.w.some((w) => /^آخر/.test(w)) && typeof ch[1] === 'number') ? ['P'] : []), ...o, tail || 'B:' + r.b.c]; });
const pick = (k) => {
  if (typeof k === 'number') return peek(k);
  if (k[0] === 'C') { +k.slice(2) ? go('h-' + k.slice(2)) : toast('لم نحدد الموضع الذي أحال إليه المؤلف'); return; }
  if (k === 'P' || k.startsWith('B:')) return;
  const [, nm, , ids] = k.split('~'), c = (ids || '').split(',').filter(Boolean).map(Number);
  openSheet(`<div class="top"><h2>«${esc(nm)}»: غير محسوم</h2>${closeBtn}</div><div class="stackv"><p>ورد الاسم هكذا في السند، ولم يستطع برنامجنا أن يحدد صاحبه بدليل كافٍ. لم نختر أحدًا بالتخمين.</p>${c.length ? `<h3>أقرب الاحتمالات</h3><div class="ppl">${ppl(c.map((i) => [0, i]))}</div>` : ''}</div>`);
};
const legend = () => `<div class="leg">${Object.entries(GR).map(([k, v]) => `<span class="${k}">${v[1]}</span>`).join('')}</div>`;
const ppl = (l) => l.filter((x) => nar(x[1])).map(([n, i]) => `<button class="${nclass(i)}" data-n="${i}">${esc(label(i))}${n ? ` <small>${ar(n)}</small>` : ''}</button>`).join('');

/* ---------- الصفحات ---------- */
const V = {}, touch = matchMedia('(pointer:coarse)').matches;
V.home = async () => {
  const ch = [[3026], [4361], [5917], [5361]];
  view.innerHTML = `<section class="hero"><div class="t"><h1>من النبي ﷺ إلى كتابك: من الذي نقل الحديث؟</h1><p>افتح أي حديث في الكتب الستة، وشاهد رواته واحدًا واحدًا، واقرأ ما قاله علماء الحديث في كل راوٍ.</p>
  <form id="hs"><input type="search" id="hq" placeholder="اكتب كلمات من الحديث" aria-label="ابحث في الأحاديث"><button class="btn main">ابحث</button></form>
  <div class="row"><a class="btn" href="#h-${demo()}">ابدأ بمثال: حديث الإمام مالك</a><button class="btn" id="rnd">حديث عشوائي</button></div></div>
  <div class="hchain" aria-label="مثال على سلسلة رواة"><b>النبي ﷺ</b>${ch.map(([i]) => `<i></i><a class="${nclass(i)}" href="#n-${i}">${esc(label(i))}<small>${GR[nclass(i)][0]}</small></a>`).join('')}<i></i><a href="#book-m" class="n">الإمام مسلم<small>صاحب الصحيح</small></a></div></section>
  <section class="doors">${[['books', 'الكتب الستة', 'النصوص بالتشكيل، والأبواب، وخريطة السند'], ['check', 'تحقّق من حديث', 'الصق النص، وانظر هل ورد في كتبنا وماذا قيل فيه'], ['rijal', 'علم الرجال', 'صفحة لكل راوٍ: شيوخه وتلاميذه وأقوال العلماء فيه'], ['weak', 'الضعيف والموضوع', 'أحاديث مشهورة على الألسنة، وحكم العلماء عليها'], ['learn', 'مصطلح الحديث', `${ar(32)} مصطلحًا بشرح بسيط ومرجع لكل تعريف`], ['quiz', 'اختبر نفسك', 'صحيح أم موضوع؟ ومن الراوي الناقص؟'], ['net', 'شبكة الرواة', 'كل الرواة أمامك من الصحابة إلى الأئمة الستة، ومن أكثرهم رواية']].map((d) => `<a class="door" href="#${d[0]}"><b>${d[1]}</b><span>${d[2]}</span></a>`).join('')}</section>
  <section class="nums"><div><b>${ar(META.books.reduce((s, b) => s + cnt(b), 0))}</b><span>موضع حديث</span></div><div><b>${ar(META.books.reduce((s, b) => s + b.chains, 0))}</b><span>سند</span></div><div><b>${ar(META.nar)}</b><span>راوٍ</span></div><div><b>${ar(META.weak)}</b><span>مادة في الموضوع والمشهور</span></div></section>`;
  $('#hs').onsubmit = (e) => { e.preventDefault(); lastQ = $('#hq').value; go('check'); };
  $('#rnd').onclick = () => go('h-' + Math.floor(Math.random() * (META.books.at(-1).off + META.books.at(-1).len)));
};
const demo = () => META.demo;
const go = (h) => { if (location.hash === '#' + h) route(); else location.hash = h; };

V.books = async () => {
  view.innerHTML = `<h1>الكتب الستة</h1><section class="doors">${META.books.map((b) => `<a class="door" href="#book-${b.c}"><b>${b.n}</b><span>آخر رقم فيه ${ar(b.max)} بترقيم ${NUMBY[b.c]}</span><span class="small soft">وعدد المواضع عندنا ${ar(cnt(b))}، والأسانيد ${ar(b.chains)}</span></a>`).join('')}</section>
  <p class="soft">«الموضع» أوسع من رقم الحديث: قد يذكر المؤلف الحديث نفسه بأكثر من سند تحت الرقم الواحد، كما يكثر في صحيح مسلم. فعدد المواضع إحصاء لما عندنا، وليس ترقيمًا آخر للكتاب.</p><p class="soft">قد يختلف رقم الحديث من طبعة إلى أخرى. إن كان الرقم الذي معك من طبعة بترقيم آخر، فابحث بكلمات من الحديث.</p>`;
};
V.book = async (c) => {
  const b = META.books.find((x) => x.c === c); if (!b) return V.books();
  view.innerHTML = `<div class="stackv"><h1>${b.n}</h1><form class="row" id="jump"><label class="grow">اذهب إلى رقم الحديث<input type="number" id="num" min="1" max="${b.max}" inputmode="numeric"></label><button class="btn main" style="align-self:end">افتح</button></form><p class="soft small">الأرقام هنا بترقيم ${NUMBY[c]}، وقد تختلف عن طبعات أخرى.</p></div>
  <section class="cols">${b.k.map((k, i) => `<a class="item" href="#kitab-${c}-${i}"><span>${esc(nd(k[0]) || 'مقدمة الكتاب')}</span><small>${ar((b.k[i + 1]?.[1] ?? b.len) - k[1])}</small></a>`).join('')}</section><p class="soft small">المصدر: ${link(b.id, 1)} على المكتبة الشاملة.</p>`;
  $('#jump').onsubmit = async (e) => { e.preventDefault(); const n = +$('#num').value, l = await get(`num_${c}.json`), i = l.indexOf(n) < 0 ? (META.alias?.[c]?.[n] ?? -1) : l.indexOf(n); i < 0 ? toast('هذا الرقم غير موجود في بياناتنا') : go('h-' + (b.off + i)); };
};
const card = (r) => `<article class="hadith li"><p class="bab">${esc(cite(r))}${r.bab ? '، ' + esc(nd(r.bab).slice(0, 110)) : ''}</p>${isFab(r) ? '<p><span class="stamp">حديث موضوع</span></p>' : ''}<p class="matn">${rich(short(r.x), false)}</p><div class="row">${gradeHtml(r)}<a class="btn" href="#h-${r.g}">افتح الحديث وسنده</a></div></article>`;
const short = (x) => { if (x.length < 620) return x; let c = x.slice(0, 560).replace(/\{[^}]*$/, ''); c = c.slice(0, c.lastIndexOf(' ')); return c + (/\x01/.test(c) && !/\x02[^\x01]*$/.test(c) ? '…\x02' : '…'); };
async function pager(box, ids, make = async (g) => card(await rec(g)), step = 15) {
  let at = 0; const more = document.createElement('button'); more.className = 'btn'; const list = document.createElement('div'); list.className = 'list'; box.replaceChildren(list, more);
  const next = async () => { more.disabled = true; try { const h = await Promise.all(ids.slice(at, at + step).map(make)); list.insertAdjacentHTML('beforeend', h.join('')); at += step; } catch { toast('تعذّر التحميل، حاول مرة أخرى'); } more.disabled = false; more.hidden = at >= ids.length; more.textContent = `اعرض المزيد (${ar(Math.max(0, ids.length - at))})`; };
  more.onclick = next; await next();
}
V.kitab = async (c, i) => {
  const b = META.books.find((x) => x.c === c), k = b?.k[+i]; if (!k) return V.books();
  const a = b.off + k[1], z = b.off + (b.k[+i + 1]?.[1] ?? b.len);
  view.innerHTML = `<div><p><a href="#book-${c}">${b.n}</a></p><h1>${esc(nd(k[0]) || 'مقدمة الكتاب')}</h1></div><section id="ls" class="stackv"></section>`;
  await pager($('#ls'), Array.from({ length: z - a }, (_, j) => a + j));
};

/* ---------- صفحة الحديث ---------- */
V.h = async (g) => {
  const my = runId;
  g = +g; const b = bookOf(g); if (!b) return V.books();
  const r = await rec(g); if (my !== runId) return; const ki = kitabOf(b, r.k), fab = isFab(r);
  const same = [...r.same, ...r.sim], auto = !r.same.length && r.sim.length, mix = r.same.length && r.sim.length;
  view.innerHTML = `<article class="hadith">
    <p class="bab"><a href="#book-${b.c}">${b.n}</a>، <a href="#kitab-${b.c}-${ki}">${esc(nd(b.k[ki][0]) || 'المقدمة')}</a>${r.n ? '، حديث ' + ar(r.n) : ''}${r.bab ? '<br>' + esc(nd(r.bab)) : ''}</p>
    ${fab ? '<p><span class="stamp">حديث موضوع: لا تنقله إلا مع بيان ذلك</span></p>' : ''}
    <p class="matn">${rich(r.x)}</p>
    <div class="row"><strong>الدرجة:</strong> ${gradeHtml(r)}</div>
    <div class="row">${r.c.length ? '<button class="btn main" id="isn">شاهد السند</button>' : ''}${same.length ? '<button class="btn main" id="cmb">قارن الروايات</button>' : ''}<button class="btn" id="cp">انسخ مع المصدر</button><span class="small">${link(b.id, r.id, ad(`${SRC[b.id]}، ج${r.p.split('/')[0] || '1'} ص${r.p.split('/')[1]}`))}</span></div>
    <p class="note">${CAUTION}</p></article>
    <section id="iz" class="stackv"></section><section id="cz" class="stackv"></section>
    <nav class="row" aria-label="التنقل بين الأحاديث" style="overflow:visible;padding:0;justify-content:center;width:100%">${g > b.off ? `<a class="btn" href="#h-${g - 1}" style="border:1px solid var(--line)">الحديث السابق</a>` : ''}${g < b.off + b.len - 1 ? `<a class="btn" href="#h-${g + 1}" style="border:1px solid var(--line)">الحديث التالي</a>` : ''}</nav>`;
  $('#cp').onclick = () => copy(`${fab ? 'حديث موضوع (مكذوب):\n' : ''}${plain(r.x)}\n[${cite(r)}${r.gr ? '، ' + r.gr[0] + ' (الألباني)' : ''}]\nhttps://shamela.ws/book/${b.id}/${r.id}\n${CAUTION}`);
  const box = $('#iz'), cz = $('#cz');
  if (same.length) {
    let ready = mode ? others(cz, r, same, auto) : null;
    $('#cmb').onclick = async () => { ready ||= others(cz, r, same, auto); await ready; cz.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  }
  const show = () => (mode ? advanced(box, r, same, auto, mix) : simple(box, r, same));
  if (!r.c.length) {
    const ids = [...new Set([...r.x.matchAll(/\{(\d+)\|/g)].map((m) => +m[1]))];
    box.innerHTML = `<div class="card stackv"><h2>${r.n || ids.length ? 'لا توجد سلسلة لهذا الموضع' : 'هذا نص من كلام المؤلف في الباب'}</h2><p>${!r.n && !ids.length ? 'ليس حديثًا مسندًا. وقد يذكر فيه المؤلف أحاديث أو آثارًا بلا سند كامل، وتسمى «المعلّقات».' : b.c === 'q' ? 'لم يستطع برنامجنا قراءة هذا السند.' : 'هذا الموضع ليس له سلسلة في بيانات المصدر، وقد يكون معلّقًا، أي حُذف أول سنده.'}</p>${ids.length ? `<h3>الرواة المذكورون في النص بالترتيب</h3><div class="ppl">${ppl(ids.map((i) => [0, i]))}</div>` : ''}</div>`;
  } else if (mode) await show(); else $('#isn').onclick = async () => { await show(); box.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  if (mode && $('#isn')) $('#isn').onclick = () => box.scrollIntoView({ behavior: 'smooth', block: 'start' });
};
const how = (r) => {
  const n = [];
  if (r.b.c === 'q') n.push(r.w.length || r.c.some((c) => c.slice(1).some((x) => typeof x !== 'number')) ? 'هذا السند استخرجه برنامجنا، وفيه موضع غير محسوم أو يحتاج إلى مراجعة.' : r.c.some((c) => c.slice(1).some((x) => x < 0)) ? 'هذا السند استخرجه برنامجنا. اتفقت طريقتان على بعض رواته، وبعضهم حددته طريقة واحدة.' : 'هذا السند استخرجه برنامجنا، واتفقت طريقتان مستقلتان على كل رواته.');
  else n.push(r.own ? 'ليست لهذا الموضع سلسلة جاهزة في بيانات المصدر، فقرأها برنامجنا من نص السند. والرواة أنفسهم محددون في بيانات المكتبة الشاملة.' : 'السلسلة من بيانات المكتبة الشاملة.');
  if (r.c.some((c) => c[0] === 'p')) n.push('لم يذكر المؤلف هنا بقية السند، وأحال إلى إسناد آخر بمثل قوله «بهذا الإسناد».' + (r.ct ? ' اضغط «بقية السند» لتراها في موضعها.' : ''));
  if (r.c.some((c) => c[0] === 'b' || c[0] === 'c')) n.push('بعض هذه الأسانيد لا ينتهي في بيانات المصدر إلى النبي ﷺ، فلم نرسمه فوقها.');
  r.w.forEach((w) => n.push(w.startsWith('اختلاف') ? w : 'تنبيه: ' + w + '.' + (w.startsWith('آخر السند') ? ' وقد يكون الصحابي مذكورًا في نص الحديث.' : '')));
  return `<p class="${n.length > 1 || r.b.c === 'q' ? 'warn' : 'soft small'}">${n.map(esc).join('<br>')}</p>`;
};
async function simple(box, r, same) {
  box.innerHTML = `<div><h2>كيف وصل إلينا هذا الحديث؟</h2><p class="soft">من الأعلى إلى الأسفل: كل راوٍ أخذ عن الذي فوقه. اضغط على أي راوٍ لترى أقوال العلماء فيه.</p></div><div id="gr"></div>${legend()}${how(r)}${same.length ? `<button class="btn" id="adv">شاهد كل طرق الحديث في الكتب الستة</button>` : ''}`;
  Graph.mount($('#gr'), routesOf(r), { node, onpick: pick, W: 170, H: 70, gy: 34 });
  if ($('#adv')) $('#adv').onclick = () => setMode(1);
}
async function advanced(box, r, same, auto, mix) {
  const my = runId;
  box.innerHTML = '<p class="load">نجمع طرق الحديث من الكتب الستة…</p>';
  const lim = same.slice(0, 40), all = [r, ...(await Promise.all(lim.map(rec)))]; if (my !== runId) return;
  const books = META.books.filter((b) => all.some((x) => x.b === b && x.c.length)); const on = new Set(books.map((b) => b.c));
  setFull(false); box.innerHTML = `<div><h2>شبكة طرق الحديث</h2><p class="soft">${auto ? 'جمعنا هذه المواضع آليًا لتشابه اللفظ مع اتحاد الصحابي، وليس ذلك حكمًا بأنها حديث واحد.' : 'المواضع التي ربطتها المكتبة الشاملة بهذا الحديث.'}${mix ? ' وأضفنا إليها من سنن ابن ماجه ما تشابه لفظه واتحد صحابيه، وهذا ربط آلي.' : ''}${same.length > 40 ? ` نعرض أول ${ar(40)} من ${ar(same.length)}.` : ''}</p></div>
  <div class="gx"><div class="gtop"><div class="chips" id="fb"><button class="chip" data-only aria-pressed="false">هذا الموضع وحده</button>${books.map((b) => `<button class="chip" data-b="${b.c}" aria-pressed="true">${b.s}</button>`).join('')}</div>
  <div class="row"><button class="btn" id="mad" aria-pressed="false">أين تجتمع الطرق؟</button><p id="say" class="grow" role="status"></p></div></div><div id="gr"></div>${legend()}<p class="soft small">اسحب لتحريك الشبكة${touch ? '، وباعد بين إصبعين للتقريب' : '، و«ملء الشاشة» لتقرّب بعجلة الفأرة'}. الخطوط الذهبية إلى شيوخ الراوي، والزرقاء إلى تلاميذه.</p></div>${how(r)}`;
  let G, only = false, rs = [];
  const draw = () => {
    rs = []; for (const x of all) if (only ? x === r : on.has(x.b.c)) rs.push(...routesOf(x, 0, !only)); const u = new Map(rs.map((q) => [q.join('>'), q])); rs = [...u.values()];
    if (!rs.length) { $('#gr').innerHTML = '<p class="load">اختر كتابًا واحدًا على الأقل.</p>'; $('#say').textContent = ''; return; }
    G = Graph.mount($('#gr'), rs, { node: nodeW(132), onpick: (k) => { if (onStage() && typeof k === 'number') G.through(k); pick(k); }, W: 132, H: 74, gy: 40, gx: 12, fill: true, free: () => document.body.classList.contains('full'), tools: fullBtn, weight: (e) => 1.4 + Math.min(3, Math.log2(e.r.size) * .8) }); setFull(document.body.classList.contains('full'));
    const ns = new Set(rs.flat().filter((k) => typeof k === 'number')); $('#say').textContent = `${ar(rs.length)} سند مختلف، و${ar(ns.size)} راوٍ.`; $('#mad').setAttribute('aria-pressed', 'false');
  };
  $('#fb').onclick = (e) => { const t = e.target.closest('button'); if (!t) return; if ('only' in t.dataset) { only = !only; } else { only = false; const c = t.dataset.b; on.has(c) ? on.delete(c) : on.add(c); } $$('#fb button').forEach((q) => q.setAttribute('aria-pressed', 'only' in q.dataset ? only : !only && on.has(q.dataset.b))); draw(); };
  $('#mad').onclick = (e) => {
    const was = e.currentTarget.getAttribute('aria-pressed') === 'true'; e.currentTarget.setAttribute('aria-pressed', String(!was)); if (was) return G.through(null), draw();
    const C = new Map(), at = new Map(); rs.forEach((q) => { const first = q.findIndex((k) => typeof k === 'number'); q.forEach((k, i) => { if (typeof k === 'number' && i > first) { C.set(k, (C.get(k) || 0) + 1); at.set(k, Math.max(at.get(k) || 0, i)); } }); });
    const best = [...C].sort((a, b) => b[1] - a[1] || at.get(b[0]) - at.get(a[0]))[0];
    if (!best || rs.length < 2) { $('#say').textContent = 'يوجد سند واحد فقط، فلا تجتمع طرق.'; return; }
    G.through(best[0]); $('#say').textContent = best[1] === rs.length ? `كل الطرق المعروضة (${ar(rs.length)}) تمر من ${label(best[0])}. ويسمي المحدّثون هذا «مدار الإسناد».` : `أكثر الطرق تجتمع عند ${label(best[0])}: ${ar(best[1])} من ${ar(rs.length)} سندًا.`;
  };
  draw();
}
async function others(box, r, same, auto) {
  if (r.g !== META.demo) return autoCompare(box, r, same, auto);
  box.innerHTML = '<div class="cx"></div><details class="how"><summary>كل المواضع المرتبطة بالحديث، ومقارنة آلية لألفاظها</summary><div class="stackv" id="om"></div></details>';
  const cx = $('.cx', box); await compareMalik(cx).catch((e) => { console.error(e); cx.innerHTML = '<p class="load">تعذّر تحميل المقارنة، حدّث الصفحة.</p>'; });
  $('details.how', box).addEventListener('toggle', () => autoCompare($('#om', box), r, same, auto), { once: true });
}
const matn = (x) => plain(x.includes('\x01') ? x.split('\x01').slice(1).join(' ') : x);
const norm = (w) => nd(w).replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^ء-ي]/g, '');
function lcs(a, b) { const n = a.length, m = b.length, T = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) T[i][j] = a[i] && a[i] === b[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]); const A = new Set(), B = new Set(); let i = 0, j = 0; while (i < n && j < m) { if (a[i] && a[i] === b[j]) { A.add(i++); B.add(j++); } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; } return [A, B]; }
function diff(p, q) { const a = p.split(/\s+/).slice(0, 700), b = q.split(/\s+/).slice(0, 700), [A, B] = lcs(a.map(norm), b.map(norm)); const f = (w, S, t) => w.map((x, i) => (S.has(i) || !norm(x) ? esc(x) : `<${t}>${esc(x)}</${t}>`)).join(' '); return [f(a, A, 'del'), f(b, B, 'ins')]; }

/* ---------- الرواة ---------- */
V.rijal = async () => {
  const cities = [...new Set(['المدينة', 'مكة', 'الكوفة', 'البصرة', 'بغداد', 'مصر', 'الشام', 'دمشق', 'حمص', 'خراسان', 'واسط', 'الري', 'نيسابور', 'اليمن'])];
  view.innerHTML = `<div><h1>علم الرجال</h1><p class="soft">${ar(META.nar)} راوٍ من رواة الكتب الستة. الأرقام هي عدد المواضع التي ورد فيها الراوي عندنا.</p></div>
  <form class="row" id="rf"><label class="grow">الاسم أو الكنية<input type="search" id="rq" placeholder="مثل: الزهري، أبو هريرة"></label><label class="grow">الدرجة<select id="rg"><option value="">الكل</option>${Object.entries(GR).map(([k, v]) => `<option value="${k}">${v[1]}</option>`).join('')}</select></label><label class="grow">الطبقة<select id="rt"><option value="">الكل</option>${TB.map((t, i) => (i ? `<option value="${i}">${t}</option>` : '')).join('')}</select></label><label class="grow">الكتاب<select id="rb"><option value="">الكل</option>${META.books.map((b, i) => `<option value="${i}">${b.n}</option>`).join('')}</select></label><label class="grow">البلد<select id="rc"><option value="">الكل</option>${cities.map((c) => `<option>${c}</option>`).join('')}</select></label></form><p id="rn" class="soft" role="status"></p><section id="rl" class="stackv"></section>`;
  const run = () => {
    const q = norm2($('#rq').value), g = $('#rg').value, t = $('#rt').value, b = $('#rb').value, c = $('#rc').value;
    const l = [...NAR.values()].filter((o) => (!g || o[2] === g) && (!t || o[3] === +t) && (!b || o[7 + +b]) && (!c || o[5].includes(c)) && (!q || q.split(' ').every((w) => o.s.includes(w)))).sort((x, y) => (b ? y[7 + +b] - x[7 + +b] : y[6] - x[6]));
    $('#rn').textContent = `${ar(l.length)} راوٍ`; pager($('#rl'), l, async (o) => nitem(o, b ? o[7 + +b] : o[6]), 40);
  };
  $('#rf').oninput = () => { clearTimeout(run.t); run.t = setTimeout(run, 180); }; $('#rf').onsubmit = (e) => e.preventDefault(); run();
};
const norm2 = (s) => s.split(/\s+/).map(norm).filter(Boolean).join(' ').replace(/(^| )اب[ايو] /g, '$1ابو ');
const nitem = (o, n) => `<a class="item ${o[2]}" href="#n-${o[0]}"><span><b>${esc(o[1])}</b>${nick(o) ? ` <small>(${esc(nick(o))})</small>` : ''}<br><small class="tag">${GR[o[2]][0]}</small>${o[4] ? ` <small>توفي ${ad(o[4])}هـ</small>` : ''}</span><small>${ar(n)}</small></a>`;
V.n = async (i) => {
  const my = runId;
  i = +i; const o = nar(i); if (!o) return V.rijal(); const f = await NF(i); if (my !== runId) return; const F = f[1], [T, S] = [f[3], f[4]];
  const life = [['الكنية', 0], ['اللقب', 1], ['النسب', 2], ['المولد', 4], ['بلد المولد', 5], ['الوفاة', 6], ['بلد الوفاة', 7], ['بلد الإقامة', 8], ['رحل إلى', 9], ['الطبقة عند ابن حجر', 11], ['ما نُسب إليه من رأي', 10], ['الأهل والصلات', 3]];
  const J = f[2].filter((j) => j[1].length), full = (l, id, tt, n) => `<section class="${id}"><h3>${tt} <span class="soft small">(${ar(n)})</span></h3><div class="ppl">${ppl(l.slice(0, 12))}</div>${l.length > 12 ? `<details><summary>اعرض ${ar(l.length)}</summary><div class="ppl">${ppl(l.slice(12))}</div></details>` : ''}${!l.length ? '<p class="soft">لا يوجد في أسانيدنا.</p>' : ''}</section>`;
  view.innerHTML = `<div class="${o[2]}"><p><a href="#rijal">علم الرجال</a></p><h1>${esc(f1(f[0]))}</h1>${o[13] ? `<p class="soft">يرد في الأسانيد باسم: ${esc(o[13].split('|').join('، '))}</p>` : ''}${ranks(o, F)}<div class="row"><button class="btn" id="net1"${o[6] ? '' : ' hidden'}>شبكته في الأسانيد</button>${f[8] ? link(3722, f[8], 'ترجمته في تهذيب الكمال للمزي') : ''}</div></div>
  <div class="map ${o[2]}">${full(T, 'T', 'شيوخه: أخذ عنهم', f[6])}
  <section class="Q"><h3>أقوال العلماء <span class="soft small">(${ar(J.length)})</span></h3>${o[2] === 'c' ? `<p class="soft">الصحابة عدول عند علماء أهل السنة، فلا يُسأل عن عدالتهم. ${link(22870, 291, 'مقدمة ابن الصلاح')}</p>` : ''}${J.slice(0, 4).map((j) => say(j[0], j[1].slice(0, 1), 330)).join('')}${!J.length ? '<p class="soft">لا توجد أقوال منقولة في بيانات المصدر.</p>' : ''}${J.length ? '<button class="btn" id="allq">اقرأ كل الأقوال</button>' : ''}</section>
  <div class="O"><b>${esc(label(i))}</b><small>${GR[o[2]][0]}</small>${o[4] ? `<span class="soft small">توفي ${ad(o[4])}هـ</span>` : ''}</div>
  <section class="Li"><h3>حياته</h3><dl class="life">${life.map(([t, k]) => (F[k] ? `<dt>${t}</dt><dd>${ad(esc(F[k].length > 260 ? F[k].slice(0, 260) + '…' : F[k]))}</dd>` : k === 4 || k === 6 ? `<dt>${t}</dt><dd class="soft">غير مذكور في بيانات المصدر</dd>` : '')).join('')}</dl></section>
  ${full(S, 'D', 'تلاميذه: أخذوا عنه', f[7])}</div>
  <p class="soft small">الشيوخ والتلاميذ هنا محسوبون من الأسانيد التي عندنا في الكتب الستة، وليسوا قائمة كتب الرجال كاملة. والأقوال منقولة من صفحة الراوي في المكتبة الشاملة بمراجعها. واللون من تصنيفنا لعبارة ابن حجر.</p>
  <section id="netb" class="stackv" hidden></section><section id="qs" class="stackv"></section>
  <section class="stackv"><h2>${o[6] ? `رواياته في الكتب الستة: ${ar(o[6])}` : 'لم نربطه بسند في بياناتنا'}</h2>${o[6] ? '' : '<p class="soft">يذكره المزي في رواة الكتب الستة. وقد يكون اسمه في سند عندنا ولم نتمكن من تحديده، فلا يعني هذا أنه لا رواية له.</p>'}<div class="bars">${META.books.map((b, k) => (o[7 + k] ? `<div><span>${b.s}</span><i style="width:${Math.max(2, (100 * o[7 + k]) / Math.max(...o.slice(7, 13)))}%"></i><span>${ar(o[7 + k])}</span></div>` : '')).join('')}</div><div class="chips" id="nb"><button class="chip" data-k="-1" aria-pressed="true">الكل</button>${META.books.map((b, k) => (o[7 + k] ? `<button class="chip" data-k="${k}" aria-pressed="false">${b.s}</button>` : '')).join('')}</div><div id="nh" class="stackv"></div></section>`;
  if ($('#allq')) $('#allq').onclick = () => { $('#qs').innerHTML = `<h2>كل الأقوال المنقولة فيه</h2><p class="soft">وجود النقد وحده ليس حكمًا: انظر من قاله ولماذا، وارجع إلى الخلاصة.</p><div class="two">${J.map((j) => `<div class="card">${say(j[0], j[1])}</div>`).join('')}</div>`; $('#qs').scrollIntoView({ behavior: 'smooth' }); };
  $('#net1').onclick = () => { const b = $('#netb'); b.hidden = false; const rt = []; const up = T.slice(0, 8), dn = S.slice(0, 10); up.forEach((t) => rt.push([t[1], i])); dn.forEach((s) => rt.push([i, s[1]])); if (!rt.length) rt.push([i]); b.innerHTML = '<h2>أكثر من أخذ عنهم، وأكثر من أخذوا عنه</h2><div id="g1"></div>'; Graph.mount($('#g1'), rt, { node: nodeW(132), onpick: pick, W: 132 }); b.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  const R = undelta(f[5]); const L = (k) => pager($('#nh'), k < 0 ? R : R.filter((g) => bookOf(g) === META.books[k]), undefined, 6);
  $('#nb').onclick = (e) => { const t = e.target.closest('button'); if (!t) return; $$('#nb button').forEach((q) => q.setAttribute('aria-pressed', q === t)); L(+t.dataset.k); }; L(-1);
};

/* ---------- البحث والتحقق ---------- */
let lastQ = '';
const stem = (w) => { if (w.length > 4 && /^[وف]/.test(w)) w = w.slice(1); if (w.length > 4 && /^(ال|لل)/.test(w)) w = w.slice(2); else if (w.length > 5 && /^(بال|كال)/.test(w)) w = w.slice(3); return w; };
const toks = (s) => nd(s).replace(/[ﷺ﵁﵄﵂﵃]/g, ' ').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').match(/[ء-ي]+/g)?.filter((w) => w.length > 1).map(stem) || [];
const shard = (w) => { let v = 0; for (const c of w) v = (v * 31 + c.charCodeAt(0)) % 65521; return v % 200; };
async function search(q) {
  const stop = new Set(META.stop), ws = [...new Set(toks(q))].filter((w) => !stop.has(w)).slice(0, 40), N = 46000, S = new Map(), F = new Map(); let tot = 0;
  await Promise.all(ws.map(async (w) => { const l = (await get(`s/i${shard(w)}.json`))[w]; const p = l ? undelta(l.split(',').map((x) => parseInt(x, 36))) : [], f = Math.log(N / (p.length || 1)); tot += f; F.set(w, f); for (const g of p) S.set(g, (S.get(g) || 0) + f); }));
  return { ws, tot, hits: [...S].map(([g, s]) => [g, s / tot]).sort((a, b) => b[1] - a[1] || a[0] - b[0]) };
}
const weakRec = async (j) => (await get(`s/w${Math.floor(j / 200)}.json`))[j % 200];
const WB = (c) => META.wb.find((b) => b[0] === c), FABB = 'fjg';
const wcard = (w) => { const b = WB(w[0]), fab = FABB.includes(w[0]), v = w[5] && w[5].replace(/^(هو|وهو|حديث|أنه|إنه) /, ''); return `<article class="hadith li"><p>${w[6] != null ? `<span class="gr s">ورد هذا اللفظ أو قريب منه في الصحيحين</span> <a href="#h-${w[6]}">افتحه هناك</a>${fab || w[0] === 'l' ? '. وكلام ' + b[2] + ' هنا عن الرواية التي ذكرها في كتابه.' : ''}` : v ? `<span class="stamp">${esc(v)}</span> <span class="small">بلفظ ${b[2]} أو من نقل عنه</span>` : `<span class="gr d">${fab ? 'مذكور في كتاب للأحاديث الموضوعة: اقرأ الحكم قبل النقل' : w[0] === 'l' ? 'مذكور في كتاب للأحاديث الواهية: اقرأ الحكم قبل النقل' : 'مشهور على الألسنة: اقرأ الحكم قبل النقل'}</span>`}</p><p class="matn">${esc(w[3])}</p><details ${w[4].length < 260 ? 'open' : ''}><summary>ماذا قال فيه ${b[2]}؟</summary><p class="matn" style="font-size:1.25rem">${esc(w[4] || 'لم يُذكر تعليق في هذا الموضع.').replace(/\n/g, '<br>')}</p></details><div class="row"><span class="small">${link(b[4], w[1], `${b[1]}، ${b[2]}`)}</span><button class="btn" data-wcopy>انسخ مع الحكم</button></div></article>`; };
V.check = async () => {
  view.innerHTML = `<div><h1>تحقّق من حديث</h1><p class="soft">اكتب الحديث أو كلمات منه. نبحث في الكتب الستة، وفي ثمانية كتب في الأحاديث الموضوعة والواهية والمشهورة على الألسنة.</p></div><form id="cf" class="stackv"><textarea id="cq" aria-label="نص الحديث" placeholder="مثل: إنما الأعمال بالنيات"></textarea><div class="row"><button class="btn main">ابحث</button><button class="btn" type="button" data-ex="اطلبوا العلم ولو بالصين">مثال: اطلبوا العلم ولو بالصين</button><button class="btn" type="button" data-ex="إنما الأعمال بالنيات">مثال: إنما الأعمال بالنيات</button></div></form><section id="cr" class="stackv" aria-live="polite"></section>`;
  const q = $('#cq'); q.value = lastQ; const my = runId;
  const run = async () => {
    lastQ = q.value.trim(); const out = $('#cr'); if (toks(lastQ).length < 2) { out.innerHTML = lastQ ? '<p class="warn">اكتب كلمتين على الأقل.</p>' : ''; return; }
    out.innerHTML = '<p class="load">نبحث…</p>'; let r; try { r = await search(lastQ); } catch { out.innerHTML = '<p class="warn">تعذّر البحث. تأكّد من الاتصال بالإنترنت ثم حاول مرة أخرى.</p>'; return; }
    if (my !== runId) return; if (!r.ws.length) { out.innerHTML = '<p class="warn">هذه الكلمات شائعة جدًا في الأسانيد. اكتب كلمات من نص الحديث نفسه.</p>'; return; }
    const qt = toks(lastQ), top = r.hits.slice(0, 40), sc = await Promise.all(top.map(async ([g, s]) => { const t = toks(g >= 40000 ? (await weakRec(g - 40000))[3] : plain((await rec(g)).x)).slice(0, 900); return [g, s, lcs(qt, t)[0].size / qt.length]; }));
    if (my !== runId) return; const rk = new Map(sc.map((x) => [x[0], x[1] * .5 + x[2] * .5])), hits = [...r.hits.map(([g, s]) => [g, rk.get(g) ?? s * .5])].sort((a, b) => b[1] - a[1]).filter((x) => x[1] > .3 || rk.has(x[0])).slice(0, 200);
    const six = sc.filter((x) => x[0] < 40000), wk = sc.filter((x) => x[0] >= 40000), b6 = Math.max(0, ...six.map((x) => Math.min(x[1], x[2]))), bw = Math.max(0, ...wk.map((x) => Math.min(x[1], x[2])));
    const T = b6 >= .85 ? ['وجدنا هذا اللفظ أو قريبًا منه جدًا في الكتب الستة.', 'وجوده في كتب السنن لا يعني أنه صحيح. انظر الدرجة تحت كل نتيجة، وقارن النص كلمة كلمة.'] : bw >= .75 ? ['ورد هذا اللفظ أو قريب منه في كتب الموضوع والضعيف أو المشهور على الألسنة.', 'اقرأ حكم المؤلف كاملًا، فبعض ما في هذه الكتب له أصل بلفظ آخر.'] : Math.max(b6, bw) >= .5 ? ['وجدنا ما يشبهه، ولم نجد اللفظ نفسه.', 'قارن النتائج بالنص الذي عندك: قد يكون الحديث مرويًا بالمعنى، أو دخله تغيير.'] : ['لم نجده فيما بحثنا فيه.', 'وهذا لا يعني أنه مكذوب. توجد كتب حديث كثيرة ليست عندنا، مثل مسند أحمد وموطأ مالك والمعاجم.'];
    const wkFirst = bw >= .75 && b6 < .85; if (wkFirst) hits.sort((a, b) => (b[0] >= 40000) - (a[0] >= 40000) || b[1] - a[1]);
    out.innerHTML = `<div class="card stackv"><h2>${T[0]}</h2><p>${T[1]}</p><p class="soft small">بحثنا في: ${META.books.map((b) => b.n).join('، ')}، و${META.wb.map((b) => `${b[1]} (${b[2]})`).join('، و')}. ${CAUTION}</p></div>${Math.max(b6, bw) < .5 && hits.length ? '<p class="soft">أقرب ما فيه كلمات مشتركة، وقد لا يتصل بما كتبت:</p>' : ''}<div id="cl"></div>`;
    if (Math.max(b6, bw) < .5) hits.splice(3);
    await pager($('#cl'), hits.map((x) => x[0]), async (g) => (g >= 40000 ? wcard(await weakRec(g - 40000)) : card(await rec(g))), 8);
  };
  $('#cf').onsubmit = (e) => { e.preventDefault(); run(); }; $('#cf').onclick = (e) => { const x = e.target.dataset?.ex; if (x) { q.value = x; run(); } }; if (lastQ) run();
};

/* ---------- الضعيف والموضوع ---------- */
let weakTab = 'f', wbook = '';
const WTX = { f: 'قد يذكر فيه حديثًا ثم يدفع عنه الوضع، فاقرأ التعليق.', j: 'أشهر كتب الموضوعات، لكن العلماء انتقدوا إدخاله أحاديث ضعيفة لا دليل على وضعها. استخرجنا نصوصه آليًا، فقد يسقط بعضها.', g: 'يسرد الأحاديث دون شرح غالبًا.', l: 'يذكر الأحاديث الواهية وأسباب ضعفها. استخرجنا نصوصه آليًا، فقد يسقط بعضها.', s: 'يجمع ما اشتهر على ألسنة الناس، ومنه الصحيح والضعيف وما لا أصل له.', r: 'كتاب مختصر في المشهور على الألسنة، وفيه الصحيح والضعيف.', k: 'جمع فيه المشهور على الألسنة، ومنه الصحيح والضعيف وما لا أصل له.', m: 'أحاديث مختلفة المراتب، منها الصحيح والضعيف والموضوع.' };
V.weak = async () => {
  view.innerHTML = `<div><h1>الضعيف والموضوع</h1><p class="soft">الموضوع مكذوب على النبي ﷺ، ولا يُنقل إلا مع بيان ذلك. أما الضعيف فدرجات، وليس مثل الموضوع.</p></div><div class="chips" id="wt">${[['f', 'الأحاديث الموضوعة'], ['l', 'الأحاديث الواهية'], ['s', 'مشهور على الألسنة'], ['w', 'موضوع في السنن'], ['z', 'ضعيف جدًا في السنن'], ['d', 'ضعيف في السنن']].map((t) => `<button class="chip" data-t="${t[0]}" aria-pressed="${t[0] === weakTab}">${t[1]}</button>`).join('')}</div><section id="wl" class="stackv"></section>`;
  const run = async () => {
    const box = $('#wl'); box.innerHTML = '<p class="load">نفتح القائمة…</p>';
    const grp = { f: 'fjg', l: 'l', s: 'skmr' }[weakTab];
    if (grp) {
      const bs = META.wb.filter((b) => grp.includes(b[0])); if (!bs.some((b) => b[0] === wbook)) wbook = bs[0][0]; const B = WB(wbook), a = B[5], z = a + B[6], f0 = Math.floor(a / 200);
      const all = (await Promise.all(Array.from({ length: Math.floor((z - 1) / 200) - f0 + 1 }, (_, i) => get(`s/w${f0 + i}.json`)))).flat().slice(a - f0 * 200, z - f0 * 200), ch = [...new Set(all.map((w) => w[2]))].filter(Boolean);
      box.innerHTML = `${bs.length > 1 ? `<div class="chips" id="wb" role="group" aria-label="الكتاب">${bs.map((b) => `<button class="chip" data-b="${b[0]}" aria-pressed="${b[0] === wbook}">${b[1]}، ${b[2]}</button>`).join('')}</div>` : ''}<p>من كتاب «${B[1]}» لـ${B[2]} (${B[3]}). ${WTX[wbook]}${wbook === 'j' ? ' ' + link(22870, 96, 'مقدمة ابن الصلاح') : ''}</p><div class="row">${ch.length > 1 ? `<label class="grow">القسم<select id="wk"><option value="">كل الأقسام</option>${ch.map((c) => `<option>${esc(c)}</option>`).join('')}</select></label>` : ''}<label class="grow">كلمة في النص<input type="search" id="wq"></label></div><p id="wn" class="soft" role="status"></p><div id="wp" class="stackv"></div>`;
      const f = () => { const k = $('#wk')?.value, q = toks($('#wq').value); const l = all.filter((w) => (!k || w[2] === k) && (!q.length || q.every((t) => toks(w[3]).includes(t)))); $('#wn').textContent = `${ar(l.length)} مادة`; pager($('#wp'), l, async (w) => wcard(w), 12); };
      if ($('#wb')) $('#wb').onclick = (e) => { const b = e.target.dataset.b; if (b) { wbook = b; run(); } };
      if ($('#wk')) $('#wk').onchange = f; $('#wq').oninput = () => { clearTimeout(f.t); f.t = setTimeout(f, 200); }; f();
    } else { const l = undelta((await get('grades.json'))[weakTab]); box.innerHTML = `<p>مواضع في سنن أبي داود والترمذي والنسائي وابن ماجه، حكم عليها الألباني بهذه الدرجة: ${ar(l.length)}. وقد يخالفه غيره من العلماء.</p><div id="wp" class="stackv"></div>`; await pager($('#wp'), l, undefined, 12); }
  };
  $('#wt').onclick = (e) => { const t = e.target.dataset.t; if (!t) return; weakTab = t; $$('#wt button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === t)); run(); }; await run();
};

/* ---------- المصطلح ---------- */
const MN = ['النبي ﷺ', 'الصحابي', 'التابعي', 'تابع التابعي', 'شيخ المؤلف', 'المؤلف'], GAP = { 'المعلّق': [4], 'المرسل': [1], 'المعضل': [2, 3], 'المنقطع': [3], 'المدلَّس': [3] };
const mini = (t) => (GAP[t] ? `<div class="mini" role="img" aria-label="سلسلة سقط منها: ${GAP[t].map((i) => MN[i]).join(' و')}">${MN.map((m, i) => `<span class="${GAP[t].includes(i) ? 'no' : ''}">${m}</span>`).join('')}</div><p class="small soft">مثال للتوضيح: الدائرة المتقطعة هي الراوي ${t === 'المدلَّس' ? 'الذي أُخفي' : 'الساقط'}.</p>` : '');
V.learn = async () => {
  const my = runId, L = await get('lessons.json'); if (my !== runId) return; const G = [...new Set(L.map((l) => l[0]))];
  view.innerHTML = `<div><h1>مصطلح الحديث من البداية</h1><p class="soft">الشرح المبسط من كتابتنا، وتحته نص العالم من كتابه بحروفه.</p></div>
  <article class="hadith"><p class="bab">كل حديث جزآن: سند ومتن</p><p class="matn"><span class="is">حدّثنا فلان، عن فلان، عن فلان، عن الصحابي، أن رسول الله ﷺ قال:</span> نص الحديث.</p><p class="small">البني هو <b>السند</b>: من نقل الكلام. والأسود هو <b>المتن</b>: الكلام نفسه. وعلم المصطلح يفحص الاثنين معًا.</p></article>
  ${G.map((g) => `<section class="stackv"><h2>${g}</h2><div class="les">${L.filter((l) => l[0] === g).map((l) => `<div class="card"><h3>${l[1]}</h3><p>${l[2]}</p>${mini(l[1])}<p><q>${esc(l[3])}</q> <span class="small">${link(l[4], l[5])}</span></p></div>`).join('')}</div></section>`).join('')}
  <section class="stackv"><h2>كلام العلماء في الرواة</h2><p class="soft">هذه الألفاظ تقابلك في صفحات الرواة. ومعناها قد يختلف من عالم إلى آخر.</p><div class="les">${TERMS.map((t) => `<div class="card"><h3>${t[1]}</h3><p>${t[2]}</p><p class="small">${t[3].map((s) => link(s[0], s[1], s[2])).join('، ')}</p></div>`).join('')}</div></section><a class="btn main" href="#quiz">اختبر نفسك</a>`;
};

/* ---------- الاختبار ---------- */
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
V.quiz = async () => {
  view.innerHTML = `<div class="quiz"><h1>اختبر نفسك</h1><p class="soft">عشرة أسئلة في كل جولة. ومع كل إجابة مصدرها.</p><div class="doors">${[['a', 'صحيح أم موضوع؟', 'نص تقرؤه: هل هو في الصحيحين، أم حكم العلماء بوضعه؟'], ['b', 'ما المصطلح؟', 'وصف بسيط، وأنت تختار المصطلح'], ['c', 'من الراوي الناقص؟', 'سند من صحيح البخاري ينقصه راوٍ واحد']].map((d) => `<button class="door" data-q="${d[0]}" style="text-align:start"><b>${d[1]}</b><span>${d[2]}</span></button>`).join('')}</div></div>`;
  view.onclick = null; $$('.door', view).forEach((b) => { b.onclick = () => play(b.dataset.q); });
};
async function play(kind) {
  const my = runId; view.innerHTML = '<p class="load">نجهّز الأسئلة…</p>'; let Q = [];
  if (kind === 'a') { const d = await get('quiz.json'), r = shuffle(d.filter((x) => x[1])).slice(0, 5), w = shuffle(d.filter((x) => !x[1])).slice(0, 5); Q = shuffle([...r, ...w]).map((x) => ({ h: `<p class="matn">«${esc(x[0])}»</p>`, paper: 1, ask: 'أين تضع هذا النص؟', o: ['ورد في البخاري أو مسلم', 'حكم العلماء بأنه موضوع'], a: x[1] ? 0 : 1, why: async () => { if (x[1]) { const r = await rec(x[2]); return `${esc(cite(r))}. <a href="#h-${x[2]}">افتح الحديث وسنده</a>`; } const w = await weakRec(x[2] - 40000); return `<span class="stamp">موضوع</span> ${esc(w[4].slice(0, 260))}${w[4].length > 260 ? '…' : ''}<br>${link(2671, w[1])}`; } })); }
  if (kind === 'b') { const L = await get('lessons.json'); Q = shuffle(L.filter((l) => l[0] !== 'أساسيات')).slice(0, 10).map((l) => { const o = shuffle([l, ...shuffle(L.filter((x) => x[0] === l[0] && x !== l)).concat(shuffle(L.filter((x) => x[0] !== l[0]))).slice(0, 3)]); return { h: `<p>${l[2].split(l[1].replace('المدلَّس', 'المدلّس')).join('…')}</p>`, ask: 'أي مصطلح هذا؟', o: o.map((x) => x[1]), a: o.indexOf(l), why: async () => `«${esc(l[3])}» ${link(l[4], l[5])}` }; }); }
  if (kind === 'c') { const b = META.books[0]; while (Q.length < 10) { const r = await rec(b.off + Math.floor(Math.random() * b.len)), c = r.c[0]; if (!c || c[0] !== 's' || c.length < 6) continue; const k = 2 + Math.floor(Math.random() * (c.length - 3)), id = c[k], o0 = nar(id); if (!o0) continue; const near = shuffle([...NAR.values()].filter((o) => o[2] === o0[2] && Math.abs(o[3] - o0[3]) <= 1 && o[0] !== id && o[7] > 40 && !c.includes(o[0]))).slice(0, 3).map((o) => o[0]); if (near.length < 3) continue; const o = shuffle([id, ...near]); Q.push({ h: `<div class="ppl"><span class="stamp" style="background:var(--gold);color:#2a1d04">النبي ﷺ</span>${c.slice(1).map((x, j) => (j + 1 === k ? '<span class="stamp">؟</span>' : `<span class="chip" style="display:inline-flex;align-items:center">${esc(label(x))}</span>`)).join('')}<span class="chip" style="display:inline-flex;align-items:center">البخاري</span></div>`, ask: 'من الراوي الناقص؟', o: o.map(label), a: o.indexOf(id), why: async () => `${esc(nar(id)[1])}. ${esc(cite(r))}. <a href="#h-${r.g}">افتح الحديث وسنده</a>` }); } }
  if (my !== runId) return; let i = 0, ok = 0;
  const step = () => {
    if (i >= Q.length) { view.innerHTML = `<div class="quiz"><h1>أجبت عن ${ar(ok)} من ${ar(Q.length)}</h1><p class="soft">${ok >= 8 ? 'أحسنت. جرّب نوعًا آخر من الأسئلة.' : 'راجع الشروح ثم أعد المحاولة، فالأسئلة تتغير كل مرة.'}</p><div class="row"><button class="btn main" id="ag">جولة جديدة</button><a class="btn" href="#learn">راجع المصطلحات</a><button class="btn" id="qm">أنواع الأسئلة</button></div></div>`; $('#ag').onclick = () => play(kind); $('#qm').onclick = () => V.quiz(); return; }
    const q = Q[i]; view.innerHTML = `<div class="quiz"><p class="soft">سؤال ${ar(i + 1)} من ${ar(Q.length)}</p><div class="${q.paper ? 'hadith' : 'card'}">${q.h}</div><h2>${q.ask}</h2><div class="list">${q.o.map((o, j) => `<button class="btn opt" data-j="${j}">${esc(o)}</button>`).join('')}</div><div id="why" class="stackv" aria-live="polite"></div></div>`;
    $$('.opt').forEach((b) => { b.onclick = async () => { const j = +b.dataset.j; $$('.opt').forEach((x, z) => { x.disabled = true; if (z === q.a) x.classList.add('ok'); }); if (j === q.a) ok++; else b.classList.add('no'); $('#why').innerHTML = `<div class="card"><b>${j === q.a ? 'إجابة صحيحة' : 'ليست هذه'}</b><p id="wy">…</p></div><button class="btn main" id="nx">${i + 1 < Q.length ? 'السؤال التالي' : 'النتيجة'}</button>`; $('#nx').onclick = () => { i++; step(); }; $('#wy').innerHTML = await q.why().catch(() => 'تعذّر تحميل المصدر.'); }; });
  }; step();
}

/* ---------- الشبكة ---------- */
const TABS = [['', 'كل الرواة'], ['top', 'الأكثر رواية'], ['path', 'الطريق بين راويين']];
const tabs = (k) => `<nav class="tabs" aria-label="نوع الشبكة">${TABS.map((t) => `<a href="#net${t[0] && '-' + t[0]}"${t[0] === k ? ' aria-current="page"' : ''}>${t[1]}</a>`).join('')}</nav>`;
const netFoot = () => `<p class="soft small">تجربة بالذكاء الاصطناعي، لم يراجعها متخصص. لا تعتمد عليها في نقل حديث أو الحكم عليه.</p><button class="btn" data-feedback="ERROR">أبلغ عن خطأ</button>`;
const netInset = (pn) => (wide() ? { r: pn.open ? pn.offsetWidth + 34 : 20, l: 20, t: 14, b: 76 } : { t: 64, b: 120, l: 6, r: 6 });
const byCount = () => [...NAR.values()].sort((a, b) => b[6] - a[6]);
const nameList = (l) => l.slice(0, 2500).map((o) => `<option value="${esc(o[1])}">${esc(nick(o))}</option>`).join('');
/* الأشهر أولًا: byN مرتبة بعدد المواضع. */
const finder = (byN) => (v) => { const q = norm2(v); if (!q) return; const is = (o) => norm2(o[1]) === q || norm2(label(o[0])) === q || (o[13] || '').split('|').some((a) => norm2(a) === q); return byN.find(is) || byN.find((o) => norm2(o[1]).startsWith(q + ' ')) || byN.find((o) => q.split(' ').every((w) => o.s.includes(w))); };
V.net = async (kind) => {
  if (kind) return cards(kind);
  const my = runId, D = await get('net.json'); if (my !== runId) return; document.body.classList.add('stage');
  const n = D.n.length / 4, est = D.n.filter((v, i) => i % 4 === 3 && v < 0).length;
  view.innerHTML = `<div id="ng"></div><details id="pn" ${wide() ? 'open' : ''}><summary><h1>شبكة رواة الكتب الستة</h1></summary><div class="stackv">${tabs('')}
  <form id="fs"><label>ابحث عن راوٍ<input type="search" id="fq" list="nl" placeholder="مثل: الزهري"></label><button class="btn">اعرضه</button></form><datalist id="nl"></datalist>
  <form id="nf"><label>الكتاب<select id="fb"><option value="-1">الكتب الستة</option>${META.books.map((b, i) => `<option value="${i}">${b.n}</option>`).join('')}</select></label><label>الدرجة<select id="fg"><option value="">الكل</option>${Object.entries(GR).map(([k, v]) => `<option value="${k}">${v[1]}</option>`).join('')}</select></label></form>
  <section id="st" class="stackv"></section>
  <h2>كيف تقرأ الشبكة؟</h2>
  <p class="soft small">كل نقطة راوٍ. في المركز اسم النبي ﷺ، ثم الصحابة، ثم من بعدهم طبقة بعد طبقة، وعلى الحافة أصحاب الكتب الستة. النقطة الأكبر أكثر رواية.</p>
  ${legend()}<details class="how"><summary>كيف حسبنا هذه الأرقام؟</summary><p class="soft small">الأرقام من الأسانيد الموجودة في بياناتنا، وليست من كتاب. «الموضع» أوسع من الحديث، فالحديث المكرر يُعد أكثر من مرة. ورواية الصحابي عدد المواضع التي يصل سندها منه إلى النبي ﷺ. وعدد الشيوخ والتلاميذ هو من ظهر منهم في أسانيد الكتب الستة فقط.</p><p class="soft small">الطبقات من «تقريب التهذيب». و${ar(est)} راويًا لم تُذكر طبقاتهم في بيانات المصدر، فوضعهم برنامجنا قرب شيوخهم وتلاميذهم، وليس هذا حكمًا بطبقتهم. ولا يظهر هنا ${ar(META.nar - n)} راويًا ليس لهم سند عندنا ولا طبقة مذكورة.</p></details>${netFoot()}</div></details><div id="hud"></div><div id="ns" role="status"></div>`;
  const pn = $('#pn'), ns = $('#ns'), onNet = new Set(D.n.filter((v, i) => i % 4 === 0)), byN = byCount().filter((o) => onNet.has(o[0])), find = finder(byN); $('#nl').innerHTML = nameList(byN); let b = -1, tab = 'c', cnt0 = n, dock = false;
  const G = Galaxy.mount($('#ng'), D, { cls: nclass, name: label, size: (k, q = -1) => nar(k)[q < 0 ? 6 : 7 + q], books: META.books, onpick: (k) => sel(k), onclear: () => { if (sheet.open) sheet.close(); idle(); G.refit(); }, hover: (k, q) => window.graphHover(k, q), inset: () => (wide() ? { ...netInset(pn), t: 92, b: 78, l: sheet.open || dock ? 380 : 20 } : { t: 84, b: 140, l: 46, r: 46 }) });
  window.galaxy = G;
  const idle = () => { ns.innerHTML = `<span>${ar(cnt0)} راويًا و${ar(G.links())} صلة. ${touch ? 'اسحب للتحريك، وباعد بين إصبعين للتقريب، واضغط على أي راوٍ.' : 'قرّب بعجلة الفأرة، واسحب للتحريك، واضغط على أي راوٍ.'}</span>`; };
  const sel = (k, go) => {
    if (b >= 0 && !nar(k)[7 + b]) { $('#fb').value = -1; $('#nf').onchange(); toast('ليس له رواية في هذا الكتاب، فعدنا إلى الكتب الستة'); }
    dock = wide(); const ok = G.select(k, go); dock = false; if (!ok) return toast('ليس لهذا الراوي موضع في الشبكة'); const [t, s] = G.deg(k), o = nar(k);
    ns.innerHTML = `<b>${esc(label(k))}</b><span>يظهر في ${ar(b < 0 ? o[6] : o[7 + b])} موضعًا</span>${t ? `<span><i class="gold">●</i> ${ar(t)} من شيوخه</span>` : ''}<span><i class="blue">●</i> ${ar(s)} من تلاميذه</span>${wide() ? '' : `<button class="btn" data-n="${k}">ترجمته</button>`}`;
    if (wide()) { peek(k); if (!go) G.refit(); } else pn.open = false;
  };
  const pct = (a, z) => ar(Math.round(a / z * 100)) + '٪';
  const bars = (l, u) => `<ol class="rank">${l.map(([k, v]) => `<li><button data-g="${k}"><span>${esc(label(k))}</span><b>${ar(v)}</b><i style="width:${(v / l[0][1] * 100).toFixed(1)}%"></i></button></li>`).join('')}</ol><p class="soft small">${u}</p>`;
  const stats = () => {
    const S = D.s[b + 1], c = b < 0 ? 6 : 7 + b, others = [...NAR.values()].filter((o) => o[2] !== 'c').sort((p, q) => q[c] - p[c]).slice(0, 10).map((o) => [o[0], o[c]]), T = G.rank(0, b, 10), U = G.rank(1, b, 10), where = b < 0 ? 'الكتب الستة' : META.books[b].n;
    $('#hud').innerHTML = [['أكثر الصحابة رواية', S.comp[0], 'موضعًا عن النبي ﷺ'], ['أكثر الرواة بعدهم', others[0]], ['أكثرهم تلاميذ', U[0], 'تلميذًا'], ['أكثرهم شيوخًا', T[0], 'شيخًا']].map(([t, [k, v], u]) => `<button data-g="${k}"><small>${t}</small><b>${esc(label(k))}</b><span>${ar(v)} ${u || 'موضعًا'}</span></button>`).join('');
    const L = { c: ['الصحابة', () => bars(S.comp.slice(0, 10), `المواضع التي يصل سندها من الصحابي إلى النبي ﷺ في ${where}.`)], r: ['الرواة', () => bars(others, `المواضع التي يظهر الراوي في أسانيدها في ${where}، من غير الصحابة.`)], s: ['التلاميذ', () => bars(U, 'عدد تلاميذ الراوي الذين ظهروا في أسانيدنا.')], l: ['الأسانيد', () => `<ol class="chains">${S.tri.slice(0, 6).map((t) => `<li><button data-g="${t[1]}">${t.slice(0, 3).map((k) => esc(label(k))).join(' ← ')}</button> <b>${ar(t[3])}</b></li>`).join('')}</ol><p class="soft small">أكثر أوائل الأسانيد تكررًا: الصحابي، ثم من أخذ عنه، ثم من بعده، وعدد مواضعها.</p>`] };
    $('#st').innerHTML = `<h2>أرقام من الشبكة</h2><ul class="facts"><li><b>${pct(S.top7, S.pl)}</b> من المواضع المسندة إلى النبي ﷺ عن سبعة من الصحابة فقط، من ${ar(S.nc)} صحابيًا.</li><li><b>${ar(S.avg)}</b> هو متوسط عدد الرواة بين النبي ﷺ وصاحب الكتاب في السند الواحد.</li></ul><div class="tabs" role="group">${Object.entries(L).map(([k, v]) => `<button data-st="${k}" aria-pressed="${k === tab}">${v[0]}</button>`).join('')}</div><div>${L[tab][1]()}</div>`;
  };
  view.onclick = (e) => { const g = e.target.closest('[data-g]'), t = e.target.closest('[data-st]'); if (g) sel(+g.dataset.g, true); if (t) { tab = t.dataset.st; stats(); $(`[data-st=${tab}]`).focus({ preventScroll: true }); } };
  $('#nf').onsubmit = (e) => e.preventDefault(); $('#nf').onchange = () => { b = +$('#fb').value; const q = $('#fg').value; if (sheet.open) sheet.close(); G.select(null); cnt0 = G.filter(b, q ? (k) => nclass(k) === q : null); stats(); idle(); };
  $('#fs').onsubmit = (e) => { e.preventDefault(); const q = norm2($('#fq').value.replace(/^\s*الإمام\s+/, '')), k = META.books.findIndex((x) => norm2(x.s) === q);
    if (k >= 0) { $('#fb').value = k; $('#fg').value = ''; $('#nf').onchange(); return toast(`هذه شبكة ${META.books[k].n}`); }
    const o = find($('#fq').value); o ? sel(o[0], true) : toast('لم نجد هذا الاسم بين رواة أسانيدنا'); };
  pn.ontoggle = () => G.fit(); stats(); idle();
};
async function cards(kind) {
  const my = runId, isPath = kind === 'path', E = await get('edges.json'), T = new Map(), S = new Map(); const add = (m, k, v, n) => { if (!m.has(k)) m.set(k, []); m.get(k).push([n, v]); };
  for (let i = 0; i < E.length; i += 3) { add(S, E[i], E[i + 1], E[i + 2]); add(T, E[i + 1], E[i], E[i + 2]); }
  if (my !== runId) return; document.body.classList.add('stage');
  view.innerHTML = `<div id="ng"></div><details id="pn" ${wide() ? 'open' : ''}><summary><h1>${isPath ? 'الطريق بين راويين' : 'الأكثر رواية'}</h1></summary><div class="stackv">${tabs(kind)}
  <p class="soft small">${isPath ? 'اختر راويين لترى أقصر طريق يصل بينهما من شيخ إلى تلميذ.' : 'أكثر الرواة رواية وصلاتهم. اضغط على راوٍ لترى شيوخه بالذهبي وتلاميذه بالأزرق. والخط الأسمك أسانيده أكثر.'}</p>
  ${isPath ? `<form class="stackv" id="pf"><label>من<input type="text" id="p1" list="nl" value="أبو هريرة الدوسي"></label><label>إلى<input type="text" id="p2" list="nl" value="قتيبة بن سعيد بن جميل البغلاني"></label><button class="btn">أظهر الطريق</button><p id="ps" class="small" role="status"></p></form><datalist id="nl"></datalist>` : `<form id="nf"><label>الكتاب<select id="fb"><option value="">الكتب الستة</option>${META.books.map((b, i) => `<option value="${i}">${b.n}</option>`).join('')}</select></label><label>الدرجة<select id="fg"><option value="">الكل</option>${Object.entries(GR).map(([k, v]) => `<option value="${k}">${v[1]}</option>`).join('')}</select></label><label>البلد<select id="fc"><option value="">الكل</option>${['المدينة', 'مكة', 'الكوفة', 'البصرة', 'بغداد', 'مصر', 'الشام', 'خراسان'].map((c) => `<option>${c}</option>`).join('')}</select></label><label>عدد الرواة<select id="fn"><option>30</option><option selected>45</option><option>80</option><option>120</option></select></label></form>`}
  ${legend()}${netFoot()}</div></details><div id="ns" role="status"></div>`;
  const byN = byCount(), find = finder(byN);
  let set = new Set(), last = null, G = null;
  const lev = (k) => nar(k)[3] || 0, CN = new Map(), pn = $('#pn'), ns = $('#ns'); for (const [a, l] of S) for (const [n, b] of l) CN.set(a + '>' + b, n);
  const weight = (e) => 1 + Math.min(5, Math.sqrt(CN.get(e.a + '>' + e.b) || 1) / 5);
  const inset = () => netInset(pn);
  const opt = { W: 128, H: 74, gx: 12, gy: 38, fill: true, free: () => true, inset, weight, node: nodeW(128) };
  const bar = (t) => { ns.innerHTML = t; }, count = () => bar(`<span>${ar(set.size)} راويًا ظاهرون الآن</span>`);
  const near = (m, k) => (m.get(k) || []).slice().sort((a, b) => b[0] - a[0]).filter((q) => nar(q[1])?.[3]);
  const sel = (k) => {
    last = k; G.through(k); const more = [...near(T, k).slice(0, 6), ...near(S, k).slice(0, 6)].filter((q) => !set.has(q[1]));
    bar(`<b>${esc(label(k))}</b><span>${ar(near(T, k).length)} من شيوخه و${ar(near(S, k).length)} من تلاميذه في أسانيدنا</span>${more.length ? '<button class="btn" id="mr">أضف أقربهم إلى الشبكة</button>' : ''}`);
    if (more.length) $('#mr').onclick = () => { more.forEach((q) => set.add(q[1])); draw(); sel(k); G.show(k); };
  };
  const clear = () => { last = null; if (sheet.open) sheet.close(); count(); };
  const draw = () => {
    const rt = [...set].map((k) => [k]); for (const k of set) for (const [n, s] of S.get(k) || []) if (set.has(s) && (n >= (set.size > 60 ? 8 : 4) || k === last || s === last)) rt.push([k, s]);
    const tied = new Set(rt.filter((q) => q[1]).flat()); for (const k of set) if (!tied.has(k)) { const t = (T.get(k) || []).filter((q) => set.has(q[1])).sort((p, q) => q[0] - p[0])[0], u = (S.get(k) || []).filter((q) => set.has(q[1])).sort((p, q) => q[0] - p[0])[0]; if (t) rt.push([t[1], k]); if (u) rt.push([k, u[1]]); }
    if (!set.size) { G = null; $('#ng').innerHTML = '<p class="load">لا يوجد رواة بهذه الشروط.</p>'; return; }
    G = Graph.mount($('#ng'), rt, { ...opt, level: lev, onpick: (k) => { sel(k); peek(k); }, onclear: clear });
  };
  pn.ontoggle = () => G?.fit();
  const reset = () => { const b = $('#fb').value, q = $('#fg').value, c = $('#fc').value, n = +$('#fn').value, k = b === '' ? 6 : 7 + +b; last = null; set = new Set([...NAR.values()].filter((o) => o[3] && o[k] && (!q || o[2] === q) && (!c || o[5].includes(c))).sort((x, y) => y[k] - x[k]).slice(0, n).map((o) => o[0])); if (sheet.open) sheet.close(); draw(); count(); };
  if (!isPath) { $('#nf').onchange = reset; $('#nf').onsubmit = (e) => e.preventDefault(); return reset(); }
  $('#nl').innerHTML = nameList(byN);
  $('#pf').onsubmit = (e) => {
    e.preventDefault(); const a = find($('#p1').value), b = find($('#p2').value); if (!a || !b) { $('#ps').textContent = 'لم نجد أحد الاسمين. اختر من القائمة التي تظهر عند الكتابة.'; return; }
    const bfs = (s, t) => { const prev = new Map([[s, 0]]); let q = [s]; while (q.length) { const nx = []; for (const x of q) for (const [, y] of (S.get(x) || []).slice().sort((m, n) => n[0] - m[0])) if (!prev.has(y)) { prev.set(y, x); if (y === t) { const p = [y]; let z = x; while (z) { p.unshift(z); z = prev.get(z); } return p; } nx.push(y); } q = nx; } return null; };
    const p = bfs(a[0], b[0]) || bfs(b[0], a[0]); if (!p) { $('#ps').textContent = 'لا يوجد في أسانيدنا طريق متصل بينهما من شيخ إلى تلميذ.'; return; }
    $('#ps').textContent = p.length === 2 ? 'أخذ أحدهما عن الآخر مباشرة في أسانيدنا.' : `أقصر طريق بينهما يمر من ${p.length === 3 ? 'راوٍ واحد' : p.length === 4 ? 'راويين' : ar(p.length - 2) + ' رواة'}. وهو طريق مجمّع من أسانيد مختلفة، وليس سندًا لحديث واحد.`; if (sheet.open) sheet.close(); if (!wide()) pn.open = false; G = Graph.mount($('#ng'), [p], { ...opt, node, W: 170, H: 70, onpick: pick }); bar(`<span>${esc($('#ps').textContent)}</span>`);
  };
  $('#pf').requestSubmit(); if (!wide()) pn.open = false;
}

V.about = async () => {
  view.innerHTML = `<h1>المصادر وطريقة العمل</h1><p class="warn">هذا موقع تجريبي صُنع بالذكاء الاصطناعي، ولم يراجعه متخصص في الحديث. قد تكون فيه أخطاء في النصوص أو الأسانيد أو الرواة، فلا تعتمد على أي معلومة هنا قبل الرجوع إلى مصدرها.</p>
  <section class="card stackv"><h2>من أين جاءت النصوص؟</h2><p>من <a href="https://shamela.ws" target="_blank" rel="noopener">المكتبة الشاملة</a>، وتحت كل نص رابط صفحته هناك:</p><ul class="stackv">${META.books.map((b) => `<li>${link(b.id, 1)}، بترقيم ${NUMBY[b.c]}: آخر رقم ${ar(b.max)}، وعدد المواضع عندنا ${ar(cnt(b))}${b.txt > 40 ? `، و${ar(b.txt)} نصًا من كلام المؤلف في الأبواب` : ''}.</li>`).join('')}${META.wb.map((b) => `<li>${link(b[4], 1, `${b[1]}، ${b[2]}`)}: ${ar(b[6])} مادة.</li>`).join('')}<li>${link(1565, 33)} و${link(22870, 1)}: تعريفات المصطلح.</li></ul><p>«الموضع» كل مرة أورد فيها المؤلف الحديث بسند، ولو تكرر تحت الرقم نفسه. لذلك يزيد عدد المواضع أحيانًا على آخر رقم.</p><p>لم ننقل هوامش المحققين المعاصرين. ونقلنا من أحكام الألباني الحكم نفسه منسوبًا إليه، دون شرحه.</p></section>
  <section class="card stackv"><h2>كيف عرفنا الرواة؟</h2><p><b>خمسة كتب:</b> سلاسل الرواة من بيانات المكتبة الشاملة. وقارنها برنامج مستقل كتبناه، يقرأ السند ويبحث في «تهذيب الكمال». اختلفا اختلافًا واضحًا في ${ar(META.cmp[1])} موضعًا من ${ar(META.cmp[0])}، وكتبنا تنبيهًا تحت كل سند منها. وقد يكون الخطأ من برنامجنا.</p><p><b>فحص التواريخ:</b> إذا كان الفرق بين وفاة الشيخ ووفاة تلميذه بعيدًا جدًا كتبنا تنبيهًا، لأن أحدهم قد يكون ساقطًا بينهما. وجدنا ذلك في ${ar(META.gaps)} موضعًا.</p><p><b>سنن ابن ماجه:</b> سلاسله ليست في بيانات المصدر، فاستخرجها برنامجنا بطريقتين، ثم حسم بعض الأسماء برموز المزي في «تهذيب الكمال». وراجعنا الأسماء المشتبهة على تعريف محمد الأمين الهرري لكل راوٍ في <a href="https://shamela.ws/book/148095" target="_blank" rel="noopener">«مرشد ذوي الحجا والحاجة»</a>، وهو شرح لسنن ابن ماجه. و«علي بن محمد» شيخ ابن ماجه هو الطنافسي، كما نص عليه محمد بن علي الإثيوبي في <a href="https://shamela.ws/book/17132/758" target="_blank" rel="noopener">«مشارق الأنوار الوهاجة»</a>. وإذا خالف التعريفُ قراءتنا ولم نجد مرجّحًا واضحًا تركنا الاسم «غير محسوم». ${ar(META.qfull)} من ${ar(META.books[5].len)} موضعًا اكتملت أسانيدها، والباقي فيه راوٍ مكتوب عليه «غير محسوم» مع الاحتمالات، أو تنبيه.</p></section>
  <section class="card stackv"><h2>أقوال العلماء في الرواة</h2><p>منقولة من صفحات الرواة في المكتبة الشاملة، ومع كل قول كتابه وجزؤه وصفحته: تهذيب الكمال، وتهذيب التهذيب، والتقريب، والكاشف، والجرح والتعديل، وغيرها. لا نقيّم راويًا بأنفسنا. أما اللون فتصنيف آلي لعبارة ابن حجر، فالعبارة هي الأصل.</p></section>
  <section class="card stackv"><h2>ما الناقص؟</h2><ul class="stackv"><li>${ar(META.books[1].own)} موضعًا في صحيح مسلم ليس لها سلسلة جاهزة، فقرأها برنامجنا من نص السند. جرّبنا الطريقة على ${ar(META.mtest[0])} موضعًا سلسلته معروفة، فطابقت ${ar(META.mtest[1])}٪ من الصلات التي قرأتها.</li><li>${ar(META.nar0)} راويًا ذكرهم المزي في رواة الكتب الستة ولم نربطهم بسند عندنا. لهم صفحات، لكن بلا روايات.</li><li>ربط سنن ابن ماجه بباقي الكتب آلي، يعتمد على تشابه اللفظ واتحاد الصحابي.</li><li>سنن النسائي: الحكم موجود لمعظم المواضع، وليس لكلها.</li><li>استخرجنا نصوص «الموضوعات» و«العلل المتناهية» لابن الجوزي آليًا، فقد يسقط منها حديث أو يُنسب إليه حكم حديث مجاور.</li><li>كتب كثيرة ليست هنا، مثل مسند أحمد والموطأ. فمن لم يجد حديثًا عندنا فلا يحكم بأنه غير موجود.</li></ul></section>`;
};

/* ---------- التنقل ---------- */
const setMode = (m) => { mode = m; store('mode', String(m)); $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.mode === m)); route(true); };
/* ==== app shell (route) ==== */
let skelTimer = 0;
const SKEL = (f) => `<div class="skel" aria-hidden="true"><i class="a"></i>${f === 'h' || f === 'n' ? '<i class="d"></i>' : ''}<i class="b"></i><i class="c"></i><i class="e"></i></div>`;
async function route(stay) {
  const id = ++runId, [v, ...a] = (location.hash.slice(1) || 'home').split('-'), f = V[v] ? v : 'home', y = scrollY;
  $$('nav a[href^="#"]').forEach((l) => { const t = l.hash.slice(1), on = t === f || (t === 'books' && ['book', 'kitab', 'h'].includes(f)) || (t === 'rijal' && f === 'n'); on ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'); });
  const cur = $('nav a[aria-current]'), bar = $('header nav');
  if (cur && bar) { try { cur.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); } catch { } }
  if (sheet.open) sheet.close(); tip.hidden = true; document.body.classList.remove('stage'); view.onclick = null; setFull(false);
  const prog = $('#prog');
  if (stay !== true) {
    scrollTo(0, 0);
    if (prog) prog.classList.add('on');
    clearTimeout(skelTimer);
    skelTimer = setTimeout(() => { if (id === runId) { view.innerHTML = SKEL(f); view.setAttribute('aria-busy', 'true'); } }, 140);
  }
  try { await V[f](...a); } catch (e) {
    if (id !== runId) return;
    clearTimeout(skelTimer); if (prog) prog.classList.remove('on'); view.removeAttribute('aria-busy');
    console.error(e); view.innerHTML = '<div class="card stackv"><h2>تعذّر فتح الصفحة</h2><p>تأكّد من الاتصال بالإنترنت ثم حاول مرة أخرى.</p><button class="btn main" id="rt">حاول مرة أخرى</button></div>'; $('#rt').onclick = () => route();
  }
  if (id !== runId) return;
  clearTimeout(skelTimer); if (prog) prog.classList.remove('on'); view.removeAttribute('aria-busy');
  if (stay === true) scrollTo(0, y);
  const h = $('h1', view); document.title = (h ? h.textContent + ' | ' : '') + 'مدارات الحديث';
  view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
  if (stay !== true) { try { view.focus({ preventScroll: true }); } catch { } }
}
window.labPlace = () => `${$('h1', view)?.textContent || $('.bab', view)?.textContent || ''} (${location.hash || '#home'})`;
document.addEventListener('click', (e) => {
  const n = e.target.closest('[data-n]'), t = e.target.closest('[data-term]'), m = e.target.closest('[data-mode]'), w = e.target.closest('[data-wcopy]'), fb = e.target.closest('[data-feedback]');
  if (e.target.closest('[data-close]') || e.target === sheet) sheet.close();
  if (n) { e.preventDefault(); peek(+n.dataset.n); }
  if (t) { const q = TERMS[+t.dataset.term]; const back = sheet.open ? sheet.innerHTML : ''; openSheet(`<div class="top"><h2>${q[1]}</h2>${back ? '<button class="btn" id="bk">رجوع</button>' : closeBtn}</div><p>${q[2]}</p><p class="small">${q[3].map((s) => link(s[0], s[1], s[2])).join('، ')}</p>`); if (back) $('#bk').onclick = () => openSheet(back); }
  if (m) setMode(+m.dataset.mode);
  if (e.target.closest('[data-full]')) setFull(!document.body.classList.contains('full'));
  if (w) { const c = w.closest('article'), s = $('.stamp', c), k = $('a[href^=http]', c), g = $('a[href^="#h-"]', c); copy(`${g ? 'نص ورد لفظه أو قريب منه في الصحيحين، والحكم التالي عن رواية أخرى له:' : s ? 'حديث ' + s.textContent.trim() + ' (لا يُنسب إلى النبي ﷺ):' : 'نص يحتاج إلى قراءة الحكم قبل نقله:'}\n${$('.matn', c).textContent}\nالحكم: ${$('details .matn', c).textContent.slice(0, 400)}\n[${k.textContent}] ${k.href}\n${CAUTION}`); }
  if (fb && window.labFeedback === undefined && !fb.dataset.ok) toast('هذه الأزرار تعمل بعد نشر التجربة على الموقع');
});
addEventListener('hashchange', () => route()); addEventListener('scroll', () => { tip.hidden = true; }, { passive: true, capture: true });
function notice() {
  if (store('notice') === '1') return; const d = document.createElement('dialog'); d.setAttribute('aria-labelledby', 'nt');
  d.innerHTML = '<div class="stackv"><h2 id="nt">تنبيه قبل أن تبدأ</h2><p><b>هذا موقع تجريبي صُنع بالذكاء الاصطناعي، ولم يراجعه متخصص في الحديث.</b></p><p>قد تكون فيه أخطاء في النصوص أو الأسانيد أو أسماء الرواة. فلا تعتمد عليه في نقل حديث أو الحكم عليه، وارجع إلى المصدر المكتوب تحت كل معلومة وإلى أهل العلم.</p><button class="btn main">قرأتُ التنبيه وفهمته</button></div>';
  let ok = false; d.oncancel = (e) => e.preventDefault(); d.onclose = () => { if (!ok) d.showModal(); else d.remove(); }; $('button', d).onclick = () => { ok = true; store('notice', '1'); d.close(); }; document.body.append(d); d.showModal();
}
(async () => {
  $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.mode === mode)); notice();
  try { const [m, n] = await Promise.all([get('meta.json'), get('narrators.json')]); META = m; for (const o of n) { o.s = norm2(o[1] + ' ' + (o[13] || '').replace(/\|/g, ' ')); NAR.set(o[0], o); } route(); }
  catch (e) { console.error(e); view.innerHTML = '<div class="card stackv"><h2>تعذّر فتح البيانات</h2><p>تأكّد من الاتصال بالإنترنت ثم حدّث الصفحة.</p></div>'; }
})();
