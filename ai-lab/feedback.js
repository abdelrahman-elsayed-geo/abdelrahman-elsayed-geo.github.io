/* «أبلغ عن خطأ» و«أضف اقتراحًا» لكل التجارب.
   في أي تجربة: <script src="/ai-lab/feedback.js?v=1" data-slug="…"></script>، وأي زر عليه data-feedback="ERROR" أو "IDEA" يفتح النافذة.
   اختياري: data-place على الزر، أو window.labPlace() ترجع وصف المكان الحالي. الرسائل في /admin/lab-feedback. */
(() => {
  'use strict';
  if (window.labFeedback) return;
  const SLUG = document.currentScript?.dataset.slug || '';
  const CSS = `#lab-fb{box-sizing:border-box;width:min(520px,calc(100vw - 24px));max-width:none;max-height:92dvh;overflow:auto;margin:auto;padding:22px 20px;border:0;border-radius:20px;background:#fff;color:#1b2036;font:400 17px/1.7 Readex,Tahoma,Arial,sans-serif;text-align:right}
#lab-fb::backdrop{background:#050816cc}
#lab-fb *{box-sizing:border-box}
#lab-fb h2{margin:0 0 12px;font:700 1.35rem/1.4 Readex,Tahoma,Arial,sans-serif;color:#1b2036;text-align:right}
#lab-fb p{margin:0 0 12px;color:#4a5170}#lab-fb label{display:block;margin:0 0 14px;color:#1b2036;font-weight:600}
#lab-fb input[type=text],#lab-fb textarea{display:block;width:100%;margin-top:4px;padding:10px 12px;border:1px solid #8a91ad;border-radius:12px;background:#fff;color:#1b2036;font:400 17px/1.6 Readex,Tahoma,Arial,sans-serif;user-select:text;-webkit-user-select:text}
#lab-fb textarea{min-height:130px;resize:vertical}
#lab-fb .kinds{display:flex;gap:8px;margin:0 0 14px;padding:0;border:0}
#lab-fb .kinds label{flex:1;margin:0;cursor:pointer}#lab-fb .kinds input{position:absolute;opacity:0;pointer-events:none}
#lab-fb .kinds span{display:grid;place-items:center;min-height:48px;padding:6px 8px;border:2px solid #c9cee0;border-radius:12px;text-align:center}
#lab-fb .kinds input:checked+span{border-color:#2a4fc4;background:#e9eeff;color:#1f3c9b}
#lab-fb .acts{display:flex;gap:10px}
#lab-fb button{min-height:50px;padding:8px 20px;border:1px solid #8a91ad;border-radius:12px;background:#fff;color:#1b2036;font:600 1.05rem/1.4 Readex,Tahoma,Arial,sans-serif;cursor:pointer}
#lab-fb button.send{flex:1;border-color:#2a4fc4;background:#2a4fc4;color:#fff}#lab-fb button:disabled{opacity:.6}
#lab-fb :focus-visible,#lab-fb .kinds input:focus-visible+span{outline:3px solid #f0a21a;outline-offset:2px}
#lab-fb .err{color:#b3172b;font-weight:600}#lab-fb .err:empty{display:none}
#lab-fb .hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}`;
  const TEXT = {
    ERROR: ['أبلغ عن خطأ', 'ما الخطأ الذي وجدته؟'],
    IDEA: ['أضف اقتراحًا', 'ما اقتراحك؟'],
  };
  const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) || '' : localStorage.setItem(k, v); } catch { return ''; } };
  let box, draft = '', who = store('lab.name');

  function open({ kind = 'IDEA', slug = SLUG, place } = {}) {
    if (!TEXT[kind]) kind = 'IDEA';
    if (place === undefined) { try { place = window.labPlace?.() || ''; } catch { place = ''; } }
    const hash = location.pathname.startsWith(`/ai-lab/${slug}/`) ? location.hash : '';
    if (!box) {
      box = document.createElement('dialog');
      box.id = 'lab-fb'; box.dir = 'rtl'; box.setAttribute('aria-labelledby', 'lab-fb-t');
      // مفاتيح اللعب والتنقل في التجربة لا تعمل أثناء الكتابة.
      for (const ev of ['keydown', 'keyup', 'keypress', 'submit', 'touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointermove', 'change', 'input']) box.addEventListener(ev, (e) => e.stopPropagation());
      document.body.append(box);
    }
    box.innerHTML = `<style>${CSS}</style><form novalidate>
      <h2 id="lab-fb-t">${TEXT[kind][0]}</h2>
      <fieldset class="kinds" aria-label="نوع الرسالة">${Object.entries(TEXT).map(([k, [t]]) => `<label><input type="radio" name="kind" value="${k}"${k === kind ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>
      <label>اسمك<input type="text" name="name" maxlength="80" autocomplete="name"></label>
      <label><span class="ask-t">${TEXT[kind][1]}</span><textarea name="message" maxlength="2000"></textarea></label>
      <label class="hp" aria-hidden="true">الموقع<input type="text" name="website" tabindex="-1" autocomplete="off"></label>
      <p class="where"></p><p class="err" role="alert"></p>
      <div class="acts"><button class="send">أرسل</button><button type="button" class="x">إغلاق</button></div></form>`;
    const f = box.querySelector('form'), el = f.elements, err = box.querySelector('.err'), send = box.querySelector('.send');
    el.name.value = who; el.message.value = draft;
    el.name.oninput = () => { who = el.name.value; };
    const where = box.querySelector('.where');
    if (place) where.textContent = `سنرفق مع رسالتك المكان: ${place}`; else where.remove();
    el.message.oninput = () => { draft = el.message.value; };
    el.kind.forEach((r) => { r.onchange = () => { box.querySelector('h2').textContent = TEXT[r.value][0]; box.querySelector('.ask-t').textContent = TEXT[r.value][1]; }; });
    box.querySelector('.x').onclick = () => box.close();
    f.onsubmit = async (e) => {
      e.preventDefault();
      const name = el.name.value.trim(), message = el.message.value.trim();
      err.textContent = '';
      if (name.length < 2) { err.textContent = 'اكتب اسمك.'; el.name.focus(); return; }
      if (message.length < 5) { err.textContent = 'اكتب رسالتك بكلمات أوضح.'; el.message.focus(); return; }
      send.disabled = true; send.textContent = 'نرسل…';
      let problem = 'لم تصل رسالتك. تأكّد من الاتصال بالإنترنت ثم حاول مرة أخرى.';
      try {
        const r = await fetch(`/api/ai-lab/${slug}/feedback`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: el.kind.value, name, message, place, hash, website: el.website.value }) });
        if (r.ok) problem = ''; else problem = (await r.json().catch(() => ({}))).error || 'لم تصل رسالتك. حاول بعد قليل.';
      } catch { /* الرسالة الافتراضية */ }
      if (problem) { err.textContent = problem; send.disabled = false; send.textContent = 'أرسل'; return; }
      draft = ''; store('lab.name', name);
      f.innerHTML = '<h2 id="lab-fb-t" role="status">وصلت رسالتك</h2><p>شكرًا لك، سنراجعها ونستفيد منها في تحسين التجربة.</p><div class="acts"><button type="button" class="send">تمام</button></div>';
      const ok = f.querySelector('button'); ok.onclick = () => box.close(); ok.focus();
    };
    if (!box.open) box.showModal();
    el[el.name.value ? 'message' : 'name'].focus();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('[data-feedback]');
    if (b) open({ kind: b.dataset.feedback, slug: b.dataset.slug || SLUG, place: b.dataset.place });
  });
  window.labFeedback = { open };
})();
