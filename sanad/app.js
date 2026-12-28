'use strict';
/* سند — قارئ الحديث. كل نص هنا منقول كما هو من fawazahmed0/hadith-api (ملكية عامة). */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n).toLocaleString('en-US');
const sleep = ms => new Promise(r => setTimeout(r, ms));

const I = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 016.5 3H19v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5V5.5"/><path d="M19 18v3H6.5"/></svg>',
  mark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.1"/><path d="M19.4 15a1.7 1.7 0 00.34 1.87l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.7 1.7 0 00-1.87-.34 1.7 1.7 0 00-1.03 1.56V21a2 2 0 11-4 0v-.11A1.7 1.7 0 007.9 19.3a1.7 1.7 0 00-1.87.34l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.7 1.7 0 003.6 15a1.7 1.7 0 00-1.56-1.03H2a2 2 0 110-4h.11A1.7 1.7 0 003.7 8.9a1.7 1.7 0 00-.34-1.87l-.06-.06a2 2 0 112.83-2.83l.06.06A1.7 1.7 0 008.06 4.5 1.7 1.7 0 009.1 2.94V2.8a2 2 0 114 0v.11a1.7 1.7 0 001.03 1.56 1.7 1.7 0 001.87-.34l.06-.06a2 2 0 112.83 2.83l-.06.06a1.7 1.7 0 00-.34 1.87v.09a1.7 1.7 0 001.56 1.03H22a2 2 0 110 4h-.11A1.7 1.7 0 0019.4 15z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 5.5A2.5 2.5 0 0012.5 3H6a2.5 2.5 0 00-2.5 2.5V13"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 13v6a2 2 0 002 2h10a2 2 0 002-2v-6"/></svg>',
  save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  saved: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
  next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 6l-6 6 6 6"/></svg>',
  prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6l6 6-6 6"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.6v.4"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11"/><path d="M8 11l4 4 4-4"/><path d="M5 20h14"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V9"/><path d="M8 13l4-4 4 4"/><path d="M5 4h14"/></svg>',
  chain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/><path d="M7.2 12h2.6M14.2 12h2.6"/></svg>'
};

/* ---------------- state ---------------- */
const Store = {
  get(k, d) { try { const v = localStorage.getItem('sanad.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('sanad.' + k, JSON.stringify(v)); } catch (e) {} }
};

const S = {
  lib: null,
  numbers: new Map(),
  shards: new Map(),
  saved: new Set(Store.get('saved', [])),
  settings: Object.assign({ theme: 'auto', size: 1.45, lh: 2.05 }, Store.get('settings', {})),
  last: Store.get('last', null),
  search: { blob: null, ready: false, loading: null, progress: 0 }
};

const bookOf = id => (S.lib ? S.lib.books.find(b => b.id === id) : null);

/* ---------------- data ---------------- */
const jsonCache = new Map();
function getJSON(path) {
  if (jsonCache.has(path)) return jsonCache.get(path);
  const p = fetch(path, { cache: 'default' }).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  jsonCache.set(path, p);
  p.catch(() => jsonCache.delete(path));
  return p;
}
async function loadLib() {
  if (S.lib) return S.lib;
  S.lib = await getJSON('data/library.json');
  return S.lib;
}
async function numbersOf(id) {
  if (S.numbers.has(id)) return S.numbers.get(id);
  const p = getJSON('data/b/' + id + '/numbers.json');
  S.numbers.set(id, p);
  return p;
}
function shardOf(id, i) {
  const key = id + ':' + i;
  if (!S.shards.has(key)) S.shards.set(key, getJSON('data/b/' + id + '/' + i + '.json'));
  return S.shards.get(key);
}

/* ---------------- toast / sheet ---------------- */
let toastT;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('on'), 2200);
}
function openSheet(html) {
  const sh = $('#sheet');
  $('#sheet-body').innerHTML = html;
  sh.hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeSheet() {
  $('#sheet').hidden = true;
  document.body.style.overflow = '';
}
$('#sheet').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });

/* ---------------- theme ---------------- */
function applyTheme() {
  const t = S.settings.theme;
  const root = document.documentElement;
  if (t === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  root.style.setProperty('--read-size', S.settings.size + 'rem');
  root.style.setProperty('--read-lh', S.settings.lh);
  const dark = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const m = document.querySelector('meta[name="theme-color"]:not([media])') || document.createElement('meta');
  m.name = 'theme-color';
  m.content = dark ? '#0C1311' : '#FBF7EF';
  if (!m.parentNode) document.head.appendChild(m);
  $$('meta[name="theme-color"][media]').forEach(x => x.remove());
}
function saveSettings() { Store.set('settings', S.settings); applyTheme(); }

/* ---------------- Arabic text helpers ---------------- */
const DIAC = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/;
const SAW_RE = /صلي الله عليه وسلم|صلي الله عليه و سلم|\uFDFA/;
const SAY_RE = /(?<![\u0621-\u064A])(?:فقال|يقول|قالت|قالوا|يقولون|قال)(?= |$)/;
const SAY_PHRASE_RE = /(?<![\u0621-\u064A])(?:و|ف)?(?:قال رسول الله|قال النبي|قال نبي الله|قال ابو القاسم|سمعت رسول الله|سمعت النبي)(?= |$)/;
const CONN_RE = /(?<![\u0621-\u064A])(?:حدثنا|حدثني|اخبرنا|اخبرني|انبانا|سمعت|عن)(?= |$)/;
function normalWithMap(str) {
  let out = '', map = new Int32Array(str.length + 1);
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (DIAC.test(ch)) continue;
    let c = ch;
    if (c === 'أ' || c === 'إ' || c === 'آ') c = 'ا';
    else if (c === 'ى') c = 'ي';
    else if (c === 'ة') c = 'ه';
    else if (c === 'ؤ') c = 'و';
    else if (c === 'ئ') c = 'ي';
    else if (/[\u060C\u061B\u061F.,:;!؟"()\[\]«»]/.test(c)) c = ' ';
    if (/\s/.test(c)) { if (out.endsWith(' ')) continue; c = ' '; }
    map[out.length] = i;
    out += c;
  }
  map[out.length] = str.length;
  return { norm: out, map };
}
/* The isnad ends where the Prophet ﷺ is quoted. We look for the first
   "صلى الله عليه وسلم" followed by a saying word, and for the first explicit
   "قال رسول الله" phrase; we cut at whichever comes first. If the Prophet is
   named before either (a story matn), we do not split at all. isnad + matn is
   always the original text, in order, with nothing added or removed. */
function splitIsnad(text) {
  if (!text) return { isnad: '', matn: '' };
  const { norm, map } = normalWithMap(text);
  const saw = norm.search(SAW_RE);
  let c1 = -1, c2 = -1;
  if (saw > 0) {
    const tail = norm.slice(saw, saw + 90);
    const m = tail.match(SAY_RE);
    if (m) c1 = saw + m.index + m[0].length;
  }
  const m2 = norm.match(SAY_PHRASE_RE);
  if (m2 && m2.index > 2) c2 = m2.index;
  let cut = -1;
  if (c1 > 0 && c2 > 0) cut = Math.min(c1, c2);
  else if (c1 > 0) cut = c1;
  else if (c2 > 0 && (saw < 0 || c2 < saw)) cut = c2;
  if (cut < 0) return { isnad: '', matn: text };
  const at = map[Math.min(cut, norm.length)];
  const isnad = text.slice(0, at).trim();
  const matn = text.slice(at).trim();
  if (isnad.length < 12 || matn.length < 12) return { isnad: '', matn: text };
  if (!CONN_RE.test(normalWithMap(isnad).norm)) return { isnad: '', matn: text };
  return { isnad, matn };
}
const CONNECT = /(حدثنا|حدثني|اخبرنا|اخبرني|انبانا|سمعت|سمع|عن|قال|يقول)(?= |$)/g;
function markConnectors(str) {
  if (!str) return '';
  const { norm, map } = normalWithMap(str);
  const marks = [];
  let m;
  CONNECT.lastIndex = 0;
  while ((m = CONNECT.exec(norm))) {
    const a = map[m.index], b = map[Math.min(m.index + m[0].length, norm.length)];
    if (b > a) marks.push([a, b]);
  }
  if (!marks.length) return esc(str);
  let html = '', pos = 0;
  for (const [a, b] of marks) {
    if (a < pos) continue;
    html += esc(str.slice(pos, a)) + '<span class="lk">' + esc(str.slice(a, b)) + '</span>';
    pos = b;
  }
  html += esc(str.slice(pos));
  return html;
}
const withSaw = html => html.replace(/\uFDFA/g, '<span class="saw">\uFDFA</span>');

/* ---------------- chrome ---------------- */
const TABS = [
  { id: 'home', label: 'الكتب', icon: 'book', href: '#/' },
  { id: 'search', label: 'بحث', icon: 'search', href: '#/s/' },
  { id: 'net', label: 'الرواة', icon: 'chain', href: '#/net' },
  { id: 'saved', label: 'المحفوظ', icon: 'mark', href: '#/saved' }
];
function renderTabs(active) {
  $('#tabs').innerHTML = TABS.map(t =>
    `<a class="tab" href="${t.href}" ${t.id === active ? 'aria-current="page"' : ''}>${I[t.icon]}<span>${t.label}</span></a>`
  ).join('');
}
function renderBar(r) {
  const bar = $('#bar');
  const back = `<button class="iconbtn" id="backBtn" aria-label="رجوع">${I.back}</button>`;
  if (r.name === 'home') {
    bar.innerHTML = `<div class="bar-grow"></div>
      <a class="iconbtn" href="#/about" aria-label="عن التطبيق">${I.info}</a>
      <button class="iconbtn" id="setBtn" aria-label="الإعدادات">${I.gear}</button>`;
  } else if (r.name === 'book') {
    const b = bookOf(r.m[1]);
    bar.innerHTML = back + `<div class="bar-grow"><div class="bar-title">${esc(b ? b.title : '')}</div>
      <div class="bar-sub">${b ? fmt(b.count) + ' حديث' : ''}</div></div>
      <button class="iconbtn" id="setBtn" aria-label="الإعدادات">${I.gear}</button>`;
  } else if (r.name === 'hadith') {
    const b = bookOf(r.m[1]);
    bar.innerHTML = back + `<div class="bar-grow"><div class="bar-sub">${esc(b ? b.title : '')}</div>
      <div class="bar-title">حديث ${esc(r.m[2])}</div></div>
      <button class="iconbtn" id="setBtn" aria-label="الإعدادات">${I.gear}</button>`;
  } else if (r.name === 'search') {
    bar.innerHTML = `<div class="bar-grow"><div class="bar-title">بحث</div></div>
      <button class="iconbtn" id="setBtn" aria-label="الإعدادات">${I.gear}</button>`;
  } else if (r.name === 'narrator') {
    bar.innerHTML = back + `<div class="bar-grow"><div class="bar-title">راوٍ</div>
      <div class="bar-sub">من بيانات الأسانيد</div></div>
      <a class="iconbtn" href="#/net" aria-label="شبكة الرواة">${I.chain}</a>`;
  } else if (r.name === 'net') {
    bar.innerHTML = (r.m[1] ? back : '') + `<div class="bar-grow"><div class="bar-title">شبكة الرواة</div></div>
      <a class="iconbtn" href="#/" aria-label="الكتب">${I.book}</a>`;
  } else if (r.name === 'saved') {
    bar.innerHTML = back + `<div class="bar-grow"><div class="bar-title">المحفوظ</div></div>`;
  } else {
    bar.innerHTML = back + `<div class="bar-grow"><div class="bar-title">عن سند</div></div>`;
  }
  const b = $('#backBtn'); if (b) b.onclick = goBack;
  const s = $('#setBtn'); if (s) s.onclick = () => openSettings();
  updateBarScroll();
}
function updateBarScroll() {
  $('#bar').classList.toggle('scrolled', window.scrollY > 4);
}
addEventListener('scroll', updateBarScroll, { passive: true });

function goBack() {
  if (history.length > 1 && sessionStorage.getItem('sanad.used') === '1') history.back();
  else location.hash = '#/';
}

/* ---------------- router ---------------- */
let renderSeq = 0;
function currentRoute() {
  const h = location.hash.replace(/^#\/?/, '');
  let m;
  if (!h) return { name: 'home', m: [''] };
  if ((m = h.match(/^s\/([\s\S]*)$/))) return { name: 'search', m };
  if ((m = h.match(/^b\/([a-z]+)(?:\/(\d+))?$/))) return { name: 'book', m };
  if ((m = h.match(/^h\/([a-z]+)\/(\d+)$/))) return { name: 'hadith', m };
  if ((m = h.match(/^n\/(\d+)$/))) return { name: 'narrator', m };
  if ((m = h.match(/^net(?:\/(\d+))?$/))) return { name: 'net', m };
  if (h === 'saved') return { name: 'saved', m: [''] };
  if (h === 'about') return { name: 'about', m: [''] };
  return { name: 'home', m: [''] };
}
function go(hash) { sessionStorage.setItem('sanad.used', '1'); location.hash = hash; }

async function render() {
  const seq = ++renderSeq;
  const r = currentRoute();
  sessionStorage.setItem('sanad.used', '1');
  renderBar(r);
  renderTabs(r.name === 'home' ? 'home' : r.name === 'search' ? 'search' : r.name === 'saved' ? 'saved' : (r.name === 'net' || r.name === 'narrator') ? 'net' : '');
  window.scrollTo(0, 0);
  try {
    await loadLib();
  } catch (e) {
    $('#view').innerHTML = `<div class="wrap"><div class="empty"><div class="big">لا يوجد اتصال</div>
      <p>افتح التطبيق مرة واحدة مع الإنترنت ليجمع بياناته، بعدها يعمل بدون نت.</p>
      <button class="btn ghost" onclick="location.reload()">حاول مرة أخرى</button></div></div>`;
    return;
  }
  if (seq !== renderSeq) return;
  const put = html => {
    if (seq !== renderSeq) return false;
    const v = $('#view');
    v.innerHTML = html;
    v.classList.remove('view-enter');
    void v.offsetWidth;
    v.classList.add('view-enter');
    return true;
  };
  if (r.name === 'home') viewHome(seq, put);
  else if (r.name === 'book') viewBook(seq, put, r.m[1], r.m[2] ? +r.m[2] : null);
  else if (r.name === 'hadith') viewHadith(seq, put, r.m[1], +r.m[2]);
  else if (r.name === 'search') viewSearch(seq, put, decodeURIComponent(r.m[1] || ''));
  else if (r.name === 'saved') viewSaved(seq, put);
  else if (r.name === 'narrator') viewNarrator(seq, put, r.m[1]);
  else if (r.name === 'net') viewNet(seq, put, r.m[1] ? +r.m[1] : null);
  else viewAbout(seq, put);
}
addEventListener('hashchange', render);

/* ---------------- home ---------------- */
let installEvt = null;
function dlState() { return Store.get('dl', {}); }
function viewHome(seq, put) {
  const lib = S.lib;
  const dl = dlState();
  const cards = lib.books.map(b => `
    <a class="book-card" href="#/b/${b.id}" data-dl="${dl[b.id] ? 1 : 0}">
      <span class="spine"></span>
      <span class="t">${esc(b.title)}</span>
      <span class="a">${esc(b.author)}</span>
      <span class="c">${fmt(b.count)} حديث${dl[b.id] ? ' · محفوظ' : ''}</span>
    </a>`).join('');
  const cont = S.last ? `
    <a class="continue" href="#/h/${S.last.b}/${S.last.n}">
      <div class="txt"><div class="k">متابعة القراءة</div>
      <div class="v">${esc((bookOf(S.last.b) || {}).title || '')} · حديث ${fmt(S.last.n)}</div></div>
      ${I.prev}
    </a>` : '';
  put(`<div class="wrap">
    <section class="hero">
      <div class="brand">
        <svg class="brand-mark" viewBox="0 0 40 40" fill="none" aria-hidden="true">
          <path d="M6 20h7M27 20h7" stroke="var(--gold)" stroke-width="2.2" stroke-linecap="round"/>
          <circle cx="20" cy="20" r="5.4" fill="var(--accent)"/>
          <circle cx="8" cy="20" r="3.1" fill="var(--gold)"/>
          <circle cx="32" cy="20" r="3.1" fill="var(--gold)"/>
        </svg>
        <h1 class="wordmark">سند</h1>
      </div>
      <p class="tagline">الحديث النبوي من مصدره: بلا شرح، بلا تعديل.</p>
      <a class="searchfield" href="#/s/" id="homeSearch">${I.search}<span>ابحث في ${fmt(lib.total)} حديث…</span></a>
    </section>
    ${cont}
    <div class="section-h"><h2>المكتبة</h2><span class="hint">${lib.books.length} كتب</span></div>
    <div class="books">${cards}</div>
    <div class="note">النصوص منقولة كما هي من قاعدة بيانات <b>fawazahmed0/hadith-api</b> (ملكية عامة)،
    وأحكام المحدثين معروضة كما وردت دون ترجمة أو تعديل. لا شرح ولا فتوى هنا.
    <a href="#/about">التفاصيل والمصادر</a></div>
  </div>`);
}

/* ---------------- book ---------------- */
function cardText(text) {
  if (!text) return '';
  const { isnad, matn } = splitIsnad(text);
  let src = (isnad && matn && matn.length > 40) ? matn : text;
  src = src.replace(/\s+/g, ' ').trim();
  if (src.length > 150) {
    const cut = src.slice(0, 150);
    const sp = cut.lastIndexOf(' ');
    src = (sp > 90 ? cut.slice(0, sp) : cut).replace(/[،.:؛\s]+$/, '') + '…';
  }
  return src;
}
function hadithCard(b, rec) {
  const pv = cardText(rec.t || '');
  const t = pv ? esc(pv) : '<span class="muted">لا يوجد نص لهذا الحديث في المصدر</span>';
  return `<a class="hcard" href="#/h/${b.id}/${rec.n}" data-n="${rec.n}">
    <div class="num">${fmt(rec.n)}</div>
    <div class="txt">${t}</div></a>`;
}

async function viewBook(seq, put, id, sec) {
  const b = bookOf(id);
  if (!b) { put(`<div class="wrap"><div class="empty"><div class="big">كتاب غير موجود</div><a class="btn ghost" href="#/">المكتبة</a></div></div>`); return; }
  let nums;
  try { nums = await numbersOf(id); } catch (e) { nums = null; }
  if (seq !== renderSeq) return;

  const dl = dlState();
  const chips = b.sections.map(s =>
    `<button class="chip" data-from="${s.from}">${esc(s.ar || (fmt(s.from) + ' – ' + fmt(s.to)))}</button>`).join('');
  put(`<div class="wrap">
    <div class="book-head">
      <h1>${esc(b.title)}</h1>
      <div class="meta">${esc(b.author)} · ${fmt(b.count)} حديث · ${b.sections.length} بابًا</div>
    </div>
    <div class="railwrap"><div class="rail" id="rail">
      <button class="chip ghost" id="secBtn">الأبواب</button>
      <button class="chip ghost" id="jumpBtn">اذهب إلى رقم</button>
      <button class="chip ghost" id="dlBtn">${dl[id] ? 'محفوظ للقراءة بدون نت' : 'تحميل للقراءة بدون نت'}</button>
      ${chips}
    </div></div>
    <div class="hlist" id="hlist"></div>
    <div class="sentinel" id="sentinel"></div>
  </div>`);

  const list = $('#hlist');
  const state = { next: 0, done: false, busy: false, start: 0 };
  let io = null;

  async function append() {
    if (state.busy || state.done || seq !== renderSeq) return;
    state.busy = true;
    try {
      const sh = await shardOf(id, state.next);
      if (seq !== renderSeq) return;
      list.insertAdjacentHTML('beforeend', sh.map(r => hadithCard(b, r)).join(''));
      state.next++;
      if (state.next >= b.shards) state.done = true;
    } catch (e) {
      if (seq === renderSeq) list.insertAdjacentHTML('beforeend',
        `<div class="note">تعذر تحميل جزء من الكتاب. ${navigator.onLine ? '' : 'أنت بدون اتصال.'} <button class="chip" onclick="location.reload()">إعادة المحاولة</button></div>`);
      state.done = true;
    }
    state.busy = false;
    fill();
  }
  function fill() {
    if (state.done || seq !== renderSeq) return;
    if (list.scrollHeight < window.innerHeight * 1.8) append();
  }
  function watch() {
    if (io) io.disconnect();
    if (state.done) return;
    const sentinel = $('#sentinel');
    if (!sentinel) return;
    io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) append();
    }, { rootMargin: '600px 0px' });
    io.observe(sentinel);
  }

  async function jumpTo(number, smooth) {
    if (!nums) return;
    let idx = nums.indexOf(number);
    if (idx < 0) { toast('الرقم غير موجود في هذا الكتاب'); return; }
    const shard = Math.floor(idx / 100);
    if (shard >= state.start && shard < state.next) {
      const el = list.querySelector(`[data-n="${number}"]`);
      if (el) { el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'center' }); flash(el); return; }
    }
    list.innerHTML = '';
    state.start = shard; state.next = shard; state.done = false;
    await append();
    const el = list.querySelector(`[data-n="${number}"]`);
    if (el) { el.scrollIntoView({ behavior: 'auto', block: 'center' }); flash(el); }
    watch();
  }
  function flash(el) {
    el.style.transition = 'background .2s';
    el.style.background = 'var(--accent-soft)';
    setTimeout(() => { el.style.background = ''; }, 900);
  }

  $('#secBtn').onclick = () => openSheet(`
    <h3>الأبواب</h3>
    <p class="small muted" style="margin:0 0 10px">أسماء الأبواب منقولة كما هي من عرض sunnah.com، ومعها نطاق أرقام كل باب.</p>
    ${b.sections.map(s => `<button class="setrow" style="width:100%;text-align:start" data-sec="${s.from}">
      <span class="lbl">${esc(s.ar || 'باب')}</span>
      <span class="sub" style="direction:ltr;unicode-bidi:isolate">${fmt(s.from)} – ${fmt(s.to)}</span></button>`).join('')}`);
  $('#sheet').addEventListener('click', e => {
    const t = e.target.closest('[data-sec]');
    if (t) { closeSheet(); jumpTo(+t.dataset.sec, true); }
  }, { once: false });

  $('#jumpBtn').onclick = () => {
    const v = prompt('رقم الحديث في ' + b.title + ':', '');
    if (v) jumpTo(parseInt(v.replace(/[^\d]/g, ''), 10), true);
  };
  $('#dlBtn').onclick = () => downloadBook(b);

  $('#rail').addEventListener('click', e => {
    const c = e.target.closest('[data-from]');
    if (!c) return;
    $$('#rail .chip').forEach(x => x.setAttribute('aria-pressed', 'false'));
    c.setAttribute('aria-pressed', 'true');
    jumpTo(+c.dataset.from, true);
  });

  await append();
  if (sec) jumpTo(sec, false);
  watch();
}

async function downloadBook(b) {
  const dl = dlState();
  if (dl[b.id]) { toast('الكتاب محفوظ بالفعل للقراءة بدون نت'); return; }
  openSheet(`<h3>تحميل ${esc(b.title)}</h3>
    <p class="small muted">يُحفظ نص الكتاب على جهازك لقراءته بدون إنترنت. يمكنك حذفه لاحقًا من الإعدادات.</p>
    <div class="progress" id="dlp"><span id="dlpt">نبدأ…</span><div class="bar2"><i id="dlpi" style="width:0%"></i></div></div>`);
  let done = 0;
  for (let i = 0; i < b.shards; i++) {
    try { await shardOf(b.id, i); } catch (e) { $('#dlpt').textContent = 'توقف التحميل — تحقق من الاتصال'; return; }
    done++;
    const pct = Math.round(done / b.shards * 100);
    const el = $('#dlpi');
    if (el) { el.style.width = pct + '%'; $('#dlpt').textContent = 'نحفظ ' + pct + '٪'; }
  }
  dl[b.id] = true; Store.set('dl', dl);
  closeSheet();
  toast('تم — ' + b.title + ' متاح بدون نت');
  render();
}

/* ---------------- hadith ---------------- */
const SUNNAH = { bukhari: 'bukhari', muslim: 'muslim', abudawud: 'abudawud', tirmidhi: 'tirmidhi', nasai: 'nasai', ibnmajah: 'ibnmajah', malik: 'malik', nawawi: 'nawawi40', qudsi: 'qudsi40' };

async function findHadith(b, n) {
  const nums = await numbersOf(b.id);
  const idx = nums.indexOf(n);
  if (idx < 0) return null;
  const sh = await shardOf(b.id, Math.floor(idx / 100));
  const rec = sh.find(r => r.n === n);
  return rec ? { rec, idx } : null;
}

async function viewHadith(seq, put, id, n) {
  const b = bookOf(id);
  if (!b) { put(`<div class="wrap"><div class="empty"><div class="big">غير موجود</div></div></div>`); return; }
  put(`<div class="wrap"><div class="sk sk-card" style="height:220px"></div><div class="sk sk-card"></div></div>`);
  let found = null;
  try { found = await findHadith(b, n); } catch (e) {}
  if (seq !== renderSeq) return;
  if (!found) {
    put(`<div class="wrap"><div class="empty"><div class="big">لا يوجد حديث بهذا الرقم</div>
      <p>${esc(b.title)} يحتوي على ${fmt(b.count)} حديث.</p>
      <a class="btn ghost" href="#/b/${b.id}">رجوع إلى الكتاب</a></div></div>`);
    return;
  }
  const { rec, idx } = found;
  const nums = await numbersOf(b.id);
  const prevN = idx > 0 ? nums[idx - 1] : null;
  const nextN = idx < nums.length - 1 ? nums[idx + 1] : null;
  const key = b.id + ':' + n;
  const isSaved = S.saved.has(key);
  S.last = { b: b.id, n };
  Store.set('last', S.last);

  const { isnad, matn } = splitIsnad(rec.t || '');
  const longIsnad = isnad.length > 240;
  const isnadHTML = isnad ? `
    <div class="isnad ${longIsnad ? 'clamped' : ''}" id="isn">${withSaw(markConnectors(isnad))}</div>
    ${longIsnad ? `<button class="isnad-toggle" id="isnBtn">${I.down} اعرض الإسناد كاملًا</button>` : ''}` : '';

  const grades = (rec.g || []).map(g => `
    <div class="grade"><span class="who">${esc(g[0])}</span><span class="val ${/sahih/i.test(g[1]) ? 'sahih' : ''}">${esc(g[1])}</span></div>`).join('');
  const ref = rec.r || [];
  const refLine = ref[0] != null ? `<div class="meta-row"><b>الموضع في المصدر:</b><span>الكتاب ${fmt(ref[0])}، الحديث ${fmt(ref[1])}</span></div>` : '';
  const sunnah = SUNNAH[b.id] ? (b.id === 'malik' ? `https://sunnah.com/malik/${n}` : `https://sunnah.com/${SUNNAH[b.id]}:${n}`) : null;

  put(`<div class="wrap">
    <div class="hadith-head">
      <div class="crumbs"><a href="#/">الكتب</a><span class="sep">›</span>
        <a href="#/b/${b.id}">${esc(b.title)}</a><span class="sep">›</span><span>حديث ${fmt(n)}</span></div>
      <div class="hadith-no"><span class="n">${fmt(n)}</span><span class="lbl">${esc(b.title)}</span></div>
    </div>
    <article class="textcard">
      ${isnadHTML}
      <div class="matn">${matn ? withSaw(esc(matn)) : '<span class="muted" style="font-family:var(--ui);font-size:.9rem;line-height:1.9">لا يوجد نص لهذا الحديث في المصدر — الرقم موجود في فهرسه دون متن منقول.</span>'}</div>
      ${isnad ? `<div class="splitnote">${I.info}<span>الفصل بين الإسناد والمتن آلي، والنص كامل كما ورد في المصدر دون حذف أو تعديل.</span></div>` : ''}
    </article>
    <div id="chainSlot"></div>
    <div class="grades">
      <h3>أحكام المحدثين كما وردت في المصدر</h3>
      ${grades || '<div class="grade none">لم يُنقل حكم لهذا الحديث في المصدر.</div>'}
    </div>
    <div class="meta-block">
      ${refLine}
      ${sunnah ? `<div class="meta-row"><b>للمراجعة:</b><a href="${sunnah}" target="_blank" rel="noopener">sunnah.com</a></div>` : ''}
    </div>
    <div class="actions">
      <button class="act" id="cpBtn">${I.copy} نسخ</button>
      <button class="act" id="shBtn">${I.share} مشاركة</button>
      <button class="act" id="svBtn" aria-pressed="${isSaved}">${isSaved ? I.saved : I.save} ${isSaved ? 'محفوظ' : 'حفظ'}</button>
    </div>
    <div class="pager">
      <button id="prevBtn" ${prevN == null ? 'disabled' : ''}>${I.prev} السابق</button>
      <button id="nextBtn" ${nextN == null ? 'disabled' : ''}>التالي ${I.next}</button>
    </div>
  </div>`);

  (async () => {
    try {
      const ch = await chainFor(b.id, n);
      if (seq !== renderSeq || !ch) return;
      await narratorDir();
      if (seq !== renderSeq) return;
      const slot = $('#chainSlot');
      if (slot) slot.innerHTML = chainBlock(ch);
    } catch (e) {}
  })();

  const isnBtn = $('#isnBtn');
  if (isnBtn) isnBtn.onclick = () => {
    const el = $('#isn');
    const on = el.classList.toggle('clamped');
    isnBtn.innerHTML = (on ? I.down : I.up) + (on ? ' اعرض الإسناد كاملًا' : ' اختصر الإسناد');
  };
  const plain = `${rec.t ? rec.t : '(لا يوجد نص لهذا الحديث في المصدر)'}\n\n— ${b.title}، حديث ${n}`;
  $('#cpBtn').onclick = async () => {
    try { await navigator.clipboard.writeText(plain); toast('تم النسخ'); }
    catch (e) { toast('تعذر النسخ'); }
  };
  $('#shBtn').onclick = async () => {
    const url = location.origin + location.pathname + '#/h/' + b.id + '/' + n;
    if (navigator.share) { try { await navigator.share({ title: b.title + ' — ' + n, text: plain, url }); } catch (e) {} }
    else { try { await navigator.clipboard.writeText(url); toast('تم نسخ الرابط'); } catch (e) {} }
  };
  $('#svBtn').onclick = () => {
    if (S.saved.has(key)) S.saved.delete(key); else S.saved.add(key);
    Store.set('saved', Array.from(S.saved));
    const on = S.saved.has(key);
    $('#svBtn').setAttribute('aria-pressed', on);
    $('#svBtn').innerHTML = (on ? I.saved : I.save) + (on ? ' محفوظ' : ' حفظ');
    toast(on ? 'أُضيف إلى المحفوظ' : 'أُزيل من المحفوظ');
  };
  if (prevN != null) $('#prevBtn').onclick = () => go('#/h/' + b.id + '/' + prevN);
  if (nextN != null) $('#nextBtn').onclick = () => go('#/h/' + b.id + '/' + nextN);
}

/* ---------------- saved ---------------- */
async function viewSaved(seq, put) {
  const keys = Array.from(S.saved);
  if (!keys.length) {
    put(`<div class="wrap"><div class="empty"><div class="big">لا شيء محفوظ بعد</div>
      <p>اضغط «حفظ» في أي حديث لترجع إليه هنا.</p>
      <a class="btn ghost" href="#/">تصفح الكتب</a></div></div>`);
    return;
  }
  put(`<div class="wrap"><div class="book-head"><h1>المحفوظ</h1>
    <div class="meta">${keys.length} حديث</div></div><div class="hlist" id="hlist">
    <div class="sk sk-card"></div><div class="sk sk-card"></div></div></div>`);
  const out = [];
  for (const k of keys.slice(-300).reverse()) {
    const [bid, n] = k.split(':');
    const b = bookOf(bid);
    if (!b) continue;
    try {
      const f = await findHadith(b, +n);
      if (f) out.push(`<a class="hcard" href="#/h/${bid}/${n}"><div class="num">${esc(b.title)} · ${fmt(n)}</div>
        <div class="txt">${esc(f.rec.t || '—')}</div></a>`);
    } catch (e) {}
  }
  if (seq !== renderSeq) return;
  const list = $('#hlist');
  if (list) list.innerHTML = out.join('') || `<div class="empty">لا شيء محفوظ.</div>`;
}

/* ---------------- about ---------------- */
function viewAbout(seq, put) {
  const lib = S.lib;
  const src = lib.source;
  const repo = 'https://github.com/abdelrahman-elsayed-geo/abdelrahman-elsayed-geo.github.io';
  put(`<div class="wrap">
    <div class="book-head"><h1>عن سند</h1>
      <div class="meta">الحديث النبوي من مصدره</div></div>

    <div class="textcard" style="padding:16px">
      <p style="margin:0 0 12px">سند قارئ للحديث النبوي: يعرض النصوص كما وردت في مصدرها، بلا شرح ولا فتوى ولا إعادة صياغة.
      كل حديث هنا منقول حرفيًا، وأحكام المحدثين معروضة كما وردت.</p>
      <p style="margin:0 0 12px"><b>الكتب:</b> ${lib.books.map(b => esc(b.title) + ' (' + fmt(b.count) + ')').join(' · ')}.
      الإجمالي ${fmt(lib.total)} حديث.</p>
      <p style="margin:0"><b>ما لا نفعله:</b> لا نشرح، ولا نرجّح، ولا ننسخ نصًا من غير المصدر، ولا نولّد حديثًا.
      عندنا أن الحكم الشرعي يُسأل عنه أهل العلم.</p>
    </div>

    <div class="section-h"><h2>المصادر</h2></div>
    <p class="src-line">سند يذكر مصادره صراحةً: لا نص حديث ولا إسناد ولا اسم راوٍ ولا تاريخ وفاة ولا حكم كتبناه من عندنا،
    بل كل ذلك منقول من المصادر المذكورة هنا.</p>
    <ul class="srclist">
      <li>
        <div class="sn">الأحاديث الستة وغيرها</div>
        <div class="sd">نصوص الأحاديث وأرقامها وأحكام المحدثين، كما وردت.</div>
        <div class="sl">fawazahmed0/hadith-api · The Unlicense (ملكية عامة) ·
          <a href="https://github.com/fawazahmed0/hadith-api" target="_blank" rel="noopener">github.com/fawazahmed0/hadith-api</a></div>
      </li>
      <li>
        <div class="sn">الأسانيد والرواة والأحكام</div>
        <div class="sd">سلاسل الإسناد، وسجل كل راوٍ (اسمه في الإسناد، واسمه الكامل، وسنة وفاته، وطبقته، ورتبته، وأقوال النقاد).
        اقتُصر على الكتب الستة، ورُبطت الأحاديث بترقيم «سند» بمطابقة المتن ولم تُنقل إلا المطابقات المؤكدة، ولم يُغيَّر نص أي حكم أو قول ناقد.</div>
        <div class="sl">«الجامع» Hadith Knowledge Graph — Emad Jumaah · CC BY 4.0 ·
          <a href="https://huggingface.co/datasets/emadjumaah/hadith-kg" target="_blank" rel="noopener">huggingface.co/datasets/emadjumaah/hadith-kg</a></div>
      </li>
      <li>
        <div class="sn">أسماء الأبواب</div>
        <div class="sd">عناوين الأبواب العربية كما يعرضها sunnah.com لكل كتاب؛ ونطاق أرقام كل باب من المصدر.
        وما لم نجد له اسمًا عربيًا يظهر بالرقم فقط، ولا نترجم ولا نؤلّف عنوانًا.</div>
        <div class="sl"><a href="https://sunnah.com/" target="_blank" rel="noopener">sunnah.com</a></div>
      </li>
      <li class="pending">
        <div class="sn">كتب الرواة من الشاملة</div>
        <div class="sd">تُضاف عند نشرها، ويُذكر مع كل كتاب طبعته. لا نضع هنا كتابًا لم يدخل التطبيق بعد.</div>
      </li>
    </ul>

    <div class="section-h"><h2>بصمة الملفات</h2></div>
    <div class="note" style="font-size:.72rem;direction:ltr;text-align:left;word-break:break-all">
      ${lib.books.map(b => `${b.id}: ${(src.sha256[b.id] || '').slice(0, 16)}…`).join('<br>')}
    </div>

    <div class="section-h"><h2>الكود</h2></div>
    <a class="hrow" href="${repo}" target="_blank" rel="noopener">
      <span class="b" style="direction:ltr;word-break:break-all;font-size:.78rem">github.com/abdelrahman-elsayed-geo/abdelrahman-elsayed-geo.github.io</span>
    </a>

    <div class="section-h"><h2>القراءة بدون نت</h2></div>
    <button class="btn ghost" id="dlAll">تحميل المكتبة كاملة</button>
    <p class="small muted center" style="margin-top:10px">الحجم الكامل نحو ٤٢ ميجابايت. يمكنك تحميل كتاب واحد من صفحته.</p>
    <div class="hr"></div>
    <p class="small muted center">سند · إصدار ١٫٠</p>
  </div>`);
  const all = $('#dlAll');
  if (all) all.onclick = async () => {
    openSheet(`<h3>تحميل المكتبة</h3><p class="small muted">نحفظ كل الكتب على جهازك.</p>
      <div class="progress"><span id="dlpt">نبدأ…</span><div class="bar2"><i id="dlpi" style="width:0%"></i></div></div>`);
    const dl = dlState();
    let total = S.lib.books.reduce((a, b) => a + b.shards, 0), done = 0;
    for (const b of S.lib.books) {
      for (let i = 0; i < b.shards; i++) {
        try { await shardOf(b.id, i); } catch (e) { $('#dlpt').textContent = 'توقف التحميل'; return; }
        done++;
        const pct = Math.round(done / total * 100);
        const el = $('#dlpi');
        if (el) { el.style.width = pct + '%'; $('#dlpt').textContent = 'نحفظ ' + pct + '٪'; }
      }
      dl[b.id] = true;
    }
    Store.set('dl', dl); closeSheet(); toast('تم تحميل المكتبة'); render();
  };
}

/* ---------------- settings ---------------- */
function openSettings() {
  const th = [['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']];
  const sizes = [['1.28', 'صغير'], ['1.45', 'وسط'], ['1.66', 'كبير']];
  const lhs = [['1.85', 'مضغوط'], ['2.05', 'عادي'], ['2.35', 'واسع']];
  const seg = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(([v, l]) =>
    `<button data-v="${v}" aria-pressed="${String(cur) === v}">${l}</button>`).join('')}</div>`;
  openSheet(`<h3>الإعدادات</h3>
    <div class="setrow"><div><div class="lbl">المظهر</div></div>${seg('theme', th, S.settings.theme)}</div>
    <div class="setrow"><div><div class="lbl">حجم خط الحديث</div></div>${seg('size', sizes, String(S.settings.size))}</div>
    <div class="setrow"><div><div class="lbl">تباعد الأسطر</div></div>${seg('lh', lhs, String(S.settings.lh))}</div>
    <div class="setrow"><div><div class="lbl">المحفوظ</div><div class="sub">${S.saved.size} حديث</div></div>
      <button class="chip" id="clrSaved">مسح</button></div>
    <div class="setrow"><div><div class="lbl">نسخة جديدة</div><div class="sub">إن نزل تحديث للتطبيق</div></div>
      <button class="chip" id="updBtn">تحقق</button></div>
    ${installEvt ? '<div class="setrow"><div><div class="lbl">تثبيت على الشاشة</div><div class="sub">يفتح كتطبيق مستقل</div></div><button class="chip" id="instBtn">تثبيت</button></div>' : ''}`);
  $('#sheet-body').addEventListener('click', e => {
    const b = e.target.closest('[data-seg] button');
    if (b) {
      const seg = b.closest('[data-seg]').dataset.seg;
      const v = b.dataset.v;
      if (seg === 'theme') S.settings.theme = v;
      if (seg === 'size') S.settings.size = +v;
      if (seg === 'lh') S.settings.lh = v;
      saveSettings();
      $$(`[data-seg="${seg}"] button`).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      return;
    }
    if (e.target.closest('#instBtn') && installEvt) { installEvt.prompt(); installEvt = null; closeSheet(); return; }
    if (e.target.closest('#clrSaved')) { S.saved.clear(); Store.set('saved', []); toast('تم مسح المحفوظ'); closeSheet(); render(); }
    if (e.target.closest('#updBtn')) {
      if (window.__sw) window.__sw.update().then(() => toast('جارٍ التحقق…'));
    }
  });
}

/* ---------------- search ---------------- */
const TD = new TextDecoder();
function normalize(s) {
  let out = '';
  for (const ch of s) {
    if (DIAC.test(ch)) continue;
    let c = ch;
    if (c === 'أ' || c === 'إ' || c === 'آ') c = 'ا';
    else if (c === 'ى') c = 'ي';
    else if (c === 'ة') c = 'ه';
    else if (c === 'ؤ') c = 'و';
    else if (c === 'ئ') c = 'ي';
    if (!/[\u0621-\u063A\u0641-\u064A0-9A-Za-z]/.test(c)) c = ' ';
    if (c === ' ') { if (out.endsWith(' ')) continue; }
    out += c;
  }
  return out.trim();
}

async function ensureIndex(cb) {
  if (S.search.ready) return;
  if (S.search.loading) return S.search.loading;
  S.search.loading = (async () => {
    const res = await fetch('data/search.gz');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const len = +res.headers.get('content-length') || 0;
    let buf;
    if (res.body && res.body.getReader) {
      const reader = res.body.getReader();
      const chunks = []; let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); got += value.length;
        if (len && cb) cb(Math.min(88, Math.round(got / len * 88)));
      }
      buf = new Uint8Array(got);
      let o = 0; for (const c of chunks) { buf.set(c, o); o += c.length; }
    } else buf = new Uint8Array(await res.arrayBuffer());
    if (cb) cb(90);
    const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
    const raw = new Uint8Array(await new Response(stream).arrayBuffer());
    if (cb) cb(96);
    parseIndex(raw);
    S.search.ready = true;
    if (cb) cb(100);
  })();
  try { await S.search.loading; } catch (e) { S.search.loading = null; throw e; }
}

function parseIndex(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let o = 0;
  const hl = dv.getUint32(o, true); o += 4;
  const head = JSON.parse(TD.decode(u8.subarray(o, o + hl))); o += hl;
  const dl = dv.getUint32(o, true); o += 4;
  const words = TD.decode(u8.subarray(o, o + dl)).split('\u0000'); o += dl;
  const pl = dv.getUint32(o, true); o += 4;
  const post = u8.subarray(o, o + pl); o += pl;
  const vl = dv.getUint32(o, true); o += 4;
  const previews = TD.decode(u8.subarray(o, o + vl)).split('\u0000');
  const offs = new Uint32Array(words.length + 1);
  let p = 0;
  for (let i = 0; i < words.length; i++) {
    offs[i] = p;
    while (post[p] !== 0) { while (post[p] & 0x80) p++; p++; }
    p++;
  }
  offs[words.length] = p;
  const ranges = []; let acc = 0;
  for (const b of head.books) { ranges.push({ id: b.id, start: acc, count: b.count, numbers: b.numbers }); acc += b.count; }
  S.search.blob = { words, offs, post, previews, ranges };
}

function dictLower(prefix) {
  const { words } = S.search.blob;
  let lo = 0, hi = words.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (words[mid] < prefix) lo = mid + 1; else hi = mid; }
  return lo;
}
function postingsOf(i) {
  const { post, offs } = S.search.blob;
  const out = [];
  let p = offs[i], prev = -1, v = 0, shift = 0;
  while (post[p] !== 0) {
    const byte = post[p++];
    v += (byte & 0x7F) * (shift ? 2 ** shift : 1);
    if (byte & 0x80) shift += 7;
    else { prev += v; out.push(prev); v = 0; shift = 0; }
  }
  return out;
}
function tokenHits(tok, cap) {
  const m = new Map();
  const variants = [[tok, 5]];
  if (!tok.startsWith('ال') && tok.length >= 3) variants.push(['ال' + tok, 3]);
  let budget = cap || 220000;
  for (const [pre, baseW] of variants) {
    let i = dictLower(pre);
    const { words } = S.search.blob;
    let n = 0;
    while (i < words.length && words[i].startsWith(pre) && n < 400 && budget > 0) {
      const w = words[i] === pre ? baseW : (pre.length >= 3 ? 3 : 2);
      const ps = postingsOf(i);
      for (const g of ps) { if (!m.has(g)) m.set(g, w); }
      budget -= ps.length; n++;
      i++;
    }
  }
  return m;
}
function runQuery(q) {
  const toks = normalize(q).split(' ').filter(w => w.length >= 2).slice(0, 5);
  if (!toks.length) return { toks, hits: new Map() };
  const per = toks.map(t => tokenHits(t));
  let hits;
  if (per.length === 1) hits = per[0];
  else {
    const sorted = per.slice().sort((a, b) => a.size - b.size);
    const base = sorted[0];
    hits = new Map();
    for (const [gid, w] of base) {
      let s = w, ok = true;
      for (const m of per) { if (m === base) continue; const w2 = m.get(gid); if (w2 == null) { ok = false; break; } s += w2; }
      if (ok) hits.set(gid, s);
    }
    if (!hits.size) { for (const m of per) for (const [gid, w] of m) hits.set(gid, (hits.get(gid) || 0) + w); }
  }
  return { toks, hits };
}
function locate(gid) {
  for (const r of S.search.blob.ranges) {
    if (gid >= r.start && gid < r.start + r.count) return { book: r.id, n: r.numbers[gid - r.start], pv: S.search.blob.previews[gid] };
  }
  return null;
}
function highlight(pv, toks) {
  const { norm, map } = normalWithMap(pv);
  const ranges = [];
  for (const t of toks) {
    let i = 0;
    while ((i = norm.indexOf(t, i)) >= 0) {
      const end = i + t.length;
      const before = i === 0 || norm[i - 1] === ' ';
      const after = end >= norm.length || norm[end] === ' ';
      if (before && after) ranges.push([map[i], map[Math.min(end, norm.length)]]);
      i = end;
    }
  }
  if (!ranges.length) return esc(pv);
  ranges.sort((a, b) => a[0] - b[0]);
  let html = '', pos = 0;
  for (const [a, b] of ranges) {
    if (a < pos) continue;
    html += esc(pv.slice(pos, a)) + '<mark>' + esc(pv.slice(a, b)) + '</mark>';
    pos = b;
  }
  return html + esc(pv.slice(pos));
}

async function viewSearch(seq, put, q) {
  const total = S.lib.total;
  put(`<div class="wrap">
    <div class="searchbar"><div class="sinput">${I.search}
      <input id="q" type="search" inputmode="search" enterkeyhint="search" autocomplete="off"
        placeholder="ابحث في ${fmt(total)} حديث…" value="${esc(q)}" aria-label="بحث">
      <button class="clr" id="clr" aria-label="مسح" ${q ? '' : 'hidden'}>${I.close}</button>
    </div></div>
    <div id="results"></div>
  </div>`);
  const input = $('#q'), box = $('#results');
  const clr = $('#clr');
  let t;
  const doSearch = async val => {
    const query = val.trim();
    clr.hidden = !query;
    if (query.length < 2) {
      box.innerHTML = `<div class="empty"><div class="big">ابحث بكلمة من الحديث</div>
        <p>مثال: النية · بر الوالدين · صلاة الليل · الصدق</p></div>`;
      return;
    }
    box.innerHTML = `<div class="progress" id="pg"><span id="pgt">نجهّز فهرس البحث…</span>
      <div class="bar2"><i id="pgi" style="width:2%"></i></div></div>`;
    try {
      await ensureIndex(p => {
        const t1 = $('#pgt'), b1 = $('#pgi');
        if (t1) t1.textContent = 'نجهّز فهرس البحث… ' + p + '٪';
        if (b1) b1.style.width = Math.max(2, p) + '%';
      });
    } catch (e) {
      box.innerHTML = `<div class="empty"><div class="big">تعذر تحميل الفهرس</div>
        <p>يحتاج البحث تحميله مرة واحدة مع الإنترنت (نحو ٢ ميجابايت).</p></div>`;
      return;
    }
    if (seq !== renderSeq) return;
    const { toks, hits } = runQuery(query);
    const list = Array.from(hits.entries()).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 40);
    if (!list.length) {
      box.innerHTML = `<div class="empty"><div class="big">لا نتائج</div><p>جرّب كلمة واحدة أقصر، أو صيغة أخرى.</p></div>`;
      return;
    }
    box.innerHTML = `<div class="rescount">${fmt(list.length)} نتيجة${list.length === 40 ? ' (الأولى)' : ''}</div>` +
      list.map(([gid, sc]) => {
        const L = locate(gid); if (!L) return '';
        const b = bookOf(L.book);
        return `<a class="result" href="#/h/${L.book}/${L.n}">
          <div class="top"><span class="bk">${esc(b ? b.title : L.book)}</span><span>·</span><span>حديث ${fmt(L.n)}</span></div>
          <div class="pv">${highlight(L.pv, toks)}</div></a>`;
      }).join('');
  };
  input.addEventListener('input', () => {
    clearTimeout(t);
    const v = input.value;
    try { history.replaceState(null, '', '#/s/' + encodeURIComponent(v)); } catch (e) {}
    t = setTimeout(() => doSearch(v), 260);
  });
  clr.onclick = () => { input.value = ''; input.focus(); try { history.replaceState(null, '', '#/s/'); } catch (e) {} doSearch(''); };
  if (q) doSearch(q);
  else {
    doSearch('');
    if (sessionStorage.getItem('sanad.searched') === '1') input.focus();
  }
  sessionStorage.setItem('sanad.searched', '1');
}

/* ---------------- boot ---------------- */
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  window.__hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { scope: './' }).then(reg => {
    window.__sw = reg;
    reg.addEventListener('updatefound', () => {});
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (window.__hadController) toast('تم تحديث سند');
  });
}
addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); installEvt = e;
});
addEventListener('online', () => toast('عاد الاتصال'));
addEventListener('offline', () => toast('أنت بدون اتصال — الكتب المحملة تعمل'));

(function boot() {
  applyTheme();
  if (!location.hash) history.replaceState(null, '', '#/');
  render();
  registerSW();
})();

/* ---------------- isnad chains & narrators ---------------- */
const PH = { 30000: 'موضع انقطاع', 30001: 'موضع تعليق', 30002: 'موضع إرسال', 1131: 'اسم مبهم' };
const N = { dir: null, dirLoading: null, dirById: null, kg: new Map(), chains: new Map(), stats: null };

async function chainFor(bid, n) {
  if (!N.chains.has(bid)) N.chains.set(bid, getJSON(`data/c/${bid}.json`).catch(() => ({})));
  const all = await N.chains.get(bid);
  return all[String(n)] || null;
}
async function narratorDir(cb) {
  if (N.dir) return N.dir;
  if (!N.dirLoading) N.dirLoading = (async () => {
    const res = await fetch('data/n/dir.json');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const len = +res.headers.get('content-length') || 0;
    let text;
    if (res.body && res.body.getReader && len) {
      const rd = res.body.getReader(); const parts = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (cb) cb(Math.min(95, Math.round(got / len * 95))); }
      const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
      text = new TextDecoder().decode(buf);
    } else text = await res.text();
    N.dir = JSON.parse(text);
    N.dirById = new Map(N.dir.map(r => [r[0], r]));
    if (cb) cb(100);
  })();
  try { await N.dirLoading; } catch (e) { N.dirLoading = null; throw e; }
  return N.dir;
}
function narRow(id) { return (N.dirById && N.dirById.get(+id)) || null; }
function narName(id) {
  const r = narRow(id);
  if (r) return r[1] || r[2];
  return PH[id] || ('#' + id);
}
async function kgEntry(id) {
  const r = narRow(id);
  if (!r) return null;
  const b = r[6];
  if (!N.kg.has(b)) N.kg.set(b, getJSON(`data/kg/${b}.json`).catch(() => ({})));
  const obj = await N.kg.get(b);
  return obj[String(id)] || null;
}
async function narrator(id) { const e = await kgEntry(id); return e ? e.r : null; }
async function narHadiths(id) { const e = await kgEntry(id); return (e && e.h) || []; }
async function narEdges(id) { const e = await kgEntry(id); return (e && e.e) || {}; }

function chainBlock(chain) {
  if (!chain || !chain.length) return '';
  const nodes = chain.slice(1);
  if (!nodes.length) return '';
  const rows = nodes.map(id => {
    const ph = !!PH[id];
    const r = narRow(id);
    const companion = r && r[4] === 1;
    const label = ph ? PH[id] : narName(id);
    return `<a class="cn${ph ? ' ph' : ''}${companion ? ' sahabi' : ''}" ${ph ? '' : `href="#/n/${id}"`} data-id="${id}">
      <span class="dot"></span>
      <span class="nm">${esc(label)}</span>
      ${companion ? '<span class="tag">صحابي</span>' : ''}
      ${ph ? '' : `<span class="chev">${I.back}</span>`}
    </a>`;
  }).join('');
  return `<section class="chainbox">
    <div class="chain-h"><h3>السند</h3><span class="hint">${nodes.length} رواة · اضغط على أي راوٍ</span></div>
    <div class="chain">${rows}</div>
    <p class="credit">بيانات الأسانيد من «الجامع — Hadith Knowledge Graph» · رخصة CC BY 4.0</p>
  </section>`;
}

/* ---------------- narrator page ---------------- */
async function viewNarrator(seq, put, id) {
  put(`<div class="wrap"><div class="sk sk-card" style="height:150px"></div><div class="sk sk-card"></div></div>`);
  try { await narratorDir(); } catch (e) {}
  if (seq !== renderSeq) return;
  const r = narRow(id);
  if (!r) { put(`<div class="wrap"><div class="empty"><div class="big">راوٍ غير موجود</div><a class="btn ghost" href="#/net">شبكة الرواة</a></div></div>`); return; }
  const rec = await narrator(id);
  if (seq !== renderSeq) return;
  const nid = +id;
  const name = rec?.s || r[1] || r[2] || '#' + id;
  const full = rec?.f || '';
  const death = rec?.d ? 'سنة ' + rec.d + ' هـ' : '';
  const dr = rec?.dr || '';
  const tab = r[4] ? 'الطبقة ' + r[4] : '';
  const chainsCount = r[5] || 0;
  const teachers = r[8] || 0, students = r[9] || 0;
  const quotes = (rec?.q || []).map(([c, t]) => `<blockquote class="quote"><p>${esc(t)}</p><cite>${esc(c)}</cite></blockquote>`).join('');
  const isPh = !!PH[nid];
  const hadiths = await narHadiths(id);
  if (seq !== renderSeq) return;
  const rows = hadiths.slice(0, 30).map(([bi, hn]) => {
    const b = S.lib.books[bi];
    return `<a class="hrow" href="#/h/${b.id}/${hn}"><span class="b">${esc(b.title)}</span><span class="n">${fmt(hn)}</span></a>`;
  }).join('');

  put(`<div class="wrap">
    <div class="nar-head">
      ${isPh ? '<span class="ph-badge">ليس راويًا</span>' : ''}
      <h1>${esc(name)}</h1>
      ${full && full !== name ? `<div class="full">${esc(full)}</div>` : ''}
      <div class="nar-meta">
        ${death ? `<span>${esc(death)}</span>` : ''}
        ${dr ? `<span>${esc(dr)}</span>` : ''}
        ${tab ? `<span>${esc(tab)}</span>` : ''}
      </div>
    </div>
    ${isPh ? `<div class="note">هذا الموضع ليس راويًا: ${esc(PH[nid])}. يظهر في الأسانيد كعلامة على الانقطاع أو الإرسال أو التعليق، ولا يُنسب إليه حكم.</div>` : ''}
    ${rec?.v ? `<div class="verdict"><div class="v">${esc(rec.v)}</div><div class="vc">${rec.vc ? 'قاله: ' + esc(rec.vc) : 'من غير تعيين قائل في المصدر'}</div></div>` : '<div class="note">لا يوجد حكم منقول لهذا الراوي في المصدر.</div>'}
    <div class="nar-stats">
      <div><b>${fmt(chainsCount)}</b><span>إسنادًا</span></div>
      <div><b>${fmt(teachers)}</b><span>شيخًا</span></div>
      <div><b>${fmt(students)}</b><span>تلميذًا</span></div>
    </div>
    ${quotes ? `<div class="section-h"><h2>أقوال النقاد</h2></div><div class="quotes">${quotes}</div>` : ''}
    ${isPh ? '' : `<div class="section-h"><h2>في الشبكة</h2></div>
    <a class="btn ghost" href="#/net/${id}">اعرض شبكته</a>`}
    ${hadiths.length ? `<div class="section-h"><h2>أحاديثه</h2><span class="hint">${fmt(hadiths.length)} حديثًا</span></div>
      <div class="hrows">${rows}</div>${hadiths.length > 30 ? '<p class="small muted center">أول ٣٠ حديثًا</p>' : ''}` : ''}
    <p class="credit">بيانات الرواة من «الجامع — Hadith Knowledge Graph» · رخصة CC BY 4.0</p>
  </div>`);
}

/* ---------------- narrator network ---------------- */
function netGraph(id, edges, row) {
  const W = 390, H = 470, cx = W / 2, cy = H / 2;
  const T = (edges.t || []).slice(0, 6);
  const S = (edges.s || []).slice(0, 6);
  const nodes = [];
  const links = [];
  const place = (list, side, total) => list.map(([nid, c], i) => {
    const n = list.length;
    const spread = 128;
    const a = (side === 't' ? -1 : 1) * (Math.PI / 2) + (i - (n - 1) / 2) * (spread * Math.PI / 180);
    const R = 150;
    const x = cx + Math.cos(a) * R * (side === 't' ? 1 : -1) * -1;
    const y = cy + Math.sin(a) * R * (side === 't' ? 1 : -1) * -1;
    return { nid, c, x, y };
  });
  // teachers to the right, students to the left (RTL reading: shaykh right of the student)
  const right = T.map(([nid, c], i) => {
    const n = T.length, a = -0.9 + (i - (n - 1) / 2) * (1.8 / Math.max(1, n - 1));
    return { nid, c, x: cx + Math.cos(a) * 138, y: cy + Math.sin(a) * 138 };
  });
  const left = S.map(([nid, c], i) => {
    const n = S.length, a = Math.PI - 0.9 + (i - (n - 1) / 2) * (1.8 / Math.max(1, n - 1));
    return { nid, c, x: cx + Math.cos(a) * 138, y: cy + Math.sin(a) * 138 };
  });
  const parts = [];
  const link = (a, b) => `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="var(--line)" stroke-width="1.2"/>`;
  const node = (x, y, label, sub, kind) => {
    const ph = kind === 'ph';
    return `<g class="gnode ${kind}">
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" class="${kind}"/>
      <text x="${x.toFixed(1)}" y="${(y - 9).toFixed(1)}" text-anchor="middle" class="gl">${esc(label)}</text>
      ${sub ? `<text x="${x.toFixed(1)}" y="${(y + 15).toFixed(1)}" text-anchor="middle" class="gs">${esc(sub)}</text>` : ''}
    </g>`;
  };
  const C = { x: cx, y: cy };
  right.forEach(n => parts.push(link(n, C)));
  left.forEach(n => parts.push(link(C, n)));
  const rightNodes = right.map(n => {
    const row = narRow(n.nid);
    const comp = row && row[4] === 1;
    const ph = !!PH[n.nid];
    const lbl = (narName(n.nid) || '').slice(0, 16);
    return `<a href="${ph ? '#/net' : '#/net/' + n.nid}" class="glink">${node(n.x, n.y, lbl, fmt(n.c), ph ? 'ph' : comp ? 'sahabi' : 'nar')}</a>`;
  }).join('');
  const leftNodes = left.map(n => {
    const row = narRow(n.nid);
    const comp = row && row[4] === 1;
    const ph = !!PH[n.nid];
    const lbl = (narName(n.nid) || '').slice(0, 16);
    return `<a href="${ph ? '#/net' : '#/net/' + n.nid}" class="glink">${node(n.x, n.y, lbl, fmt(n.c), ph ? 'ph' : comp ? 'sahabi' : 'nar')}</a>`;
  }).join('');
  const centre = `<g>
    <circle cx="${cx}" cy="${cy}" r="9" fill="var(--accent)"/>
    <text x="${cx}" y="${cy - 16}" text-anchor="middle" class="gc">${esc((narName(id) || '').slice(0, 20))}</text>
  </g>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="netgraph" role="img" aria-label="شبكة الرواة">
    ${parts.join('')}${rightNodes}${leftNodes}${centre}
  </svg>
  <div class="legend">
    <span><i class="d nar"></i> راوٍ</span>
    <span><i class="d sahabi"></i> صحابي</span>
    <span><i class="d ph"></i> موضع انقطاع</span>
    <span class="muted">يمينًا: شيوخه · يسارًا: تلاميذه</span>
  </div>`;
}

async function viewNet(seq, put, id) {
  put(`<div class="wrap">
    <div class="net-head">
      ${id ? `<h1 class="compact">شبكة الرواة</h1>` : `<h1>شبكة الرواة</h1>
      <p class="small muted">اختر راويًا لترى من أخذ عنه ومن أخذ عنه.</p>
      <div class="sinput" style="margin-top:10px">${I.search}
        <input id="nq" type="search" placeholder="ابحث باسم راوٍ…" autocomplete="off" aria-label="بحث في الرواة">
      </div>`}
    </div>
    <div id="netbox"></div></div>`);
  const box = $('#netbox'), input = $('#nq');
  let dir;
  try {
    dir = await narratorDir(p => { box.innerHTML = `<div class="progress"><span>نجهّز جدول الرواة… ${p || 0}٪</span><div class="bar2"><i style="width:${p || 2}%"></i></div></div>`; });
  } catch (e) {
    box.innerHTML = `<div class="empty"><div class="big">تعذر تحميل جدول الرواة</div><p>يحتاج تحميله مرة واحدة مع الإنترنت.</p></div>`;
    return;
  }
  if (seq !== renderSeq) return;

  const drawCenter = async (nid) => {
    box.innerHTML = `<div class="sk sk-card" style="height:430px"></div>`;
    const edges = await narEdges(nid);
    if (seq !== renderSeq) return;
    const row = narRow(nid);
    box.innerHTML = `
      <div class="net-bar">
        <a class="chip" href="#/n/${nid}">صفحة الراوي</a>
        <button class="chip" id="netBack">رجوع</button>
      </div>
      ${netGraph(nid, edges, row)}
      <p class="small muted center" style="margin-top:6px">اضغط على أي راوٍ لتنتقل إليه</p>`;
    const back = $('#netBack');
    if (back) back.onclick = () => { history.length > 1 ? history.back() : go('#/net'); };
  };

  const renderList = (q) => {
    const nq = normalize(q || '');
    let rows = dir;
    if (nq) rows = dir.filter(r => normalize((r[1] || '') + ' ' + (r[2] || '')).includes(nq));
    rows = rows.slice().sort((a, b) => b[5] - a[5]).slice(0, q ? 30 : 12);
    box.innerHTML = `<div class="section-h"><h2>${q ? 'النتائج' : 'أكثر الرواة إسنادًا'}</h2></div>` +
      rows.map(r => `<a class="nrow" href="#/net/${r[0]}">
        <span class="nm">${esc(r[1] || r[2])}</span>
        <span class="sub">${r[3] ? 'ت ' + r[3] + ' هـ · ' : ''}${fmt(r[5])} إسنادًا${r[7] ? ' · موضع انقطاع' : ''}</span>
      </a>`).join('');
  };

  if (input) input.addEventListener('input', () => { clearTimeout(input._t); input._t = setTimeout(() => renderList(input.value.trim()), 200); });
  if (id) drawCenter(+id); else renderList('');
}
