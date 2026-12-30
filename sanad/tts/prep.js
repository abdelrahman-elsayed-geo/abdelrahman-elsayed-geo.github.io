// سند — what the reader sends to the voice, never what the page shows.
//
// The stored text stays byte-identical: this only builds the string handed to the synthesizer.
// Bayan's tokenizer has no digits at all and silently drops ﷺ, so without this the صلاة disappears
// from every hadith and every number is skipped. The same rules help the Piper fallback (it reads
// Arabic-Indic digits, but ASCII ones it spells digit by digit).
//
// prepText() also returns a map from each spoken word back to the word it came from on screen, so
// word highlighting still follows the text the reader sees when an expansion adds words.

const EXPAND = {
  '\uFDFA': 'صلى الله عليه وسلم', // ﷺ
  '\uFDFD': 'بسم الله الرحمن الرحيم', // ﷽
  '\uFDFB': 'جل جلاله', // ﷻ
  '\uFDFC': 'ريال', // ﷼
  '\uFDF9': 'صلى الله عليه وسلم' // ﷵ
};

const ONES = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة'];
const TEENS = ['عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
const TENS = ['', 'عشرة', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const HUNDREDS = ['', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];

function under100(n) {
  if (n === 0) return '';
  if (n < 10) return ONES[n];
  if (n < 20) return TEENS[n - 10];
  const t = Math.floor(n / 10), o = n % 10;
  return o ? ONES[o] + ' و' + TENS[t] : TENS[t];
}

function under1000(n) {
  if (n === 0) return '';
  const h = Math.floor(n / 100), r = n % 100;
  const parts = [];
  if (h) parts.push(HUNDREDS[h]);
  if (r) parts.push(under100(r));
  return parts.join(' و');
}

/** 0..999999 as Arabic words, e.g. 4645 -> «أربعة آلاف وستمائة وخمسة وأربعون». */
export function numberToArabic(n) {
  n = Math.max(0, Math.min(999999, Math.floor(n)));
  if (n === 0) return 'صفر';
  const th = Math.floor(n / 1000), rest = n % 1000;
  const parts = [];
  if (th === 1) parts.push('ألف');
  else if (th === 2) parts.push('ألفان');
  else if (th > 2 && th < 11) parts.push(under1000(th) + ' آلاف');
  else if (th) parts.push(under1000(th) + ' ألف');
  if (rest) parts.push(under1000(rest));
  return parts.join(' و');
}

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
function digitValue(c) {
  let i = AR_DIGITS.indexOf(c);
  if (i >= 0) return i;
  i = FA_DIGITS.indexOf(c);
  return i >= 0 ? i : -1;
}

/** Markers that mean nothing when read aloud: page numbers ⦗٧⦘, footnotes (¬١), editor brackets, (ح). */
function isMarker(w) {
  const s = w.replace(/[\u200b-\u200f\u061c]/g, '');
  if (!s) return true;
  if (/^\(?ح\)?$/.test(s)) return true; // (ح) التحويل
  // nothing left but punctuation and bracket characters (the ﷺ and ﷽ ligatures count as content: they are words)
  if (!/[\u0621-\u064A\uFDFA-\uFDFD0-9٠-٩A-Za-z]/.test(s)) return true;
  return false;
}

function expandWord(w) {
  let s = w;
  // page markers and footnote markers can sit inside a word
  s = s.replace(/⦗[^⦘]*⦘/g, ' ');
  s = s.replace(/\(¬[^)]*\)/g, ' ');
  s = s.replace(/\[[^\]]*\]/g, ' ');
  s = s.replace(/\(ح\)/g, ' ');
  s = s.replace(/[\uFDFA-\uFDFD\uFDF9]/g, (c) => ' ' + (EXPAND[c] || ' ') + ' ');
  s = s.replace(/[﴿﴾]/g, ' ');
  s = s.replace(/\u0640/g, ''); // tatweel
  s = s.replace(/[\u200b-\u200f\u061c]/g, '');
  return s;
}

function expandDigits(text) {
  // runs of Arabic-Indic, Persian or ASCII digits -> Arabic words
  return text.replace(/[0-9٠-٩۰-۹]+/g, (run) => {
    let n = 0;
    for (const c of run) {
      let d = digitValue(c);
      if (d < 0) d = c.charCodeAt(0) - 48;
      n = n * 10 + d;
      if (n > 999999) return run; // do not invent grammar for numbers this large
    }
    return ' ' + numberToArabic(n) + ' ';
  });
}

/**
 * Text for the synthesizer + a word map back to the displayed words.
 * @param {string} input  the text as stored (never modified)
 * @returns {{text: string, map: number[]}} map[k] = index of the displayed word that spoken word k came from
 */
export function prepText(input) {
  const src = String(input == null ? '' : input);
  const words = src.split(/\s+/);
  const out = [];
  const map = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (!w) continue;
    if (isMarker(w)) continue;
    const expanded = expandDigits(expandWord(w)).trim();
    if (!expanded) continue;
    for (const piece of expanded.split(/\s+/)) {
      if (!piece) continue;
      out.push(piece);
      map.push(i);
    }
  }
  return { text: out.join(' '), map };
}
