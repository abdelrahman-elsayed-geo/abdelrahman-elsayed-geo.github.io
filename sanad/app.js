'use strict';
/* سند — قارئ الحديث. كل نص هنا منقول كما هو من الكتب المذكورة في «عن سند». */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n).toLocaleString('en-US');

/* Arabic counted noun: 1 singular, 2 the dual (which needs no digit), 3–10 the plural, 11 and up the
   singular accusative. One place, so every count in the app agrees the same way. */
const AR_NOUN = {
  hadith: ['حديث', 'حديثان', 'أحاديث', 'حديثًا'],
  kitab: ['كتاب', 'كتابان', 'كتب', 'كتابًا'],
  bab: ['باب', 'بابان', 'أبواب', 'بابًا'],
  natija: ['نتيجة', 'نتيجتان', 'نتائج', 'نتيجةً'],
  isnad: ['إسناد', 'إسنادان', 'أسانيد', 'إسنادًا'],
  shaykh: ['شيخ', 'شيخان', 'شيوخ', 'شيخًا'],
  rawi: ['راوٍ', 'راويان', 'رواة', 'راويًا']
};
function arCount(n, key) {
  const [one, two, many, acc] = AR_NOUN[key];
  const v = Math.abs(Number(n) || 0);
  if (v === 2) return two;
  if (v >= 3 && v <= 10) return fmt(v) + ' ' + many;
  if (v >= 11) return fmt(v) + ' ' + acc;
  return fmt(v) + ' ' + one;
}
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
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5" width="3.6" height="14" rx="1"/><rect x="13.4" y="5" width="3.6" height="14" rx="1"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0"/><path d="M12 18v3"/></svg>',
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
  { id: 'saved', label: 'المحفوظ', icon: 'mark', href: '#/saved' },
  { id: 'library', label: 'الشاملة', icon: 'book', href: '#/lib' }
];
function renderTabs(active) {
  $('#tabs').innerHTML = TABS.map(t =>
    `<a class="tab" href="${t.href}" ${t.id === active ? 'aria-current="page"' : ''}>${I[t.icon]}<span>${t.label}</span></a>`
  ).join('');
}
function renderBar(r) {
  const bar = $('#bar');
  /* every control carries a word next to its icon: an icon alone is a guess for a first-time reader */
  const back = `<button class="iconbtn" id="backBtn" aria-label="رجوع">${I.back}<span>رجوع</span></button>`;
  const gear = `<button class="iconbtn" id="setBtn" aria-label="الإعدادات">${I.gear}<span>الإعدادات</span></button>`;
  if (r.name === 'home') {
    bar.innerHTML = `<div class="bar-grow"></div>
      <a class="iconbtn" href="#/about" aria-label="عن التطبيق">${I.info}<span>عن سند</span></a>${gear}`;
  } else if (r.name === 'book') {
    const b = bookOf(r.m[1]);
    bar.innerHTML = back + `<div class="bar-grow"><div class="bar-title">${esc(b ? b.title : '')}</div>
      <div class="bar-sub">${b ? arCount(b.count, 'hadith') : ''}</div></div>${gear}`;
  } else if (r.name === 'hadith') {
    const b = bookOf(r.m[1]);
    bar.innerHTML = back + `<div class="bar-grow"><div class="bar-sub">${esc(b ? b.title : '')}</div>
      <div class="bar-title">حديث ${esc(r.m[2])}</div></div>${gear}`;
  } else if (r.name === 'library') {
    bar.innerHTML = `<div class="bar-grow"><div class="bar-title">الشاملة</div>
      <div class="bar-sub">كتب السنة والفقه واللغة، كما هي</div></div>${gear}`;
  } else if (r.name === 'libbook') {
    bar.innerHTML = `<a class="iconbtn" href="#/lib" aria-label="رجوع">${I.back}<span>رجوع</span></a>
      <div class="bar-grow"><div class="bar-title" id="libTitle"></div><div class="bar-sub" id="libSub"></div></div>${gear}`;
  } else if (r.name === 'check') {
    bar.innerHTML = back + `<div class="bar-grow"><div class="bar-title">تحقق من حديث</div></div>`;
  } else if (r.name === 'search') {
    bar.innerHTML = `<div class="bar-grow"><div class="bar-title">بحث</div></div>${gear}`;
  } else if (r.name === 'narrator') {
    bar.innerHTML = back + `<div class="bar-grow"><div class="bar-title">راوٍ</div>
      <div class="bar-sub">من الأسانيد</div></div>
      <a class="iconbtn" href="#/net" aria-label="شبكة الرواة">${I.chain}<span>الشبكة</span></a>`;
  } else if (r.name === 'net') {
    bar.innerHTML = (r.m[1] ? back : '') + `<div class="bar-grow"><div class="bar-title">شبكة الرواة</div></div>
      <a class="iconbtn" href="#/" aria-label="الكتب">${I.book}<span>الكتب</span></a>`;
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
  if (h === 'check') return { name: 'check', m: [''] };
  if (h === 'saved') return { name: 'saved', m: [''] };
  if (h === 'about') return { name: 'about', m: [''] };
  if ((m = h.match(/^lib(?:\/(\d+))?$/))) return { name: m[1] ? 'libbook' : 'library', m };
  return { name: 'home', m: [''] };
}
function go(hash) { sessionStorage.setItem('sanad.used', '1'); location.hash = hash; }

async function render() {
  const seq = ++renderSeq;
  if (typeof stopSpeech === 'function') stopSpeech();
  const r = currentRoute();
  sessionStorage.setItem('sanad.used', '1');
  renderBar(r);
  renderTabs(r.name === 'home' ? 'home' : r.name === 'search' ? 'search' : r.name === 'saved' ? 'saved' : (r.name === 'net' || r.name === 'narrator') ? 'net' : (r.name === 'library' || r.name === 'libbook') ? 'library' : '');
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
  else if (r.name === 'check') viewCheck(seq, put);
  else if (r.name === 'library') viewLibrary(seq, put);
  else if (r.name === 'libbook') viewLibBook(seq, put, +r.m[1]);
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
      <span class="c">${arCount(b.count, 'hadith')}${dl[b.id] ? ' · محفوظ' : ''}</span>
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
      <a class="searchfield" href="#/s/" id="homeSearch">${I.search}<span>ابحث في ${arCount(lib.total, 'hadith')}…</span></a>
    </section>
    ${cont}
    <div class="section-h"><h2>المكتبة</h2><span class="hint">${arCount(lib.books.length, 'kitab')}</span></div>
    <div class="books">${cards}</div>
    <div class="note"><b>الكتب:</b> ${lib.books.map(b => esc(b.title)).join(' · ')}.
    النصوص منقولة كما وردت في هذه الكتب، وأحكام المحدثين كما هي دون ترجمة أو تعديل. لا شرح ولا فتوى هنا.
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
  Fload(id);
  let nums, fd = null;
  try { nums = await numbersOf(id); } catch (e) { nums = null; }
  try { fd = await facets(id); } catch (e) { fd = null; }
  if (seq !== renderSeq) return;

  const dl = dlState();
  const chips = b.sections.map(s =>
    `<button class="chip" data-from="${s.from}">${esc(s.ar || (fmt(s.from) + ' – ' + fmt(s.to)))}</button>`).join('');
  put(`<div class="wrap">
    <div class="book-head">
      <h1>${esc(b.title)}</h1>
      <div class="meta">${esc(b.author)} · ${arCount(b.count, 'hadith')} · ${arCount(b.sections.length, 'bab')}</div>
    </div>
    <div class="railwrap"><div class="rail" id="rail">
      <button class="chip ghost" id="secBtn">الأبواب</button>
      <button class="chip ghost" id="jumpBtn">اذهب إلى رقم</button>
      <button class="chip ghost" id="dlBtn">${dl[id] ? 'محفوظ للقراءة بدون نت' : 'تحميل للقراءة بدون نت'}</button>
      ${chips}
    </div></div>
    <div id="fbarSlot"></div>
    <div class="hlist" id="hlist"></div>
    <div class="sentinel" id="sentinel"></div>
  </div>`);

  const list = $('#hlist');
  const slot = $('#fbarSlot');
  const state = { next: 0, done: false, busy: false, start: 0, filtered: null, page: 0 };
  let io = null;

  async function drawBar(count) {
    if (!slot) return;
    if (Fcount()) { try { await narratorDir(); } catch (e) {} }
    slot.innerHTML = filterBar(b, count);
    const fo = $('#fOpen'); if (fo) fo.onclick = () => openFilterSheet(b, () => { Fsave(id); refresh(); });
    const so = $('#sOpen'); if (so) so.onclick = () => openSortSheet(() => { Fsave(id); refresh(); });
    const fc = $('#fClear'); if (fc) fc.onclick = () => { F.narrators.clear(); F.companions.clear(); F.grades.clear(); F.chapters.clear(); F.isnad = null; Fsave(id); refresh(); };
    slot.querySelectorAll('[data-rm]').forEach(el => el.onclick = () => {
      const [k, v] = el.dataset.rm.split(':');
      if (k === 'isnad') F.isnad = null;
      else F[k].delete(k === 'grades' || k === 'chapters' ? +v : +v);
      Fsave(id); refresh();
    });
  }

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
    if (state.done || state.filtered || seq !== renderSeq) return;
    if (list.scrollHeight < window.innerHeight * 1.8) append();
  }
  function watch() {
    if (io) io.disconnect();
    if (state.done || state.filtered) return;
    const sentinel = $('#sentinel');
    if (!sentinel) return;
    io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) append(); }, { rootMargin: '600px 0px' });
    io.observe(sentinel);
  }

  async function appendFilteredPage() {
    const numsList = state.filtered;
    const slice = numsList.slice(state.page, state.page + 40);
    state.page += slice.length;
    if (!slice.length) return;
    const byShard = new Map();
    for (const n of slice) {
      const i = nums.indexOf(n);
      if (i < 0) continue;
      const s = Math.floor(i / 100);
      if (!byShard.has(s)) byShard.set(s, []);
      byShard.get(s).push(n);
    }
    const recs = new Map();
    for (const [s, ns] of byShard) {
      try {
        const sh = await shardOf(id, s);
        for (const rec of sh) recs.set(rec.n, rec);
      } catch (e) {}
    }
    if (seq !== renderSeq) return;
    const html = slice.map(n => recs.get(n)).filter(Boolean).map(rec => hadithCard(b, rec)).join('');
    list.insertAdjacentHTML('beforeend', html || '<div class="empty">لا نتائج بهذه التصفية.</div>');
  }

  async function refresh() {
    if (!fd) return;
    if (!Fcount() && F.sort === 'n') {
      state.filtered = null; state.done = false; state.next = 0;
      list.innerHTML = '';
      drawBar(b.count);
      await append(); watch();
      return;
    }
    const idxs = fSort(fMatch(fd.f, fd.ch, fd.nums, F), fd.f, fd.ch, fd.nums, F.sort);
    state.filtered = idxs.map(i => fd.nums[i]);
    state.page = 0; state.done = true;
    list.innerHTML = '';
    drawBar(state.filtered.length);
    if (!state.filtered.length) { list.innerHTML = '<div class="empty"><div class="big">لا أحاديث بهذه التصفية</div><p>جرّب رفع أحد الشروط.</p></div>'; return; }
    await appendFilteredPage();
    if (state.filtered.length > state.page) {
      list.insertAdjacentHTML('beforeend', '<div style="text-align:center;margin:14px 0"><button class="btn ghost" id="moreF" style="max-width:220px;margin:0 auto">المزيد</button></div>');
      const m = $('#moreF'); if (m) m.onclick = async () => { m.remove(); await appendFilteredPage(); if (state.filtered.length > state.page) m2(); };
      const m2 = () => { list.insertAdjacentHTML('beforeend', '<div style="text-align:center;margin:14px 0"><button class="btn ghost" id="moreF2" style="max-width:220px;margin:0 auto">المزيد</button></div>'); const mm = $('#moreF2'); if (mm) { mm.id = 'moreF'; mm.onclick = async () => { mm.remove(); await appendFilteredPage(); if (state.filtered.length > state.page) m2(); }; } };
    }
  }

  async function jumpTo(number, smooth) {
    if (!nums) return;
    let idx = nums.indexOf(number);
    if (idx < 0) { toast('الرقم غير موجود في هذا الكتاب'); return; }
    if (Fcount() || F.sort !== 'n') { toast('امسح التصفية للانتقال بالرقم'); return; }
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

  await refresh();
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

/* Wake the voice service once per session, so the first tap does not pay a cold start. */
let WARMED = false;
async function warmVoice() {
  if (WARMED) return;
  WARMED = true;
  try { const m = await import('./tts/remote.js'); await m.serviceReady(); } catch (e) {}
}

const PREFETCHED = new Set();
async function prefetchNextHadith(b, n) {
  if (!SP.everPlayed) return;                 // nothing is fetched until he has actually listened once
  const k = b.id + ':' + n;
  if (PREFETCHED.has(k)) return;
  PREFETCHED.add(k);
  try {
    const mod = await import('./tts/remote.js');
    const f = await findHadith(b, n);
    if (!f || !f.rec || !f.rec.t) return;
    const { isnad, matn } = splitIsnad(f.rec.t || '');
    const t = [isnad, matn].filter(Boolean).join('. ').slice(0, 600);
    if (t) mod.prefetch(t, null);
  } catch (e) {}
}

async function viewHadith(seq, put, id, n) {
  const b = bookOf(id);
  if (!b) { put(`<div class="wrap"><div class="empty"><div class="big">غير موجود</div></div></div>`); return; }
  put(`<div class="wrap"><p class="loadline">جارٍ تحميل الكتاب…</p><div class="sk sk-card" style="height:220px"></div><div class="sk sk-card"></div></div>`);
  let found = null;
  try { found = await findHadith(b, n); } catch (e) {}
  if (seq !== renderSeq) return;
  if (!found) {
    put(`<div class="wrap"><div class="empty"><div class="big">لا يوجد حديث بهذا الرقم</div>
      <p>${esc(b.title)} يحتوي على ${arCount(b.count, 'hadith')}.</p>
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

  const grades = (rec.g || []).map(g => {
    const ar = arGrade(g[1]);
    /* two fixed lines per grade: the source string, then its Arabic form — or an empty line of the same
       height when no word is recognised, so a list of four grades stays a list */
    return `
    <div class="grade"><div class="gline"><span class="who">${esc(g[0])}</span><span class="val ${/sahih/i.test(g[1]) ? 'sahih' : ''}">${esc(g[1])}</span></div><span class="gar">${ar ? esc(ar) : ''}</span></div>`;
  }).join('');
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
    ${listenBar()}
    <div id="chainSlot"></div>
    <div class="grades">
      <h3>أحكام المحدثين كما وردت في المصدر</h3>
      ${grades || '<div class="grade none">لا يذكر مصدرنا حكمًا خاصًا بهذا الحديث.</div>'}
    </div>
    <div class="meta-block">
      ${refLine}
      ${sunnah ? `<div class="meta-row"><b>قارن النص في الموقع:</b><a href="${sunnah}" target="_blank" rel="noopener">sunnah.com</a></div>` : ''}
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

  wireListen(matn || '', isnad || '');
  if (nextN != null) prefetchNextHadith(b, nextN);
  warmVoice();
  (async () => {
    try {
      const ch = await chainFor(b.id, n);
      if (ch) S.lastChain = ch.slice(1);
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
      <p style="margin:0 0 12px">سند تطبيق لقراءة الحديث النبوي: يعرض النصوص كما وردت في كتبها، بلا شرح ولا فتوى ولا إعادة صياغة.
      كل حديث هنا منقول حرفيًا، وأحكام المحدثين معروضة كما وردت.</p>
      <p style="margin:0 0 12px"><b>الكتب:</b> ${lib.books.map(b => esc(b.title) + ' (' + fmt(b.count) + ')').join(' · ')}.
      الإجمالي ${arCount(lib.total, 'hadith')}.</p>
      <p style="margin:0"><b>ما لا نفعله:</b> لا نشرح، ولا نرجّح، ولا ننسخ نصًا من غير المصدر، ولا نولّد حديثًا.
      عندنا أن الحكم الشرعي يُسأل عنه أهل العلم.</p>
    </div>

    <div class="section-h"><h2>المصادر</h2></div>
    <p class="src-line">سند يذكر مصادره صراحةً: لا نص حديث ولا إسناد ولا اسم راوٍ ولا تاريخ وفاة ولا حكم كتبناه من عندنا،
    بل كل ذلك منقول من المصادر المذكورة هنا.</p>
    <ul class="srclist">
      <li>
        <div class="sn">الكتب ونصوصها</div>
        <div class="sd">نصوص الأحاديث وأرقامها وأحكام المحدثين، منقولة كما وردت في هذه الكتب: لا شرح ولا فتوى،
        ولا متن ولا حكم كتبناه من عندنا. وما لم يكن في الكتاب حكم منقول ظهر الحديث بلا حكم.
        والأحكام معروضة كما كتبها أصحابها، وبعضها بحروف لاتينية كما في المصدر؛ ويُعرض بجانب كل كلمة حكم لها مقابل عربي معروف،
        وما لا نعرف له مقابًلا يبقى كما كتبه المصدر.</div>
        <div class="sl" style="line-height:2">${lib.books.map(b => esc(b.title) + (b.author && b.author !== b.title ? ' — ' + esc(b.author) : '')).join('<br>')}</div>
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
      <li>
        <div class="sn">الصوت</div>
        <div class="sd">صوت القراءة يعمل داخل التطبيق نفسه، لا على خادم. الصوت الأساسي هو «بيان» (Bayan، صوت مراد،
        مبني على MagpieTTS)، يُنزَّل مرة واحدة (٦٧٦ ميجابايت، بنسبة ٧٠٨ ميجابايت بالعدّ العشري) ثم يعمل بلا إنترنت،
        ويحتاج WebGPU. وحيث لا يتوفر WebGPU أو لا يستطيع الجهاز تشغيله، يقرأ التطبيق بصوت Piper العربي
        (ar_JO-kareem-medium، نحو ٣١ ميجابايت) ويقول ذلك في سطر واحد تحت شريط الاستماع.
        التراخيص كما هي: أوزان بيان بترخيص NVIDIA Open Model، ونموذج Piper MIT، وأداة التشكيل libtashkeel MIT،
        ومحرّك onnxruntime-web MIT، والواجهة الصوتية espeak-ng — ومعها محوّل piper من النص إلى أصوات — GPL-3.0.
        ولأن هذه الواجهة GPL-3.0 فإن ترخيص «سند» نفسه GPL-3.0.</div>
        <div class="sl"><a href="https://github.com/KhaledElAnsari/nutuq" target="_blank" rel="noopener">Nutuq — Khaled Al-Ansari</a>
          · <a href="https://huggingface.co/anwar-dev/Bayan-Arabic-TTS-v1.0" target="_blank" rel="noopener">Bayan — Anwar Had</a>
          · <a href="https://huggingface.co/rhasspy/piper-voices" target="_blank" rel="noopener">rhasspy/piper-voices</a>
          · <a href="https://github.com/mush42/libtashkeel" target="_blank" rel="noopener">libtashkeel</a>
          · <a href="https://github.com/espeak-ng/espeak-ng" target="_blank" rel="noopener">espeak-ng</a></div>
        <div class="sd" style="margin-top:8px">حالة الصوت على هذا الجهاز</div>
        ${voiceDiagHtml()}
      </li>
      <li>
        <div class="sn">كتب الرجال</div>
        <div class="sd">نصوص تراجم الرواة كما وردت في هذه الكتب، مع موضع كل ترجمة. تُعرض فقط للرواة الذين لهم ترجمة فيها، والتغطية تختلف من كتاب إلى آخر وليست كاملة.</div>
        <div class="sl" style="line-height:2">
          تقريب التهذيب — ابن حجر العسقلاني (ت 852هـ)، تحقيق محمد عوامة، دار الرشيد، سوريا، الطبعة الأولى.<br>
          الكاشف — الذهبي (ت 748هـ)، تحقيق محمد عوامة وأحمد محمد نمر الخطيب، دار القبلة للثقافة الإسلامية ومؤسسة علوم القرآن، جدة، الطبعة الأولى 1413هـ.<br>
          تهذيب التهذيب — ابن حجر (ت 852هـ)، باعتناء إبراهيم الزيبق وعادل مرشد، مؤسسة الرسالة، بيروت، الطبعة الأولى 1435هـ/2014م، 4 أجزاء.<br>
          ميزان الاعتدال — الذهبي (ت 748هـ)، تحقيق علي محمد البجاوي، دار المعرفة، بيروت، الطبعة الأولى 1382هـ/1963م، 4 أجزاء.<br>
          الجرح والتعديل — ابن أبي حاتم الرازي (ت 327هـ)، مطبعة مجلس دائرة المعارف العثمانية، حيدر آباد الدكن، الطبعة الأولى 1371هـ/1952م.<br>
          الثقات — ابن حبان (ت 354هـ)، بإعانة وزارة المعارف الهندية، مراقبة د. محمد عبد المعيد خان، دائرة المعارف العثمانية.
        </div>
      </li>
      <li>
        <div class="sn">المكتبة الشاملة</div>
        <div class="sd">كتب السنة والفقه واللغة والتفسير والتراجم من «الشاملة»: نص كل صفحة كما خزّنه المصدر بحروفه،
        ومعها حواشي الصفحة. لا نغيّر حرفًا ولا نضيف شرحًا ولا نؤلّف عنوانًا، والصفحة التي لا نص لها في المصدر تظهر بلا نص.
        يُجلب الكتاب عند فتحه أول مرة ثم يبقى على جهازك.</div>
        <div class="sl">المكتبة الشاملة — <a href="https://shamela.ws" target="_blank" rel="noopener">shamela.ws</a>،
          أرشيف shamela-database-1448 ·
          <a href="https://huggingface.co/datasets/sanad-library/sanad-library" target="_blank" rel="noopener">huggingface.co/datasets/sanad-library/sanad-library</a></div>
      </li>
    </ul>

    <div class="section-h"><h2>بصمة الملفات</h2></div>
    <div class="note" style="font-size:.72rem;direction:ltr;text-align:left;word-break:break-all">
      ${lib.books.map(b => `${b.id}: ${(src.sha256[b.id] || '').slice(0, 16)}…`).join('<br>')}
    </div>

    <div class="note" id="libHash" style="font-size:.72rem;direction:ltr;text-align:left;word-break:break-all;margin-top:6px">…</div>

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
  libManifest().then(async mm => {
    try {
      const cache = await caches.open(LIB_CACHE);
      const key = LIB_BASE + 'manifest.json.gz';
      let buf = null;
      const hit = await cache.match(key);
      if (hit) buf = await hit.arrayBuffer();
      else { const r = await fetch(key); if (r.ok) buf = await r.arrayBuffer(); }
      if (!buf) return;
      const h = await libSha(buf);
      const el = $('#libHash');
      if (el) el.textContent = 'الشاملة · sanad-library · manifest.json.gz sha256 ' + h + ' · ' + fmt(mm.count) + ' books · ' + fmt(mm.total_pages) + ' pages';
    } catch (e) {}
  }).catch(() => {});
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
    <div class="searchbar">
      <div class="sinput">${I.search}
        <input id="q" type="search" inputmode="search" enterkeyhint="search" autocomplete="off"
          placeholder="ابحث في ${arCount(total, 'hadith')}…" value="${esc(q)}" aria-label="بحث">
        <button class="clr" id="clr" aria-label="مسح" ${q ? '' : 'hidden'}>${I.close}</button>
        <button class="clr mic" id="mic" aria-label="بحث بالصوت" hidden>${I.mic}</button>
      </div>
      <div class="bkselwrap"><div class="bksel" id="bksel"></div></div>
    </div>
    <div id="results"></div>
  </div>`);
  const input = $('#q'), box = $('#results');
  const clr = $('#clr');
  const mic = $('#mic');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (mic && !SR) {
    mic.hidden = false;
    mic.classList.add('off');
    mic.setAttribute('aria-disabled', 'true');
    mic.title = 'البحث الصوتي غير مدعوم في هذا المتصفح';
    mic.onclick = () => toast('هذا المتصفح لا يدعم البحث الصوتي — افتح سند في Chrome.');
  }
  if (SR && mic) {
    mic.hidden = false;
    mic.onclick = () => {
      let rec;
      try { rec = new SR(); } catch (e) { toast('البحث الصوتي غير متاح'); return; }
      rec.lang = 'ar-EG'; rec.interimResults = false; rec.maxAlternatives = 1;
      mic.classList.add('on');
      rec.onresult = ev => { const t = ev.results[0][0].transcript; input.value = t; clr.hidden = false; doSearch(t); };
      rec.onerror = ev => {
        mic.classList.remove('on');
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') toast('لم يُسمح باستخدام الميكروفون');
        else if (ev.error === 'no-speech') toast('لم أسمع شيئًا — جرّب مرة أخرى');
        else toast('تعذر البحث الصوتي');
      };
      rec.onend = () => mic.classList.remove('on');
      try { rec.start(); } catch (e) { toast('البحث الصوتي غير متاح الآن'); }
    };
  }
  const bksel = $('#bksel');
  const drawBooks = (sel) => {
    bksel.innerHTML = `<button class="chip" data-bk="">كل الكتب</button>` +
      S.lib.books.map(b => `<button class="chip" data-bk="${b.id}" ${sel === b.id ? 'aria-pressed="true"' : ''}>${esc(b.title)}</button>`).join('');
    bksel.querySelectorAll('[data-bk]').forEach(el => el.onclick = () => { S.searchBook = el.dataset.bk || null; drawBooks(S.searchBook); doSearch(input.value); });
  };
  drawBooks(S.searchBook || '');
  let t;
  const doSearch = async val => {
    const query = val.trim();
    clr.hidden = !query;
    if (query.length < 2) {
      box.innerHTML = `<a class="verifycard" href="#/check">
        <div class="vc-t">تحقق من حديث</div>
        <div class="vc-s">الصق نصًا أو صيغة وصلتك، ونعرض أقرب حديث في المكتبة بدرجته ومرجعه.</div>
      </a>
      <div class="empty"><div class="big">ابحث بكلمة من الحديث</div>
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
    let list = Array.from(hits.entries()).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    if (S.searchBook) list = list.filter(([gid]) => { const L = locate(gid); return L && L.book === S.searchBook; });
    list = list.slice(0, 40);
    if (!list.length) {
      box.innerHTML = `<div class="empty"><div class="big">لا نتائج</div><p>جرّب كلمة واحدة أقصر، أو صيغة أخرى.</p></div>`;
      return;
    }
    box.innerHTML = `<div class="rescount">${arCount(list.length, 'natija')}${list.length === 40 ? '، نعرض الأولى منها' : ''}</div>` +
      list.map(([gid, sc]) => {
        const L = locate(gid); if (!L) return '';
        const b = bookOf(L.book);
        return `<a class="result" href="#/h/${L.book}/${L.n}">
          <div class="top"><span class="bk">${esc(b ? b.title : L.book)}</span><span>·</span><span>حديث ${fmt(L.n)}</span></div>
          <div class="pv">${highlight(L.pv, toks)}</div></a>`;
      }).join('');
  };
  /* start loading the index the moment the field is touched, so the first keystroke does not pay for it */
  input.addEventListener('focus', () => { ensureIndex().catch(() => {}); });
  input.addEventListener('input', () => {
    clearTimeout(t);
    const v = input.value;
    try { history.replaceState(null, '', '#/s/' + encodeURIComponent(v)); } catch (e) {}
    t = setTimeout(() => doSearch(v), 140);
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
/* one automatic reload per update, and never more than twice in ten seconds, so a controllerchange loop cannot spin */
function mayReload() {
  try {
    const KEY = 'sanad.sw.reloads';
    const now = Date.now();
    let o = null;
    try { o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
    if (!o || now - o.t > 10000) { sessionStorage.setItem(KEY, JSON.stringify({ n: 1, t: now })); return true; }
    if (o.n >= 2) return false;
    sessionStorage.setItem(KEY, JSON.stringify({ n: o.n + 1, t: now }));
    return true;
  } catch (e) { return false; }
}

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  window.__hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { scope: './' }).then(reg => {
    window.__sw = reg;
    reg.addEventListener('updatefound', () => {});
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!window.__hadController) return; /* first install: nothing to reload */
    if (!mayReload()) { toast('تم تحديث سند — أعد فتح الصفحة لتحصل على النسخة الجديدة'); return; }
    location.reload();
  });
}
addEventListener('beforeinstallprompt', e => {
  e.preventDefault(); installEvt = e;
});
addEventListener('online', () => toast('عاد الاتصال'));
addEventListener('offline', () => toast('أنت بدون اتصال — الكتب المحملة تعمل'));

/* boot runs at the end of the file, after every module-level binding is ready */

/* ---------------- isnad chains & narrators ---------------- */
const PH = { 30000: 'موضع انقطاع', 30001: 'موضع تعليق', 30002: 'موضع إرسال', 1131: 'اسم مبهم' };
/* words that stand for a relation in a chain («أبيه» = his father), never a named man: shown dashed, no verdict */
const KIN = /^(أبيه|أبوه|أباهم|جده|جده\s|عمه|عمته|أمه|أخيه|أخوه|جدته|مولاه|مولاها)$/;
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
const RJ = { books: [['taqrib', 'تقريب التهذيب'], ['kashif', 'الكاشف'], ['tahdhib', 'تهذيب التهذيب'], ['mizan', 'ميزان الاعتدال'], ['jarh', 'الجرح والتعديل'], ['thiqat', 'الثقات']], cache: new Map() };
async function rijal(id) {
  const n = +id;
  const b = String(n % 31).padStart(2, '0');
  if (!RJ.cache.has(b)) RJ.cache.set(b, getJSON(`data/r/${b}.json`).catch(() => ({})));
  const obj = await RJ.cache.get(b);
  return obj[String(id)] || null;
}
async function narHadiths(id) { const e = await kgEntry(id); return (e && e.h) || []; }
async function narEdges(id) { const e = await kgEntry(id); return (e && e.e) || {}; }

/* Grades are quoted as their source wrote them, mostly in Latin script. Each grade word with a known
   Arabic equivalent gets that equivalent beside it; every word we do not recognise — a scholar's name,
   «Muquf», «Hadith» — stays exactly as the source wrote it, in its place. No verdict is created here. */
const GRADE_WORDS = {
  sahih: 'صحيح', daif: 'ضعيف', hasan: 'حسن', shadh: 'شاذ', munkar: 'منكر', mawdu: 'موضوع',
  batil: 'باطل', isnaad: 'إسناد', sanad: 'إسناد', matn: 'متن', mauquf: 'موقوف', maqtu: 'مقطوع',
  mursal: 'مرسل', mutawatir: 'متواتر', lighairihi: 'لغيره', bukhari: 'البخاري', muslim: 'مسلم',
  and: 'و' /* a connective, not a verdict: «Sahih - Bukhari And Muslim» -> «صحيح - البخاري ومسلم» */
};
const GRADE_PAIRS = { 'very daif': 'ضعيف جدًا', 'agreed upon': 'متفق عليه' };
function arGrade(src) {
  const text = String(src == null ? '' : src).trim();
  if (!text || text === '-') return '';
  const out = [];
  const words = text.split(/(\s+|,|\s-\s|-)/);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (/^\s+$/.test(w) || w === ',' || w === '-') { out.push(w); continue; }
    const two = (w + ' ' + (words[i + 2] || '')).toLowerCase().trim();
    if (GRADE_PAIRS[two]) { out.push(GRADE_PAIRS[two]); i += 2; continue; }
    const ar = GRADE_WORDS[w.toLowerCase()];
    if (ar === 'و') {
      out.push('و');
      if (/^\s+$/.test(words[i + 1] || '')) i++; /* «و» joins the next word: «ومسلم», not «و مسلم» */
      continue;
    }
    out.push(ar || w);
  }
  const res = out.join('').replace(/\s+/g, ' ').trim();
  return res === text ? '' : res;
}

function chainBlock(chain) {
  if (!chain || !chain.length) return '';
  const nodes = chain.slice(1);
  if (!nodes.length) return '';
  const rows = nodes.map(id => {
    const r = narRow(id);
    const ph = !!PH[id] || KIN.test((r && (r[1] || r[2])) || '');
    const companion = r && r[4] === 1;
    const label = ph ? (PH[id] || (r && r[1]) || 'قريب') : narName(id);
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
  put(`<div class="wrap"><p class="loadline">جارٍ تحميل صفحة الراوي…</p><div class="sk sk-card" style="height:150px"></div><div class="sk sk-card"></div></div>`);
  try { await narratorDir(); } catch (e) {}
  if (seq !== renderSeq) return;
  const r = narRow(id);
  if (!r) { put(`<div class="wrap"><div class="empty"><div class="big">راوٍ غير موجود</div><a class="btn ghost" href="#/net">شبكة الرواة</a></div></div>`); return; }
  const rec = await narrator(id);
  if (seq !== renderSeq) return;
  const nid = +id;
  const name = rec?.s || r[1] || r[2] || '#' + id;
  const full = rec?.f || '';
  const death = rec?.d ? 'توفي سنة ' + rec.d + ' هـ' : '';
  const dr = rec?.dr || '';
  const tab = r[4] ? 'الطبقة ' + r[4] : '';
  const chainsCount = r[5] || 0;
  const teachers = r[8] || 0, students = r[9] || 0;
  const quotes = (rec?.q || []).map(([c, t]) => `<blockquote class="quote"><p>${esc(t)}</p><cite>${esc(c)}</cite></blockquote>`).join('');
  const isPh = !!PH[nid] || KIN.test((r && (r[1] || r[2])) || '');
  const hadiths = await narHadiths(id);
  if (seq !== renderSeq) return;
  const rows = hadiths.slice(0, 30).map(([bi, hn]) => {
    const b = S.lib.books[bi];
    return `<a class="hrow" href="#/h/${b.id}/${hn}"><span class="b">${esc(b.title)}، حديث ${fmt(hn)}</span><span class="n">${I.back}</span></a>`;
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
    ${isPh ? `<div class="note">${PH[nid]
      ? 'هذا الموضع ليس راويًا: ' + esc(PH[nid]) + '. يظهر في الأسانيد كعلامة على الانقطاع أو الإرسال أو التعليق، ولا يُنسب إليه حكم.'
      : 'هذا الموضع في الإسناد يقول «' + esc((r && r[1]) || '') + '» أي قريبٌ للمذكور قبله، ولا يسمّي راويًا بعينه. والاسم الكامل المذكور هنا من المصدر، ولا يطابقه.'}</div>` : ''}
    ${isPh ? '' : rec?.v ? `<div class="verdict"><div class="v">${esc(rec.v)}</div><div class="vc">${rec.vc ? 'قاله: ' + esc(rec.vc) : 'من غير تعيين قائل في المصدر'}</div></div>` : '<div class="note">لا يوجد حكم منقول لهذا الراوي في المصدر.</div>'}
    <div class="nar-facts">
      <div><span>ذُكر في</span><b>${arCount(chainsCount, 'isnad')}</b></div>
      <div><span>روى عن</span><b>${arCount(teachers, 'shaykh')}</b></div>
      <div><span>روى عنه</span><b>${arCount(students, 'rawi')}</b></div>
    </div>
    <p class="small muted" style="margin:8px 2px 0">هذه الأعداد من الأسانيد في هذه المكتبة، لا من كتب التراجم.</p>
    ${quotes ? `<div class="section-h"><h2>ما قاله العلماء فيه</h2></div><div class="quotes">${quotes}</div>` : ''}
    <div class="section-h"><h2>في كتب الرجال</h2></div>
    <div id="rijalBox"><div class="sk sk-card" style="height:80px"></div></div>
    ${isPh ? '' : `<div class="section-h"><h2>في الشبكة</h2></div>
    <a class="btn ghost" href="#/net/${id}">شيوخه وتلاميذه</a>`}
    ${hadiths.length ? `<div class="section-h"><h2>أحاديثه</h2><span class="hint">${arCount(hadiths.length, 'hadith')}</span></div>
      <div class="hrows">${rows}</div>${hadiths.length > 30 ? '<p class="small muted center">أول ' + arCount(30, 'hadith') + '</p>' : ''}` : ''}
    <p class="credit">بيانات الرواة من «الجامع — Hadith Knowledge Graph» · رخصة CC BY 4.0</p>
  </div>`);

  (async () => {
    try {
      const rj = await rijal(id);
      if (seq !== renderSeq) return;
      const box = $('#rijalBox');
      if (!box) return;
      if (!rj || !Object.keys(rj).length) {
        box.innerHTML = '<div class="note">لا يوجد لهذا الراوي نص في كتب الرجال المضافة.</div>';
        return;
      }
      const shown = RJ.books.filter(([k]) => rj[k]);
      /* if the quoted verdict and the quoted entry disagree, say so instead of letting one speak for both */
      const vb = document.querySelector('.verdict .v');
      if (vb && rec && rec.v) {
        const v = String(rec.v).trim();
        const has = shown.some(([k]) => String((rj[k] || {}).text || '').includes(v));
        if (!has) {
          const vc = document.querySelector('.verdict');
          if (vc && !vc.querySelector('.vnote')) {
            const p2 = document.createElement('div');
            p2.className = 'vnote small muted';
            p2.textContent = 'عبارة الحكم أعلاه كما وردت في المصدر المذكور، ونص الترجمة في كتب الرجال أدناه قد يخالفها؛ كلاهما معروض كما ورد.';
            vc.appendChild(p2);
          }
        }
      }
      box.innerHTML = shown.map(([k, label]) => {
        const e = rj[k] || {};
        return `<article class="rjentry">
          <div class="rjh"><span class="rjb">${esc(label)}</span>${e.ref ? `<span class="rjr">${esc(e.ref)}</span>` : ''}</div>
          <p>${esc(e.text || '')}</p>
        </article>`;
      }).join('') +
        `<p class="credit">المعروض: ${shown.map(([, l]) => esc(l)).join('، ')} — النص منقول كما هو من هذه الطبعات، لا مُلخَّص، والتغطية ليست كاملة. الاعتمادات الكاملة في «عن سند».</p>`;
    } catch (err) {
      const box = $('#rijalBox');
      if (box) box.innerHTML = '<div class="note">تعذر تحميل نصوص كتب الرجال.</div>';
    }
  })();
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
      <p class="small muted">اختر راويًا لترى عمّن روى، ومن روى عنه.</p>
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
        <span class="sub">${r[3] ? 'ت ' + r[3] + ' هـ · ' : ''}${arCount(r[5], 'isnad')}${r[7] ? ' · موضع انقطاع' : ''}</span>
      </a>`).join('');
  };

  if (input) input.addEventListener('input', () => { clearTimeout(input._t); input._t = setTimeout(() => renderList(input.value.trim()), 200); });
  if (id) drawCenter(+id); else renderList('');
}

/* Arabic rendering of the grade terms exactly as the source records them.
   This translates the term only — it never re-grades, and the original string
   always stays visible beside it. Strings not listed here keep their source
   form alone, with no invented Arabic. */
const GRADE_AR = {
  'Sahih': 'صحيح',
  'Daif': 'ضعيف',
  'Hasan': 'حسن',
  'Hasan Sahih': 'حسن صحيح',
  'Sahih - Agreed Upon': 'صحيح متفق عليه',
  'Isnaad Hasan': 'إسناده حسن',
  'Isnaad Sahih': 'إسناده صحيح',
  'Sahih Lighairihi': 'صحيح لغيره',
  'Mauquf Sahih': 'موقوف صحيح',
  'Sahih Isnaad': 'إسناده صحيح',
  'Daif Isnaad': 'إسناده ضعيف',
  'Sanad Daif': 'إسناده ضعيف',
  'Very Daif': 'ضعيف جدًا',
  'Very Daif Isnaad': 'إسناده ضعيف جدًا',
  'Maqtu Sahih': 'مقطوع صحيح',
  'Mauquf Daif': 'موقوف ضعيف',
  'Mauquf Hasan': 'موقوف حسن',
  'Hasan Lighairihi': 'حسن لغيره',
  'Shadh': 'شاذ',
  'Munkar': 'منكر',
  'Daif Munkar': 'ضعيف منكر',
  'Sahih Hadith': 'حديث صحيح',
  'Hasan Isnaad': 'إسناده حسن',
  'Maqtu Daif': 'مقطوع ضعيف',
  'Daif Maqtu': 'ضعيف مقطوع',
  'Sahih Maqtu': 'صحيح مقطوع',
  'Hasan Maqtu': 'حسن مقطوع',
  'Maqtu': 'مقطوع',
  'Mawdu': 'موضوع',
  'Sahih Isnaad Maqtu': 'إسناده صحيح مقطوع',
  'Sahih Isnaad Mauquf': 'إسناده صحيح موقوف',
  'Sahih Mutawatir': 'صحيح متواتر',
  'Hasan Sahih Isnaad': 'إسناده حسن صحيح',
  'Daif Isnaad Maqtu': 'إسناده ضعيف مقطوع'
};
function gradeLabel(s) {
  const ar = GRADE_AR[s];
  return ar ? `${ar} (${s})` : s;
}

/* ---------------- filter & sort ---------------- */
const F = { book: null, narrators: new Set(), companions: new Set(), grades: new Set(), chapters: new Set(), isnad: null, sort: 'n' };
const Fac = { cache: new Map(), grades: null, chains: new Map(), nums: new Map() };

function Fkey(b) { return 'sanad.f.' + b; }
function Fload(b) {
  try {
    const raw = sessionStorage.getItem(Fkey(b));
    if (raw) {
      const o = JSON.parse(raw);
      F.narrators = new Set(o.n || []); F.companions = new Set(o.c || []);
      F.grades = new Set(o.g || []); F.chapters = new Set(o.s || []);
      F.isnad = o.i || null; F.sort = o.t || 'n';
      return;
    }
  } catch (e) {}
  F.narrators = new Set(); F.companions = new Set(); F.grades = new Set(); F.chapters = new Set(); F.isnad = null; F.sort = 'n';
}
function Fsave(b) {
  try {
    sessionStorage.setItem(Fkey(b), JSON.stringify({
      n: [...F.narrators], c: [...F.companions], g: [...F.grades], s: [...F.chapters], i: F.isnad, t: F.sort
    }));
  } catch (e) {}
}
function Fcount() { return F.narrators.size + F.companions.size + F.grades.size + F.chapters.size + (F.isnad ? 1 : 0); }

async function facets(b) {
  if (!Fac.cache.has(b)) Fac.cache.set(b, getJSON(`data/f/${b}.json`));
  const f = await Fac.cache.get(b);
  if (!Fac.grades) Fac.grades = await getJSON('data/f/grades.json');
  if (!Fac.chains.has(b)) Fac.chains.set(b, getJSON(`data/c/${b}.json`).catch(() => ({})));
  const ch = await Fac.chains.get(b);
  if (!Fac.nums.has(b)) Fac.nums.set(b, await numbersOf(b));
  return { f, ch, nums: Fac.nums.get(b), gr: Fac.grades };
}

function fMatch(f, ch, nums, o) {
  const out = [];
  const wantNar = o.narrators ? [...o.narrators] : [];
  for (let i = 0; i < f.h.length; i++) {
    if (o.grades && o.grades.size && !f.h[i].some(g => o.grades.has(g))) continue;
    if (o.chapters && o.chapters.size && !o.chapters.has(f.s[i])) continue;
    if (o.companions && o.companions.size && !o.companions.has(f.k[i])) continue;
    if (o.isnad === 'yes' && !f.c[i]) continue;
    if (o.isnad === 'no' && f.c[i]) continue;
    if (wantNar.length) {
      const c = ch[String(nums[i])] || [];
      let ok = true;
      for (const nid of wantNar) if (c.indexOf(nid) < 0) { ok = false; break; }
      if (!ok) continue;
    }
    out.push(i);
  }
  return out;
}
const fSort = (list, f, ch, nums, mode) => {
  const L = list.slice();
  if (mode === 'len') L.sort((a, b) => f.c[b] - f.c[a] || nums[a] - nums[b]);
  else if (mode === 'grade') L.sort((a, b) => {
    const ga = f.h[a].length ? Fac.grades[f.h[a][0]] : 'zzz';
    const gb = f.h[b].length ? Fac.grades[f.h[b][0]] : 'zzz';
    return ga.localeCompare(gb, 'ar') || nums[a] - nums[b];
  });
  else if (mode === 'common' && S.lastChain && S.lastChain.length) {
    const set = new Set(S.lastChain);
    const score = i => (ch[String(nums[i])] || []).filter(x => set.has(x)).length;
    L.sort((a, b) => score(b) - score(a) || nums[a] - nums[b]);
  } else L.sort((a, b) => nums[a] - nums[b]);
  return L;
};

function filterBar(b, resCount) {
  const n = Fcount();
  const chips = [];
  F.narrators.forEach(id => chips.push(`<button class="fchip" data-rm="narrators:${id}">${esc(narName(id))}<span class="x">×</span></button>`));
  F.companions.forEach(id => chips.push(`<button class="fchip" data-rm="companions:${id}">صحابي: ${esc(narName(id))}<span class="x">×</span></button>`));
  F.grades.forEach(g => chips.push(`<button class="fchip" data-rm="grades:${g}">${esc(gradeLabel(Fac.grades ? Fac.grades[g] : String(g)))}<span class="x">×</span></button>`));
  F.chapters.forEach(s => chips.push(`<button class="fchip" data-rm="chapters:${s}">${esc(b.sections[s]?.ar || 'باب ' + (s + 1))}<span class="x">×</span></button>`));
  if (F.isnad) chips.push(`<button class="fchip" data-rm="isnad">${F.isnad === 'yes' ? 'له سند' : 'بلا سند'}<span class="x">×</span></button>`);
  const sortLabel = { n: 'رقم الحديث', len: 'طول السند', common: 'مشترك مع آخر راوٍ', grade: 'الدرجة' }[F.sort];
  return `<div class="fbar">
    <button class="chip" id="fOpen">تصفية${n ? ' · ' + n : ''}</button>
    <button class="chip" id="sOpen">ترتيب: ${sortLabel}</button>
    ${n ? '<button class="chip ghost" id="fClear">مسح</button>' : ''}
    <span class="fcount">${arCount(resCount, 'hadith')}</span>
  </div>
  ${chips.length ? `<div class="frail">${chips.join('')}</div>` : ''}`;
}

async function openFilterSheet(b, onChange) {
  try { await narratorDir(); } catch (e) {}
  const { f, ch, nums } = await facets(b.id);
  const base = F;
  const count = patch => fMatch(f, ch, nums, Object.assign({}, base, patch)).length;

  const companionCounts = new Map();
  f.k.forEach(id => { if (id) companionCounts.set(id, (companionCounts.get(id) || 0) + 1); });
  const comps = [...companionCounts.entries()].sort((a, b) => b[1] - a[1]);

  const gradeCounts = new Map();
  f.h.forEach(list => list.forEach(g => gradeCounts.set(g, (gradeCounts.get(g) || 0) + 1)));
  const grades = [...gradeCounts.entries()].sort((a, b) => b[1] - a[1]);

  const chapCounts = new Map();
  f.s.forEach(s => { if (s >= 0) chapCounts.set(s, (chapCounts.get(s) || 0) + 1); });

  const narCounts = new Map();
  Object.values(ch).forEach(c => { for (const id of c.slice(1)) narCounts.set(id, (narCounts.get(id) || 0) + 1); });

  const row = (label, active, cnt, attr) =>
    `<button class="frow${active ? ' on' : ''}" ${attr}>
      <span class="fl">${label}</span>
      <span class="fc">${fmt(cnt)}</span>
      <span class="fx">${active ? '✓' : '+'}</span>
    </button>`;

  const build = (q) => {
    const withN = (k) => new Set([...(F[k] || [])]);
    const cntN = (id) => { const s = new Set(F.narrators); s.add(id); return count({ narrators: s }); };
    const cntC = (id) => { const s = new Set(F.companions); s.add(id); return count({ companions: s }); };
    const cntG = (g) => count({ grades: new Set([g]) });
    const cntS = (i) => { const s = new Set(F.chapters); s.add(i); return count({ chapters: s }); };

    let narList = [...narCounts.entries()].sort((a, b) => b[1] - a[1]);
    if (q) {
      const nq = normalize(q);
      narList = narList.filter(([id]) => normalize(narName(id)).includes(nq));
    }
    narList = narList.slice(0, q ? 25 : 10);

    return `
      <h3>تصفية «${esc(b.title)}»</h3>
      <p class="small muted" style="margin:0 0 10px">العدد بجانب كل خيار هو عدد الأحاديث التي ستبقى لو اخترته مع بقية التصفية الحالية.</p>

      <div class="fgroup"><div class="fgh">الراوي</div>
        <div class="sinput sm">${I.search}<input id="fq" placeholder="ابحث باسم راوٍ داخل الكتاب…" value="${esc(q || '')}"></div>
        ${narList.map(([id, c]) => row(esc(narName(id)), F.narrators.has(id), cntN(id), `data-fn="${id}"`)).join('')}
      </div>

      <div class="fgroup"><div class="fgh">الصحابي</div>
        ${comps.slice(0, 12).map(([id, c]) => row(esc(narName(id)), F.companions.has(id), cntC(id), `data-fc="${id}"`)).join('') || '<p class="small muted">لا توجد أسانيد لهذا الكتاب.</p>'}
      </div>

      <div class="fgroup"><div class="fgh">الدرجة كما في المصدر</div>
        ${grades.length ? grades.slice(0, 12).map(([g, c]) => row(esc(gradeLabel(Fac.grades[g])), F.grades.has(g), cntG(g), `data-fg="${g}"`)).join('')
          : '<p class="small muted">لا أحكام منقولة لهذا الكتاب في المصدر.</p>'}
      </div>

      <div class="fgroup"><div class="fgh">الباب</div>
        ${[...chapCounts.entries()].slice(0, 20).map(([i, c]) => row(esc(b.sections[i]?.ar || ('باب ' + (i + 1))), F.chapters.has(i), cntS(i), `data-fs="${i}"`)).join('')}
      </div>

      <div class="fgroup"><div class="fgh">الإسناد</div>
        ${row('له سند محقق', F.isnad === 'yes', count({ isnad: 'yes' }), 'data-fi="yes"')}
        ${row('بلا سند', F.isnad === 'no', count({ isnad: 'no' }), 'data-fi="no"')}
      </div>

      <div style="display:flex;gap:8px;margin-top:14px">
        <button class="btn" id="fApply">أظهر النتائج</button>
        <button class="btn ghost" id="fReset" style="max-width:120px">مسح</button>
      </div>`;
  };

  openSheet(build(''));
  const body = $('#sheet-body');
  const refresh = () => { body.innerHTML = build(body.querySelector('#fq')?.value || ''); bind(); };
  const bind = () => {
    const q = body.querySelector('#fq');
    if (q) {
      q.addEventListener('input', () => { clearTimeout(q._t); q._t = setTimeout(() => { body.innerHTML = build(q.value.trim()); bind(); const nq = body.querySelector('#fq'); if (nq) { nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); } }, 220); });
    }
    body.querySelectorAll('[data-fn]').forEach(el => el.onclick = () => { const id = +el.dataset.fn; F.narrators.has(id) ? F.narrators.delete(id) : F.narrators.add(id); refresh(); });
    body.querySelectorAll('[data-fc]').forEach(el => el.onclick = () => { const id = +el.dataset.fc; F.companions.has(id) ? F.companions.delete(id) : F.companions.add(id); refresh(); });
    body.querySelectorAll('[data-fg]').forEach(el => el.onclick = () => {
      const g = +el.dataset.fg;
      const wasOnly = F.grades.size === 1 && F.grades.has(g);
      F.grades.clear();
      if (!wasOnly) F.grades.add(g);
      refresh();
    });
    body.querySelectorAll('[data-fs]').forEach(el => el.onclick = () => { const i = +el.dataset.fs; F.chapters.has(i) ? F.chapters.delete(i) : F.chapters.add(i); refresh(); });
    body.querySelectorAll('[data-fi]').forEach(el => el.onclick = () => { const v = el.dataset.fi; F.isnad = F.isnad === v ? null : v; refresh(); });
    const ap = body.querySelector('#fApply'); if (ap) ap.onclick = () => { closeSheet(); onChange(); };
    const rs = body.querySelector('#fReset'); if (rs) rs.onclick = () => { F.narrators.clear(); F.companions.clear(); F.grades.clear(); F.chapters.clear(); F.isnad = null; refresh(); };
  };
  bind();
}

function openSortSheet(onChange) {
  const opts = [['n', 'رقم الحديث'], ['len', 'طول السند'], ['common', 'عدد الرواة المشتركين مع آخر راوٍ فتحته'], ['grade', 'الدرجة كما في المصدر (تجميع أبجدي، ليس ترتيبًا للفضل)']];
  openSheet(`<h3>الترتيب</h3>
    ${opts.map(([v, l]) => `<button class="setrow" style="width:100%;text-align:start" data-sort="${v}">
      <span class="lbl">${l}</span><span class="sub">${F.sort === v ? '✓' : ''}</span></button>`).join('')}`);
  $('#sheet-body').addEventListener('click', e => {
    const b = e.target.closest('[data-sort]');
    if (b) { F.sort = b.dataset.sort; closeSheet(); onChange(); }
  });
}

/* ---------------- speech: listen ---------------- */
/* The app carries its own Arabic voice (Piper ar_JO-kareem, on device). The phone's text-to-speech is
   only the fallback if that voice cannot load or fails. */
const SP = {
  player: null, mode: 'model', playing: false, paused: false,
  rate: 1, tartil: false, gap: 0, bar: null, btn: null,
  matnEl: null, spans: [], words: [], lastIdx: -2
};
const SP_RATES = [1, 1.2, 0.85, 1.4, 0.7];
const SP_GAPS = [0, 0.6, 1.2];

/* voice list for the fallback path: kept warm at load, because Android Chrome reports it late */
const VOX = { list: [] };
function readVoices() {
  if (!('speechSynthesis' in window)) return VOX.list;
  try {
    const vs = speechSynthesis.getVoices() || [];
    if (vs.length) VOX.list = vs;
  } catch (e) {}
  return VOX.list;
}
if ('speechSynthesis' in window) {
  readVoices();
  try { speechSynthesis.addEventListener('voiceschanged', readVoices); } catch (e) {}
  try { speechSynthesis.onvoiceschanged = readVoices; } catch (e) {}
}
function arVoice() {
  if (!('speechSynthesis' in window)) return null;
  const ar = readVoices().filter(v => /^ar/i.test(v.lang));
  if (!ar.length) return null;
  return ar.find(v => /ar-EG/i.test(v.lang)) || ar.find(v => /ar-SA/i.test(v.lang)) || ar[0];
}
function prodVoices() {
  try {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0; u.lang = 'ar-EG';
    speechSynthesis.speak(u);
    setTimeout(() => { try { speechSynthesis.cancel(); } catch (e) {} }, 30);
  } catch (e) {}
}
function voiceOrReason() {
  if (!('speechSynthesis' in window)) return Promise.resolve({ ok: false, why: 'unsupported' });
  const now = arVoice();
  if (now) return Promise.resolve({ ok: true, voice: now });
  if (readVoices().length) return Promise.resolve({ ok: false, why: 'novoice' });
  return new Promise(res => {
    let done = false, prodded = false, timer = null;
    const t0 = Date.now();
    const end = () => {
      if (done) return;
      done = true;
      if (timer) clearInterval(timer);
      try { speechSynthesis.removeEventListener('voiceschanged', check); } catch (e) {}
      const v = arVoice();
      if (v) return res({ ok: true, voice: v });
      res({ ok: false, why: readVoices().length ? 'novoice' : 'novoices' });
    };
    const check = () => {
      if (done) return;
      const v = arVoice();
      if (v) { done = true; if (timer) clearInterval(timer); try { speechSynthesis.removeEventListener('voiceschanged', check); } catch (e) {} return res({ ok: true, voice: v }); }
      const ms = Date.now() - t0;
      if (!prodded && ms > 500) { prodded = true; prodVoices(); }
      if (ms > 4000) end();
    };
    try { speechSynthesis.addEventListener('voiceschanged', check); } catch (e) {}
    timer = setInterval(check, 200);
    setTimeout(end, 4200);
  });
}

function spLabel(txt) {
  const el = $('#spNote');
  if (el) el.textContent = txt || '';
}
function stopSpeech() {
  if (SP.player) { try { SP.player.stop(); } catch (e) {} }
  try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch (e) {}
  SP.playing = false; SP.paused = false;
  if (SP.btn) SP.btn.innerHTML = I.play + ' استمع';
  if (SP.bar) SP.bar.style.width = '0%';
  if (SP.matnEl) SP.matnEl.classList.remove('reading');
  SP.spans.forEach(el => el.classList.remove('w-on'));
  SP.lastIdx = -2;
  spLabel('');
}
function listenBar() {
  const rateLabel = () => 'السرعة: ' + (SP.rate === 1 ? 'عادية' : SP.rate === 1.2 ? 'أسرع قليلًا' : SP.rate === 1.4 ? 'أسرع' : SP.rate === 0.85 ? 'أبطأ قليلًا' : 'أبطأ');
  const gapLabel = () => SP.gap === 0 ? 'وقفة بين الإسناد والمتن: لا' : SP.gap < 1 ? 'وقفة بين الإسناد والمتن: قصيرة' : 'وقفة بين الإسناد والمتن: طويلة';
  return `<div class="listen">
    <div class="lrow">
      <button class="lbtn" id="spPlay">${I.play} استمع</button>
      <button class="lbtn" id="spStop" aria-label="إيقاف">${I.stop} إيقاف</button>
      <button class="lbtn" id="spRate">${rateLabel()}</button>
    </div>
    <div class="lrow">
      <button class="lbtn" id="spTartil" aria-pressed="false">ترتيل (قراءة متمهّلة)</button>
      <button class="lbtn" id="spGap">${gapLabel()}</button>
    </div>
    <div class="dl" id="spDl" hidden>
      <div class="dl-h"><b id="spDlTitle">صوت بيان</b><span id="spDlSize"></span></div>
      <div class="dlbar"><i id="spDlBar"></i></div>
      <div class="dl-row"><span id="spDlNum"></span><button class="lbtn dl-stop" id="spDlStop">إيقاف التنزيل</button></div>
    </div>
    <div class="lbar"><i id="spBar"></i></div>
    <p class="l-note" id="spNote"></p>
    <p class="l-voice" id="spVoice"></p>
  </div>
  <p class="credit" style="margin-top:6px">قراءة بصوت آلي، وقد تخطئ في النطق. المصادر والتراخيص في «عن سند».</p>`;
}

/* --- word highlighting: wrap the matn in spans and follow the model's own word times --- */
function normWord(w) {
  return String(w || '').replace(/[\u064B-\u0652\u0670\u0640]/g, '').replace(/[^\u0621-\u064A]/g, '');
}
function wrapMatn(el, text) {
  if (!el || el.dataset.wrapped === '1') return;
  const words = String(text || '').split(/\s+/).filter(Boolean);
  el.innerHTML = words.map((w, i) => `<span class="w" data-w="${i}">${esc(w)}</span>`).join(' ');
  el.dataset.wrapped = '1';
  SP.spans = [...el.querySelectorAll('.w')];
  SP.matnEl = el;
  SP.map = null;
}
/* line up the model's words with the displayed ones: same text, only spacing differs */
function buildMap(words) {
  if (!SP.spans.length || !words || !words.length) return;
  /* the reader now hands back, for every spoken word, the word on screen it came from: exact, even when
     ﷺ becomes four words or a number becomes five */
  if (words[0] && words[0].src !== undefined) {
    SP.map = words.map(w => (w.span && w.src >= 0 && w.src < SP.spans.length ? w.src : -1));
    return;
  }
  if (!SP.map) { SP.map = []; SP.k = 0; }
  if (SP.map.length >= words.length) return;
  const shown = SP.spans.map(s => normWord(s.textContent));
  for (let i = SP.map.length; i < words.length; i++) {
    const n = normWord(words[i] && words[i].text);
    if (!n) { SP.map.push(-1); continue; }
    /* search forward from the last match but never consume past a word that is not in the matn
       (the isnad is read first, so its words must not walk the cursor to the end) */
    let j = SP.k;
    while (j < shown.length && shown[j] !== n) j++;
    if (j < shown.length) { SP.map.push(j); SP.k = j + 1; } else SP.map.push(-1);
  }
}
function highlightWord(idx) {
  if (idx === SP.lastIdx) return;
  if (SP.lastIdx >= 0 && SP.spans[SP.lastIdx]) SP.spans[SP.lastIdx].classList.remove('w-on');
  const target = idx >= 0 && SP.map ? SP.map[idx] : -1;
  if (target >= 0 && SP.spans[target]) {
    SP.spans[target].classList.add('w-on');
    if (SP.lastIdx < 0) SP.spans[target].scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  SP.lastIdx = idx;
}

/* --- the phone's own voice: last resort, and the whole path if the model will not load --- */
async function phoneSpeak(text) {
  const vr = await voiceOrReason();
  if (!vr.ok) {
    toast(vr.why === 'unsupported'
      ? 'هذا المتصفح لا يدعم قراءة النص صوتيًا — افتح سند في Chrome.'
      : vr.why === 'novoices'
        ? 'لم يبلّغ الهاتف عن أي صوت نطق — افتح إعدادات تحويل النص إلى كلام في هاتفك وتأكد من وجود محرّك صوت عربي، ثم أعد المحاولة.'
        : 'لا يوجد صوت عربي بين أصوات النطق في هذا الهاتف — ثبّته من إعدادات تحويل النص إلى كلام ثم أعد المحاولة.');
    return;
  }
  stopSpeech();
  SP.playing = true;
  SP.btn.innerHTML = I.pause + ' إيقاف مؤقت';
  let retried = false;
  const speak = () => {
    if (!SP.playing || !text) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ar-EG';
    try { const v = arVoice() || vr.voice; if (v) u.voice = v; } catch (e) {}
    let started = false, done = false, wd = null;
    const clearWd = () => { if (wd) { clearTimeout(wd); wd = null; } };
    const finish = ok => {
      if (done) return;
      done = true; clearWd();
      SP.playing = false; SP.btn.innerHTML = I.play + ' استمع';
      if (SP.bar) SP.bar.style.width = ok ? '100%' : '0%';
    };
    const retry = () => {
      if (retried || !SP.playing) return false;
      retried = true;
      try { speechSynthesis.cancel(); } catch (e) {}
      setTimeout(() => { if (SP.playing) speak(); }, 150);
      return true;
    };
    u.onstart = () => { started = true; clearWd(); };
    u.onboundary = e => { if (e.charIndex != null && SP.bar) SP.bar.style.width = Math.min(100, Math.round(e.charIndex / text.length * 100)) + '%'; };
    u.onend = () => { if (!started && retry()) return; finish(started); };
    u.onerror = () => { if (!started && retry()) return; finish(false); };
    wd = setTimeout(() => { if (started || done) return; if (retry()) return; finish(false); }, 1800);
    SP.utter = u;
    try { speechSynthesis.speak(u); } catch (e) { if (!retry()) finish(false); }
  };
  speak();
}

function fmtMB(bytes) { return (bytes / 1048576).toFixed(0) + ' ميجابايت'; }

function voiceDiagHtml() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem('sanad.voice.diag') || 'null'); } catch (e) {}
  if (!d) return '<div class="sl" style="margin-top:4px">لم يُشغَّل الصوت على هذا الجهاز بعد. شغّل «استمع» في أي حديث، وستظهر هنا حالة المحرّك وسرعته.</div>';
  const when = d.at ? new Date(d.at).toLocaleString('ar-EG') : '';
  const speed = d.rtf ? (d.rtf + '× مدة الصوت') : 'لم تُقرأ صفحة بعد';
  return '<div class="sl" style="margin-top:4px;line-height:1.9">' +
    'المحرّك: ' + esc(d.engine || '؟') +
    ' · WebGPU: ' + (d.webgpu ? 'يعمل' : 'غير مستخدم') +
    ' · زمن التوليد: ' + esc(speed) +
    (when ? ' · آخر قراءة: ' + esc(when) : '') + '</div>';
}

function fmtSize(bytes) { return Math.round(bytes / 1e6) + ' ميجابايت'; }

/* The download panel: what is being fetched, how big it is, how far it has got, and a stop button. */
function dlPanel(show, o) {
  /* the voice comes from the service now: there is nothing to download and no panel to show */
  const el = $('#spDl');
  if (el) el.hidden = true;
  return;
}
function dlPanelUnused(show, o) {
  const el = $('#spDl');
  if (!el) return;
  o = o || {};
  el.hidden = !show;
  if (!show) return;
  if (o.title != null && $('#spDlTitle')) $('#spDlTitle').textContent = o.title;
  if (o.size != null && $('#spDlSize')) $('#spDlSize').textContent = o.size;
  if (o.num != null && $('#spDlNum')) $('#spDlNum').textContent = o.num;
  if (o.pct != null && $('#spDlBar')) $('#spDlBar').style.width = Math.max(0, Math.min(100, o.pct)) + '%';
  const btn = $('#spDlStop');
  if (btn) {
    if (o.hideStop) btn.hidden = true;
    else { btn.hidden = false; if (o.stopLabel != null) btn.textContent = o.stopLabel; }
  }
}

/* Which voice is reading, in one small line. He picked بيان, so he should never wonder why a page sounds different. */
function voiceLine() {
  const el = $('#spVoice');
  if (!el) return;
  const av = SP.mod && SP.mod.activeVoice ? SP.mod.activeVoice() : null;
  if (!av) { el.textContent = ''; return; }
  if (av.id === 'remote') {
    const i = SP.engineInfo || {};
    const who = VOICE_NAMES[i.voice] || 'سند';
    el.textContent = i.fellBack
      ? 'الصوت: ' + who + ' — الخدمة تعطّلت لحظة، فقرأنا بصوت سند'
      : 'الصوت: ' + who;
    return;
  }
  el.textContent = 'الصوت: كريم — الخدمة مش متاحة دلوقتي، فالتطبيق بيقرأ من الجهاز';
}

/* how the service's voices are named on screen */
const VOICE_NAMES = {
  'ar-EG-ShakirNeural': 'شاكر',
  'ar-EG-SalmaNeural': 'سلمى',
  'M1': 'سند ١', 'M2': 'سند ٢', 'M3': 'سند ٣', 'M4': 'سند ٤', 'M5': 'سند ٥',
  'F1': 'سند ٦', 'F2': 'سند ٧', 'F3': 'سند ٨', 'F4': 'سند ٩', 'F5': 'سند ١٠'
};

async function modelSpeak(parts) {
  const mod = await import('./tts/player.js');
  SP.mod = mod;
  if (!SP.player) SP.player = new mod.Player();
  const total = parts.reduce((n, p) => n + p.text.length, 0);
  spLabel('');
  const texts = parts.map(p => ({ text: p.text, gapBefore: p.gapBefore || 0, span: !!p.span }));
  let dlTotal = 0, panelShown = false;
  await SP.player.speak(texts, { speed: SP.tartil ? 0.72 : SP.rate, sentenceGap: SP.tartil ? 0.4 : 0.18 }, {
    onProgress: p => {
      if (!p) return;
      if (p.stage === 'plan') {
        dlTotal = p.totalBytes || 0;
        panelShown = true;
        SP.dlState = 'downloading';
        dlPanel(true, {
          title: (p.voice === 'bayan' ? 'صوت بيان' : 'صوت كريم') + ': تنزيل مرة واحدة',
          size: dlTotal ? fmtSize(dlTotal) : '',
          num: '٠ من ' + (dlTotal ? fmtSize(dlTotal) : '؟'),
          pct: 0, stopLabel: 'إيقاف التنزيل'
        });
        spLabel('بننزّل صوت بيان مرة واحدة، وبعدها بيشتغل من غير نت.');
      } else if (p.stage === 'download') {
        const loaded = p.overallLoaded != null ? p.overallLoaded : (p.loaded || 0);
        const tot = p.overallTotal || dlTotal || p.totalBytes || 0;
        if (!panelShown) {
          panelShown = true;
          SP.dlState = 'downloading';
          dlPanel(true, { title: (p.voice === 'bayan' ? 'صوت بيان' : 'صوت كريم') + ': تنزيل مرة واحدة', size: tot ? fmtSize(tot) : '', stopLabel: 'إيقاف التنزيل' });
          spLabel('بننزّل صوت بيان مرة واحدة، وبعدها بيشتغل من غير نت.');
        }
        dlPanel(true, { num: fmtSize(loaded) + ' من ' + (tot ? fmtSize(tot) : '؟'), pct: tot ? (loaded / tot) * 100 : 0 });
      } else if (p.stage === 'session') {
        dlPanel(false);
        spLabel('نجهّز الصوت…');
      } else if (p.stage === 'fallback') {
        SP.dlState = 'idle';
        dlPanel(false);
        spLabel('بيان مش قادر يشتغل على الجهاز ده، فبنقرأ بصوت كريم.');
      } else if (p.stage === 'ready') {
        SP.dlState = 'idle';
        dlPanel(false);
        spLabel('');
      }
    },
    onPiece: piece => {
      if (piece && piece.engine) SP.engineInfo = { engine: piece.engine, voice: piece.voice, fellBack: piece.fellBack, timed: piece.timed };
      voiceLine();
    },
    onWord: (idx, t, words) => {
      if (words && words.length) { SP.words = words; buildMap(words); }
      highlightWord(idx);
      const end = words && words.length ? words[words.length - 1].end : 0;
      if (SP.bar && end > 0) SP.bar.style.width = Math.max(2, Math.min(100, Math.round((t - (words[0].start || 0)) / Math.max(0.1, end - (words[0].start || 0)) * 100))) + '%';
    },
    onState: (kind, err) => {
      if (kind === 'end') { SP.playing = false; if (SP.btn) SP.btn.innerHTML = I.play + ' استمع'; if (SP.bar) SP.bar.style.width = '100%'; spLabel(''); highlightWord(-1); }
      if (kind === 'error') {
        SP.playing = false;
        if (String((err && err.message) || '') === 'cancelled') {
          SP.dlState = 'stopped';
          dlPanel(true, { stopLabel: 'استكمال التنزيل' });
          spLabel('وقّفنا التنزيل. اللي نزل محفوظ على جهازك، والاستكمال بيكمّل من مكانه.');
          if (SP.btn) SP.btn.innerHTML = I.play + ' استمع';
          return;
        }
        spLabel('');
        toast('تعذر تشغيل صوت سند — جرّب صوت الهاتف');
      }
    }
  });
  SP.words = SP.player.words || [];
  SP.playing = true;
  SP.btn.innerHTML = I.pause + ' إيقاف مؤقت';
  spLabel('');
  voiceLine();
}

function wireListen(matn, isnad) {
  const play = $('#spPlay'), stop = $('#spStop'), rate = $('#spRate'), tartil = $('#spTartil'), gapBtn = $('#spGap');
  if (!play) return;
  SP.bar = $('#spBar'); SP.btn = play;
  const matnEl = document.querySelector('.matn');
  SP.matnText = matn || '';
  SP.isnadText = isnad || '';
  const rates = SP_RATES, gapVals = SP_GAPS;
  const label = () => 'السرعة: ' + (SP.rate === 1 ? 'عادية' : SP.rate === 1.2 ? 'أسرع قليلًا' : SP.rate === 1.4 ? 'أسرع' : SP.rate === 0.85 ? 'أبطأ قليلًا' : 'أبطأ');
  rate.onclick = () => {
    const i = rates.indexOf(SP.rate);
    SP.rate = rates[(i + 1) % rates.length];
    rate.textContent = label();
    if (SP.playing) restart();
  };
  tartil.onclick = () => {
    SP.tartil = !SP.tartil;
    tartil.setAttribute('aria-pressed', SP.tartil ? 'true' : 'false');
    if (SP.playing) restart();
  };
  gapBtn.onclick = () => {
    const i = gapVals.indexOf(SP.gap);
    SP.gap = gapVals[(i + 1) % gapVals.length];
    gapBtn.textContent = SP.gap === 0 ? 'وقفة بين الإسناد والمتن: لا' : SP.gap < 1 ? 'وقفة بين الإسناد والمتن: قصيرة' : 'وقفة بين الإسناد والمتن: طويلة';
    if (SP.playing) restart();
  };
  const parts = () => {
    const out = [];
    if (SP.isnadText) out.push({ text: SP.isnadText, gapBefore: 0 });
    if (SP.matnText) out.push({ text: SP.matnText, gapBefore: SP.gap, span: true });
    return out;
  };
  const restart = async () => {
    stopSpeech();
    await start();
  };
  const start = async () => {
    SP.everPlayed = true;
    SP.map = null; SP.k = 0;
    SP.dlState = 'idle';
    dlPanel(false);
    const ps = parts();
    if (!ps.length) { toast('لا يوجد نص في هذا الحديث'); return; }
    if (matnEl) wrapMatn(matnEl, SP.matnText);
    SP.playing = true;
    SP.btn.innerHTML = I.pause + ' إيقاف مؤقت';
    try {
      await modelSpeak(ps);
    } catch (e) {
      SP.playing = false;
      SP.btn.innerHTML = I.play + ' استمع';
      spLabel('');
      toast('صوت سند مش متاح دلوقتي — هنقرأ بصوت الهاتف');
      SP.mode = 'phone';
      phoneSpeak([SP.isnadText, SP.matnText].filter(Boolean).join('. '));
    }
  };
  const dlStop = $('#spDlStop');
  if (dlStop) dlStop.onclick = () => {
    if (SP.dlState === 'downloading') {
      SP.dlState = 'stopped';
      if (SP.mod && SP.mod.cancelDownload) SP.mod.cancelDownload();
      dlStop.textContent = 'استكمال التنزيل';
    } else {
      start();
    }
  };
  play.onclick = () => {
    if (!SP.playing) return start();
    if (SP.mode === 'phone') {
      if (SP.paused) { speechSynthesis.resume(); SP.paused = false; play.innerHTML = I.pause + ' إيقاف مؤقت'; }
      else { speechSynthesis.pause(); SP.paused = true; play.innerHTML = I.play + ' متابعة'; }
      return;
    }
    if (SP.paused) { SP.player.resume(); SP.paused = false; play.innerHTML = I.pause + ' إيقاف مؤقت'; }
    else { SP.player.pause(); SP.paused = true; play.innerHTML = I.play + ' متابعة'; }
  };
  stop.onclick = () => stopSpeech();
}

/* ---------------- verify ---------------- */
function containment(hay, toks) {
  const set = new Set(hay.split(' '));
  let hit = 0;
  for (const t of toks) if (set.has(t)) hit++;
  return hit / toks.length;
}
async function verifyText(text) {
  await ensureIndex();
  const toks = [...new Set(normalize(text).split(' ').filter(w => w.length >= 3))];
  if (toks.length < 3) return { short: true };
  const counts = toks.map(t => {
    let i = dictLower(t), n = 0;
    const { words } = S.search.blob;
    while (i < words.length && words[i].startsWith(t) && n < 50) { n += postingsOf(i).length; i++; }
    return { t, n };
  });
  counts.sort((a, b) => a.n - b.n);
  const use = counts.slice(0, 5).filter(x => x.n > 0);
  if (!use.length) return { none: true };
  const hits = new Map();
  for (const { t } of use) for (const g of tokenHits(t, 400000).keys()) hits.set(g, (hits.get(g) || 0) + 1);
  const cands = [...hits.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  const out = [];
  for (const [gid] of cands) {
    const L = locate(gid); if (!L) continue;
    const b = bookOf(L.book); if (!b) continue;
    try {
      const f = await findHadith(b, L.n); if (!f || !f.rec.t) continue;
      out.push({ b, n: L.n, rec: f.rec, score: containment(normalize(f.rec.t), toks) });
    } catch (e) {}
  }
  out.sort((a, b) => b.score - a.score);
  return { results: out.filter(r => r.score >= 0.5).slice(0, 3), best: out[0] || null };
}

async function viewCheck(seq, put) {
  put(`<div class="wrap">
    <div class="book-head"><h1>تحقق من حديث</h1>
      <div class="meta">الصق نصًا أو جزءًا من حديث، أو صيغة وصلتك، ونعرض أقرب ما في المكتبة.</div></div>
    <textarea id="chk" class="chkbox" rows="5" placeholder="الصق النص هنا…"></textarea>
    <button class="btn" id="chkGo" style="margin-top:10px">ابحث عن أقرب حديث</button>
    <div id="chkOut"></div>
  </div>`);
  const ta = $('#chk'), out = $('#chkOut');
  $('#chkGo').onclick = async () => {
    const text = ta.value.trim();
    if (text.length < 8) { out.innerHTML = '<div class="note">النص قصير جدًا — الصق جملة كاملة.</div>'; return; }
    out.innerHTML = `<div class="progress"><span id="pgt">نجهّز فهرس البحث…</span><div class="bar2"><i id="pgi" style="width:2%"></i></div></div>`;
    try {
      await ensureIndex(p => { const t = $('#pgt'), b2 = $('#pgi'); if (t) t.textContent = 'نجهّز فهرس البحث… ' + p + '٪'; if (b2) b2.style.width = Math.max(2, p) + '%'; });
    } catch (e) { out.innerHTML = '<div class="empty"><div class="big">تعذر تحميل الفهرس</div><p>يحتاج الإنترنت مرة واحدة.</p></div>'; return; }
    if (seq !== renderSeq) return;
    out.innerHTML = '<div class="progress">نقارن…</div>';
    const r = await verifyText(text);
    if (seq !== renderSeq) return;
    if (r.short) { out.innerHTML = '<div class="note">النص قصير جدًا — الصق جملة كاملة.</div>'; return; }
    if (!r.results.length) {
      out.innerHTML = `<div class="empty"><div class="big">لم نجده</div>
        <p>لا يوجد في المكتبة حديث يطابق هذا النص بدرجة كافية${r.best ? ' (أقرب تشابه ' + Math.round(r.best.score * 100) + '٪)' : ''}. لا نخمّن.</p></div>`;
      return;
    }
    out.innerHTML = `<div class="rescount">أقرب النتائج</div>` + r.results.map(x => {
      const g = (x.rec.g || []).map(z => z[0] + ': ' + z[1]).join(' · ');
      const link = SUNNAH[x.b.id] ? (x.b.id === 'malik' ? `https://sunnah.com/malik/${x.n}` : `https://sunnah.com/${SUNNAH[x.b.id]}:${x.n}`) : null;
      return `<a class="result" href="#/h/${x.b.id}/${x.n}">
        <div class="top"><span class="bk">${esc(x.b.title)}</span><span>·</span><span>حديث ${fmt(x.n)}</span><span>·</span><span>${Math.round(x.score * 100)}٪</span></div>
        <div class="pv">${esc((x.rec.t || '').slice(0, 120))}…</div>
        <div class="top" style="margin-top:6px"><span>${g ? esc(g) : 'لا حكم منقول في المصدر'}</span></div>
        ${link ? `<div class="top"><span>${esc(link)}</span></div>` : ''}
      </a>`;
    }).join('');
  };
}

(function boot() {
  applyTheme();
  if (!location.hash) history.replaceState(null, '', '#/');
  render();
  registerSW();
})();

/* ---------------- المكتبة: الشاملة كاملة، كتابًا كتابًا ----------------
   النص يُجلب من مستودع البيانات عند فتح الكتاب أول مرة، ويُخزَّن بعدها على الجهاز.
   لا يُبنى شيء على الهاتف: الصفحات تُعرض كما خزّنها المصدر، ونفس البايتات تُتحقق بالبصمة. */
const LIB_BASE = 'https://huggingface.co/datasets/sanad-library/sanad-library/resolve/main/';
const LIB_CACHE = 'sanad-lib-v1';
let LIB_MAN = null, LIB_Q = '';

async function libManifest() {
  if (LIB_MAN) return LIB_MAN;
  const cache = await caches.open(LIB_CACHE);
  const key = LIB_BASE + 'manifest.json.gz';
  let buf = null;
  const hit = await cache.match(key);
  if (hit) buf = await hit.arrayBuffer();
  else {
    const r = await fetch(key);
    if (!r.ok) throw new Error('manifest ' + r.status);
    buf = await r.arrayBuffer();
    cache.put(key, new Response(buf.slice(0))).catch(() => {});
  }
  const txt = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  LIB_MAN = JSON.parse(txt);
  return LIB_MAN;
}

async function libSha(buf) {
  const h = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('');
}

/* عرض صفحة مخزّنة: النص لا يُعدَّل، هذا فقط كيف يُرسم.
   العلامات الموجودة في النص كله: عنوان <span data-type="title">، فاصل صفحة <hr><s0>،
   إحالة حاشية (¬١)، رابط راوٍ inr://man-N، عنوان كتاب بين «»، وبيت شعر بفاصل « ... ». */
function libPage(raw) {
  /* المصدر يكتب وسومًا حقيقية داخل النص (عنوان، راوٍ، فاصل صفحة). نفصلها قبل الهروب،
     ثم نهرّب ما بقي، ثم نرسم الوسوم التي نعرفها. لا يُحذف من النص شيء غير الوسم. */
  let s = String(raw == null ? '' : raw);
  const H = '\u0001', E = '\u0002';
  s = s.replace(/<span data-type=["']title["'][^>]*>([\s\S]*?)<\/span>/g, (m, inner) => {
    const plain = inner.replace(/<[^>]*>/g, '').replace(/^\[|\]$/g, '').trim();
    const isHeading = plain.length <= 70 && !/[\u00ab\u00bb]/.test(plain)
      && !/قَالَ|عَنْ |\ufdfa|\r/.test(plain) && !/[.،؛:]$/.test(plain);
    return (isHeading ? H + 'h' : H + 'e') + plain + E;
  });
  s = s.replace(/<a href=["']inr:\/\/man-(\d+)["'][^>]*>([\s\S]*?)<\/a>/g,
                (m, n, t) => H + 'm' + n + E + t.replace(/<[^>]*>/g, '') + H + 'x' + E);
  s = s.replace(/<hr\s*\/?>\s*<s0>/g, H + 'p' + E);
  s = s.replace(/<hr\s*\/?>/g, H + 'p' + E).replace(/<s0>/g, '');
  s = s.replace(/<\/?(?:span|a|s\d+|hr)\b[^>]*>/g, '');
  s = esc(s);
  s = s.replace(/\u0001h([\s\S]*?)\u0002/g, (m, t) => '<span class="lb-h">' + t + '</span>');
  s = s.replace(/\u0001e([\s\S]*?)\u0002/g, (m, t) => '<span class="lb-em">' + t + '</span>');
  s = s.replace(/\u0001m(\d+)\u0002([\s\S]*?)\u0001x\u0002/g, (m, n, t) => '<a class="lb-man" data-man="' + n + '">' + t + '</a>');
  s = s.replace(/\u0001p\u0002/g, '<span class="lb-pb"></span>');
  s = s.replace(/(^|\r|\n)•\s?/g, '$1<span class="lb-li">•</span> ');
  s = s.replace(/\r\n?/g, '<br>').replace(/\n/g, '<br>');
  /* بيت الشعر: رقم البيت، ثم شطر، ثم فاصل، ثم شطر. الفاصل في المصدر « ... » أو «…» */
  s = s.replace(/(^|<br>)[ \t]*([\u0660-\u0669\d]{1,4})[ \t]*[.\-)][ \t]*([^<]{2,400}?)[ \t]*(?:\.\.\.|\u2026)[ \t]*([^<]{2,400}?)[ \t]*(?:\.\.\.|\u2026)?[ \t]*(?=<br>|$)/g,
                (m, br, num, a, b) => br + '<span class="lb-bayt"><span>' + a.trim() + '</span><span>' + b.trim() + '</span><span class="lb-vnum">' + num + '</span></span>');
  /* شطران بلا رقم: صدر وعجز، بشرط أن يكونا قصيرين وبلا علامات نثر */
  s = s.replace(/(^|<br>)[ \t]*([^<\r]{6,100}?)[ \t]*(?:\.\.\.|\u2026)[ \t]*([^<\r]{6,100}?)[ \t]*(?=<br>|$)/g,
                (m, br, a, b) => {
                  const A = a.trim(), B = b.trim();
                  if (/[.،؛:]/.test(A) || /[.،؛:]/.test(B)) return m;
                  if (A.length > 46 || B.length > 46) return m;
                  if ((A + ' ' + B).split(' ').length < 4) return m;
                  return br + '<span class="lb-bayt lb-nonum"><span>' + A + '</span><span>' + B + '</span></span>';
                });
  /* إحالة الحاشية: رقمها يُرسم، والقوس الفارغ يُسقط */
  s = s.replace(/\(¬([0-9\u0660-\u0669]{1,4})\)/g, (m, n) => '<sup class="lb-fn">' + n + '</sup>').replace(/\(¬\)/g, '');
  /* «» علامة نقل قول في المصدر، ليست عنوان كتاب */
  s = s.replace(/«([^«»]{1,120})»/g, '<span class="lb-q">«$1»</span>');
  /* البسملة المخزّنة حرفًا واحدًا (﷽) ترسم بخطٍّ متصل ضخم، فتُصغَّر لتساوي سطرها */
  s = s.replace(/\ufdfd/g, '<span class="lb-bas">\ufdfd</span>');
  /* الفاصل الباقي في النثر قطع كلام */
  s = s.replace(/[ \t]*(?:\*\*|\.\.\.|\u2026)[ \t]*/g, '\u2026');
  /* علامة الصفحة كما كتبها المصدر: \١ ب\ */
  s = s.replace(/(^|<br>)(\\[\u0660-\u0669\d]{1,3} [^\s<\\]{1,6}\\)/g, '$1<span class="lb-mark">$2</span>');
  return s;
}

/* بيتان في عمودين لا يستقيمان إن طال أحد الشطرين، فيُعاد البيت عمودًا واحدًا:
   الصدر، ثم العجز تحته، ورقم البيت بجانب الصدر. القياس على ما رُسم فعلًا لا على تقدير. */
function libStack(root) {
  const bayts = root.querySelectorAll('.lb-bayt:not(.lb-stack)');
  for (const b of bayts) {
    const a = b.children[0], c = b.children[1];
    if (!a || !c) continue;
    const lh = parseFloat(getComputedStyle(a).lineHeight) || 30;
    if (a.getBoundingClientRect().height > lh * 1.6 || c.getBoundingClientRect().height > lh * 1.6) {
      b.classList.add('lb-stack');
      const n = b.querySelector('.lb-vnum');
      if (n) { a.insertBefore(n, a.firstChild); n.insertAdjacentText('afterend', ' '); }
    }
  }
}

/* حواشي الصفحة: تُعرض أسفل صفحتها، برقمها كما كتبه المصدر */
function libFoot(raw) {
  if (!raw) return '';
  const lines = String(raw).split(/\r\n?|\n/).filter(x => x.trim());
  if (!lines.length) return '';
  return '<div class="lb-foot">' + lines.map(l => {
    let t = String(l).replace(/<\/?(?:span|a|s\d+|hr)\b[^>]*>/g, '');
    t = esc(t);
    t = t.replace(/\(¬([0-9\u0660-\u0669]{1,4})\)/g, (m, n) => '<b class="lb-fnum">' + n + '</b>');
    t = t.replace(/«([^«»]{1,120})»/g, '<span class="lb-q">«$1»</span>');
    return '<span class="lb-fline">' + t + '</span>';
  }).join('') + '</div>';
}

function libLast(v) {
  try {
    if (v) { localStorage.setItem('sanad.lib.last', JSON.stringify(v)); return v; }
    const x = localStorage.getItem('sanad.lib.last');
    return x ? JSON.parse(x) : null;
  } catch (e) { return null; }
}

function viewLibrary(seq, put) {
  put(`<div class="wrap">
    <div class="book-head"><h1>الشاملة</h1>
      <div class="meta" id="libCount">نجمع الكتب…</div></div>
    <div class="lib-search"><input id="libQ" type="search" placeholder="ابحث باسم الكتاب أو المؤلف" autocomplete="off"></div>
    <div id="libList" class="lib-list"></div>
    <p class="lib-note">النص كله من المكتبة الشاملة كما نشرته، لا نغيّر فيه حرفًا. يُجلب الكتاب عند فتحه أول مرة ثم يبقى على جهازك.</p>
  </div>`);
  const list = $('#libList'), cnt = $('#libCount'), q = $('#libQ');
  libManifest().then(m => {
    if (seq !== renderSeq) return;
    cnt.textContent = arCount(m.count, 'kitab') + (m.total_pages ? ' · ' + fmt(m.total_pages) + ' صفحة' : '');
    const marks = libMarks();
    if (marks.length) {
      const rows = marks.map(x => {
        const mb = m.books.find(y => y.id === x.id);
        return `<a class="lib-row lib-mark" href="#/lib/${x.id}"><span class="t">${esc(mb ? mb.title : (x.title || ''))}</span>
          <span class="a">صفحة ${fmt(x.page)}</span></a>`;
      }).join('');
      list.insertAdjacentHTML('beforebegin', `<div class="lib-mhead">العلامات</div><div class="lib-marks">${rows}</div>`);
    }
    const last = libLast();
    if (last) {
      const lb = m.books.find(x => x.id === last.id);
      if (lb) list.insertAdjacentHTML('beforebegin',
        `<a class="lib-row lib-last" href="#/lib/${lb.id}"><span class="t">متابعة القراءة: ${esc(lb.title || '')}</span>
         <span class="a">${esc((lb.authors || []).join('، '))}</span></a>`);
    }
    const draw = () => {
      const term = (LIB_Q || '').trim();
      const f = term ? m.books.filter(b => (b.title || '').includes(term) || (b.authors || []).join(' ').includes(term)) : m.books;
      list.innerHTML = f.slice(0, 80).map(b => `
        <a class="lib-row" href="#/lib/${b.id}">
          <span class="t">${esc(b.title || '')}</span>
          <span class="a">${esc((b.authors || []).join('، '))}${b.pages ? ' · ' + fmt(b.pages) + ' صفحة' : ' · بلا نص'}</span>
        </a>`).join('') + (f.length > 80 ? `<div class="lib-more">وضّح البحث لترى غيره (${fmt(f.length)} نتيجة)</div>` : '');
    };
    draw();
    q.addEventListener('input', () => { LIB_Q = q.value; draw(); });
  }).catch(e => {
    cnt.textContent = '';
    list.innerHTML = `<div class="empty"><div class="big">تعذر فتح المكتبة</div>
      <p>تحتاج اتصالًا أول مرة لجلب الفهرس (${esc(String(e.message || e))}).</p>
      <button class="btn ghost" onclick="location.reload()">حاول مرة أخرى</button></div>`;
  });
}

/* موضع القراءة والعلامات: لكل كتاب صفحته، ويحفظها الجهاز */
function libPos() { try { return JSON.parse(localStorage.getItem('sanad.lib.pos') || '{}'); } catch (e) { return {}; } }
function libSetPos(id, page) {
  try {
    const p = libPos(); p[id] = { page: page, t: Date.now() };
    const ks = Object.keys(p).sort((a, b) => p[b].t - p[a].t).slice(0, 60);
    const out = {}; for (const k of ks) out[k] = p[k];
    localStorage.setItem('sanad.lib.pos', JSON.stringify(out));
  } catch (e) {}
}
function libMarks() { try { return JSON.parse(localStorage.getItem('sanad.lib.marks') || '[]'); } catch (e) { return []; } }
function libMark(id, title, page) {
  const m = libMarks().filter(x => !(x.id === id && x.page === page));
  m.unshift({ id: id, title: title, page: page, t: Date.now() });
  try { localStorage.setItem('sanad.lib.marks', JSON.stringify(m.slice(0, 60))); } catch (e) {}
}
function libUnmark(id, page) {
  try { localStorage.setItem('sanad.lib.marks', JSON.stringify(libMarks().filter(x => !(x.id === id && x.page === page)))); } catch (e) {}
}

/* فهرس الكتاب من عناوينه المخزّنة في المصدر */
function libTocOf(pages) {
  const out = [];
  for (const p of pages) {
    const t = p[1] || '';
    const re = /<span data-type=["']title["'][^>]*>([\s\S]*?)<\/span>/g;
    let m;
    while ((m = re.exec(t))) {
      const plain = m[1].replace(/<[^>]*>/g, '').replace(/^\[|\]$/g, '').trim();
      if (plain) out.push({ page: p[0], text: plain });
    }
  }
  return out;
}

async function viewLibBook(seq, put, id) {
  put(`<div class="wrap lib-read">
    <div class="lib-tools">
      <button class="btn ghost" id="libTocBtn">الفهرس</button>
      <button class="btn ghost" id="libGoBtn">صفحة</button>
      <button class="btn ghost" id="libMarkBtn">علامة</button>
    </div>
    <div class="lib-stat" id="libStat">نفتح الكتاب…</div>
    <div id="libPrev"></div>
    <div id="libPages"></div>
    <div id="libMore"></div>
  </div>`);
  const pagesEl = $('#libPages'), moreEl = $('#libMore'), prevEl = $('#libPrev');
  const titleEl = $('#libTitle'), subEl = $('#libSub');
  const m = await libManifest();
  const b = m.books.find(x => x.id === id);
  if (!b) { put('<div class="wrap"><div class="empty"><div class="big">الكتاب غير موجود</div></div></div>'); return; }
  titleEl.textContent = b.title || '';
  subEl.textContent = (b.authors || []).join('، ') + (b.pages ? ' · ' + fmt(b.pages) + ' صفحة' : '');
  if (!b.pages) {
    pagesEl.innerHTML = `<div class="note">هذا الكتاب مُدرج في الفهرس لكن نصه غير موجود في أرشيف الشاملة نفسه. لم نضع نصًا من عندنا.</div>`;
    return;
  }
  const url = LIB_BASE + b.file;
  const cache = await caches.open(LIB_CACHE);
  const t0 = performance.now();
  const all = [];          /* كل صفحة كما وردت، بالترتيب */
  let idx = 0;             /* ما رُسم منها */
  let first = 0, text = '', started = false, i = 0, blank = 0, firstText = false, leadBlank = 0, blankTotal = 0;
  let loaded = false;

  let startIdx = 0;       /* أول صفحة في النافذة المعروضة */
  const renderNext = (n) => {
    let drawn = 0;
    while (idx < all.length && drawn < (n || 40)) {
      const p = all[idx];
      const txt = p[1] || '';
      const has = !!txt.trim();
      if (!has) {
        blank++;
        let j = idx + 1;
        while (j < all.length && !(all[j][1] || '').trim()) j++;
        if (!firstText) { leadBlank += j - idx; idx = j; continue; }
        const from = p[0], to = all[j - 1][0];
        pagesEl.insertAdjacentHTML('beforeend',
          `<div class="lb-pg lb-blank"><span class="lb-pn">${fmt(from)}</span>
           <p class="lb-p lb-empty">${from === to ? 'صفحة بلا نص في المصدر' : 'الصفحات ' + fmt(from) + '–' + fmt(to) + ' بلا نص في المصدر'}</p></div>`);
        idx = j; drawn++;
        continue;
      }
      if (!firstText) {
        firstText = true;
        if (leadBlank) pagesEl.insertAdjacentHTML('beforeend',
          `<div class="lib-lead">يبدأ النص من الصفحة ${fmt(p[0])}، والصفحات ${fmt(leadBlank)} قبله بلا نص في المصدر</div>`);
      }
      pagesEl.insertAdjacentHTML('beforeend',
        `<div class="lb-pg" data-page="${p[0]}"><span class="lb-pn">${fmt(p[0])}</span>
         <p class="lb-p">${libPage(txt)}</p>${libFoot(p[2])}</div>`);
      const pg = pagesEl.lastElementChild;
      if (pg) libStack(pg);
      idx++; drawn++;
    }
    const left = all.length - idx;
    moreEl.innerHTML = left > 0 && loaded
      ? `<button class="btn ghost lib-more" id="libMoreBtn">المزيد · بقي ${fmt(left)} صفحة</button>`
      : (loaded && idx ? `<div class="lib-end">انتهى الكتاب · ${fmt(all.length)} صفحة</div>` : '');
    const btn = $('#libMoreBtn');
    if (btn) btn.onclick = () => { renderNext(60); observe(); };
    prevEl.innerHTML = startIdx > 0
      ? `<button class="btn ghost lib-more" id="libPrevBtn">الصفحات السابقة</button>` : '';
    const pb = $('#libPrevBtn');
    if (pb) pb.onclick = () => renderWindow(Math.max(0, startIdx - 40), true);
    updateStat();
  };
  const renderWindow = (from, back) => {
    pagesEl.innerHTML = '';
    startIdx = Math.max(0, Math.min(from, all.length - 1));
    idx = startIdx;
    firstText = true; leadBlank = 0;
    renderNext(40);
    if (back) { const last = pagesEl.lastElementChild; if (last) last.scrollIntoView({ block: 'end' }); }
    else window.scrollTo(0, 0);
    observe();
  };
  const observe = () => {
    if (!('IntersectionObserver' in window)) return;
    if (io) io.disconnect();
    io = new IntersectionObserver((es) => {
      if (es.some(e => e.isIntersecting) && idx < all.length) renderNext(40);
    }, { rootMargin: '600px' });
    if (moreEl) io.observe(moreEl);
  };
  let io = null;

  const currentPage = () => {
    const pgs = pagesEl.querySelectorAll('.lb-pg');
    let cur = null, first = null;
    for (const el of pgs) {
      const n = +el.dataset.page;
      if (n && first === null) first = n;
      if (el.getBoundingClientRect().top <= 90) cur = n || cur; else break;
    }
    return cur || first;
  };
  const updateStat = () => {
    const st = $('#libStat');
    if (!st) return;
    st.textContent = idx >= all.length && loaded
      ? `${fmt(all.length)} صفحة${blankTotal ? ' · ' + fmt(blankTotal) + ' بلا نص في المصدر' : ''} · البصمة مطابقة`
      : (first ? `أول صفحة بعد ${fmt(Math.round(first - t0))} ms · ${fmt(idx)} من ${fmt(all.length)} صفحة` : 'نفتح الكتاب…');
  };
  const jumpTo = (page) => {
    let k = all.findIndex(p => p[0] >= page);
    if (k < 0) k = all.length - 1;
    if (!(k >= startIdx && k < idx)) renderWindow(Math.max(0, k - 2), false);
    const els = pagesEl.querySelectorAll('.lb-pg[data-page]');
    let target = null;
    for (const el of els) { if (+el.dataset.page >= all[k][0]) { target = el; break; } }
    if (!target) target = els[0] || null;
    if (target) { target.scrollIntoView({ block: 'start' }); window.scrollBy(0, -74); return true; }
    return false;
  };

  /* الفهرس والصفحة والعلامة */
  const openToc = () => {
    const toc = libTocOf(all);
    const rows = toc.length
      ? toc.map(t => `<button class="lib-tocrow" data-p="${t.page}"><span class="t">${esc(t.text)}</span><span class="p">${fmt(t.page)}</span></button>`).join('')
      : '<p class="small muted">لا عناوين مخزّنة في هذا الكتاب.</p>';
    openSheet(`<h3>فهرس الكتاب</h3><div class="lib-toc">${rows}</div>`);
    $$('.lib-tocrow').forEach(el => el.onclick = () => { closeSheet(); jumpTo(+el.dataset.p); });
  };
  const openGo = () => {
    const nums = all.map(p => p[0]);
    openSheet(`<h3>اذهب إلى صفحة</h3>
      <p class="small muted">صفحات الكتاب من ${fmt(nums[0])} إلى ${fmt(nums[nums.length - 1])}.</p>
      <input id="libGoInput" type="number" inputmode="numeric" class="chkbox" placeholder="رقم الصفحة">
      <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="libGoDo">اذهب</button>
      <button class="btn ghost" id="libGoCancel">إلغاء</button></div>`);
    $('#libGoCancel').onclick = closeSheet;
    $('#libGoDo').onclick = () => {
      const v = parseInt($('#libGoInput').value, 10);
      if (!v) return;
      closeSheet();
      let target = nums.find(n => n >= v);
      if (target === undefined) target = nums[nums.length - 1];
      jumpTo(target);
    };
  };
  $('#libTocBtn').onclick = () => { if (!loaded) { toastOnce(); } openToc(); };
  $('#libGoBtn').onclick = () => { if (!loaded) { toastOnce(); } openGo(); };
  const toastOnce = () => { if (!loaded) openSheet('<h3>لحظة</h3><p class="small muted">نُكمل تحميل الكتاب أولًا.</p>'); };
  $('#libMarkBtn').onclick = () => {
    const p = currentPage();
    if (!p) return;
    libMark(b.id, b.title || '', p);
    openSheet(`<h3>حُفظت العلامة</h3><p class="small muted">الصفحة ${fmt(p)} من ${esc(b.title || '')}. تجدها في «الشاملة» تحت العلامات.</p>`);
  };
  let saveT = 0;
  const onScroll = () => {
    const now = Date.now();
    if (now - saveT < 1200) return;
    saveT = now;
    const p = currentPage();
    if (p) libSetPos(b.id, p);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  /* التحميل: من الذاكرة إن كان محفوظًا، وإلا من الشبكة مع التحقق */
  const hit = await cache.match(url);
  if (hit) {
    text = await new Response(new Blob([await hit.arrayBuffer()]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  } else {
    let res;
    try { res = await fetch(url); } catch (e) {
      pagesEl.innerHTML = '<div class="note">لا اتصال، ولم يُفتح هذا الكتاب قبلًا على هذا الجهاز.</div>'; return;
    }
    if (!res.ok) { pagesEl.innerHTML = '<div class="note">تعذر جلب الكتاب (' + res.status + ').</div>'; return; }
    const [s1, s2] = res.body.tee();
    const parts = []; let total = 0;
    const collect = (async () => {
      const r = s2.getReader();
      while (true) { const { value, done } = await r.read(); if (done) break; parts.push(value); total += value.byteLength; }
    })();
    const reader = s1.pipeThrough(new DecompressionStream('gzip')).getReader();
    const dec = new TextDecoder();
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      text += dec.decode(value, { stream: true });
      parseInto();
      if (!first && all.length) { first = performance.now(); renderNext(40); }
    }
    text += dec.decode(); parseInto();
    await collect;
    const bytes = new Uint8Array(total); let off = 0;
    for (const p of parts) { bytes.set(p, off); off += p.byteLength; }
    if ((await libSha(bytes.buffer)) === b.file_sha256) await cache.put(url, new Response(bytes)).catch(() => {});
    else { pagesEl.innerHTML = '<div class="note">البصمة لا تطابق الفهرس، فلم نعرض النص ولم نخزّنه.</div>'; return; }
    loaded = true;
    renderNext(40);
    finish();
    return;
  }
  parseInto();
  loaded = true;
  if (!first) first = performance.now();
  renderNext(40);
  finish();

  function parseInto() {
    if (!started) { const k = text.indexOf('"pages":['); if (k < 0) { if (text.length > 8192) text = text.slice(-8192); return; } text = text.slice(k + 9); started = true; }
    while (true) {
      while (i < text.length && (text[i] === ',' || text[i] === ' ' || text[i] === '\n' || text[i] === '\r')) i++;
      if (i >= text.length || text[i] === ']') return;
      if (text[i] !== '[') return;
      let j = i + 1, inStr = false, escd = false;
      for (; j < text.length; j++) {
        const c = text[j];
        if (inStr) { if (escd) escd = false; else if (c === '\\') escd = true; else if (c === '"') inStr = false; }
        else if (c === '"') inStr = true; else if (c === ']') break;
      }
      if (j >= text.length) return;
      const raw = text.slice(i, j + 1); i = j + 1;
      let p; try { p = JSON.parse(raw); } catch (e) { return; }
      all.push(p);
      if (!(p[1] || '').trim()) blankTotal++;
      if (i > 200000) { text = text.slice(i); i = 0; }
    }
  }
  function finish() {
    libLast({ id: b.id, title: b.title });
    const pos = libPos()[b.id];
    if (pos && pos.page && pos.page !== all[0][0]) {
      const ok = jumpTo(pos.page);
      if (ok) pagesEl.insertAdjacentHTML('afterbegin',
        `<div class="lib-lead" id="libResume">تابع من الصفحة ${fmt(pos.page)} · <a href="#" id="libTop">من أول الكتاب</a></div>`);
      const t = $('#libTop');
      if (t) t.onclick = (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
    }
    observe();
    updateStat();
    const cp = currentPage();
    if (cp) libSetPos(b.id, cp);
  }
}
