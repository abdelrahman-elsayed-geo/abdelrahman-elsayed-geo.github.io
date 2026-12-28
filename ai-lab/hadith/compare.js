'use strict';
/* المقارنة التفصيلية لروايات حديث مالك (مسلم 736): قُسمت رواياته إلى ثمانية أجزاء بالقراءة. البيانات في data/cmp-736.json */
async function compareMalik(box){
const R=await get('cmp-736.json'),BN=c=>META.books.find(b=>b.c===c).n;
const EL=['','عدد الركعات: إحدى عشرة','الوقت: من بعد العشاء إلى الفجر','السلام من كل ركعتين','الوتر بركعة واحدة','السجدة قدر خمسين آية','ركعتا الفجر','الاضطجاع على الشق الأيمن','انتظار المؤذن'];
const KD={ref:'أحال على رواية قبلها ولم يسق المتن كاملًا',short:'قال النسائي في آخره: «مختصر»',part:'جزء من الحديث، وهذا تصنيفنا'};
const TP={16593:24194,16573:24170,16704:24325,16618:24225,16515:24105,16472:24056,16652:24263,16568:24163};
const has=(r,e)=>r.sp.some(s=>s[0]==e),rn=r=>BN(r.c)+' '+ad(r.n);
const stu=[['malik','مالك'],['shuayb','شعيب'],['mamar','معمر'],['uqayl','عقيل'],['yunus','يونس وعمرو بن الحارث وابن أبي ذئب والأوزاعي']];
const sOf=r=>r.s;
const who=r=>{const i=R.indexOf(r),a=[];
 if(i==2)a.push('مسلم نفسه: «وساق حرملة الحديث بمثله»');
 if(i==9)a.push('أبو داود نفسه: «بإسناده ومعناه»');
 if(i==11)a.push('الترمذي نفسه: «نحوه»');
 if(r.th.length)a.push('المزي جمعها مع مثيلاتها عن '+(r.th.length>1?'كل تلميذ للزهري':'التلميذ نفسه')+': '+r.th.map(n=>link(11385,TP[n],'تحفة الأشراف '+n)).join(' '));
 if(i==3)a.push('طبعة «فتح الباري» السلفية تعدّ ٩٩٤ و١١٢٣ و٦٣١٠ من أطرافه '+link(1673,1188,'ج2 ص109'));
 if(r.k=='part')a.push('<b>ضمّها إلى بقية الروايات من عملنا، ولم نجد من نص عليه</b>');
 return a};
const steps=(t,sub,a)=>`<div><h3>${t}</h3><p class="small soft">${sub}</p><ol>${a.map(x=>`<li${x=='الاضطجاع'?' class="mv"':''}>${x}</li>`).join('')}</ol></div>`;
const quo=(n,q,b,p,t,x='')=>`<div class="leaf"><b>${n}</b><q>${q}</q>${x?`<span class="small soft">${x}</span>`:''}${link(b,p,t)}</div>`;
const rsel=R.map((r,i)=>`<option value="${i}">${rn(r)}</option>`).join('');
box.innerHTML=`<div><h2>قارن الروايات</h2><p class="soft">الحديث واحد، لكن كل راوٍ نقله بلفظه. منهم من أتمّه، ومنهم من اختصره.</p></div>
<h3>أهم اختلاف: متى كان الاضطجاع؟</h3>
<div class="ord">${steps('رواية مالك','مسلم ٧٣٦. ورواها عن مالك أبو داود والترمذي والنسائي إلى الاضطجاع فقط.',['صلاة الليل','الوتر','الاضطجاع','ركعتا الفجر'])}${steps('رواية بقية أصحاب الزهري','مثل عمرو بن الحارث والأوزاعي. وشعيب ومعمر لم يذكرا الوتر، ووافقا في الترتيب.',['صلاة الليل','الوتر','ركعتا الفجر','الاضطجاع'])}</div>
<div><h3>ماذا قال العلماء في هذا الاختلاف؟</h3><p class="small soft">الأقوال كما وردت، ولا نرجّح بينها.</p></div>
<div class="says">${quo('محمد بن يحيى الذهلي وغيره','ما ذكروا من ذلك هو الصواب دون ما قاله مالك',1719,2667,'التمهيد، ج8 ص121','نقله عنهم ابن عبد البر. والمقصود رواية بقية أصحاب الزهري.')}
${quo('ابن عبد البر','لا يُدفع ما قاله مالك من ذلك لموضعه من الحفظ والإتقان',1719,2667,'التمهيد، ج8 ص121','واستدل بحديث ابن عباس، وفيه الاضطجاع بعد الوتر.')}
${quo('القاضي عياض','وأنه تارة كان يضطجع قبل وتارة بعد وتارة لا يضطجع',1711,1196,'شرح النووي على مسلم، ج6 ص19','نقله عنه النووي.')}
${quo('النووي','وإذا أمكن الجمع بين الأحاديث لم يجز رد بعضها',1711,1197,'شرح النووي على مسلم، ج6 ص20','فعنده: لعله اضطجع قبلهما وبعدهما.')}
${quo('ابن حجر','فقد خالفه أصحاب الزهري، عن عروة، فذكروا الاضطجاع بعد الفجر، وهو المحفوظ',1673,1711,'فتح الباري، ج3 ص44','يقصد رواية مالك عند مسلم.')}</div>
<h3>ضع روايتين جنبًا إلى جنب</h3>
<div class="sel"><label>الرواية الأولى<select id="c1">${rsel}</select></label><label>الرواية الثانية<select id="c2">${rsel}</select></label></div>
<div id="cout" style="display:grid;gap:14px" aria-live="polite"></div>
<div><h3>كل الروايات في نظرة واحدة</h3><p class="small soft">كل رقم جزء من الحديث. اضغط على الرقم لتعرفه، أو على رواية لتقارنها بالرواية الأولى.</p></div>
<div class="all"><div class="rw hd"><span class="small soft">الرواية</span>${EL.slice(1).map((e,i)=>`<button data-el="${i+1}" aria-label="${e}">${ad(i+1)}</button>`).join('')}</div>
${stu.map(([k,t])=>`<h4>عن الزهري من طريق ${t}</h4>${R.map((r,i)=>sOf(r)!=k?'':`<button class="rw" data-rw="${i}"><span>${rn(r)}${r.k?`<small>${{ref:'إحالة',short:'مختصر',part:'جزء'}[r.k]}</small>`:''}</span>${EL.slice(1).map((e,j)=>{const y=has(r,j+1),m=y&&j==6&&r.dj=='w';return `<i class="${y?(m?'w':'y'):r.k=='ref'?'h':''}" role="img" aria-label="${e}: ${y?(m?'مذكور بعد الوتر':'مذكور'):r.k=='ref'?'أحال على ما قبله':'لم يُذكر'}">${y?'✓':''}</i>`}).join('')}</button>`).join('')}`).join('')}</div>
<div class="lg"><span style="--g:#7fe0b4"><i></i>مذكور في اللفظ</span><span style="--g:#ffab91"><i></i>الاضطجاع بعد الوتر</span><span style="--g:transparent"><i style="border:1px solid #8b98c9"></i>لم يُذكر في هذا اللفظ</span><span style="--g:transparent"><i style="border:1px dashed #fff"></i>أحال على رواية قبلها</span></div>
<p class="small soft">عدم ذكر الجزء في رواية لا يعني نفيه، فالراوي قد يختصر، والمصنف قد يقطّع الحديث على الأبواب. ${link(1565,93,'نزهة النظر، ص97')} ${link(22870,214,'مقدمة ابن الصلاح، ص217')}</p>`;
function seg(r,o){let h='',p=0;const x=r.x,t=(a,b)=>{if(a>=b)return '';const c=Math.max(a,Math.min(b,r.m));return (c>a?`<span class="is">${ad(esc(x.slice(a,c)))}</span>`:'')+ad(esc(x.slice(c,b)))};
 r.sp.forEach(([e,a,b])=>{h+=t(p,a);const c=e==7&&o.dj&&o.dj!=r.dj?'mv':has(o,e)||o.k=='ref'?'':'only';h+=`<mark class="${c}">${ad(esc(x.slice(a,b)))}</mark>`;p=b});return h+t(p,x.length)}
function cmp(){const a=R[$('#c1').value],b=R[$('#c2').value];
 const v=(r,e)=>!has(r,e)?(r.k=='ref'?'<span class="no">أحال على ما قبله</span>':'<span class="no">لم يُذكر</span>'):e==7?(r.dj=='w'?'بعد الوتر':'بعد ركعتي الفجر'):e==6&&R.indexOf(r)==15?'استثناهما من العدد':'مذكور';
 $('#cout').innerHTML=`<div class="key"><span><i></i>في هذه الرواية فقط</span><span><i class="m"></i>موضعه مختلف</span><span><i class="b"></i>في الروايتين</span></div>
 <div class="two">${[[a,b],[b,a]].map(([r,o])=>`<article class="pap"><strong>${rn(r)}</strong>${r.k?`<span class="small">${KD[r.k]}</span>`:''}<p class="txt">${seg(r,o)}</p>${link(...r.u.split('/'),BN(r.c)+'، ج'+r.vp.split('/').join(' ص'))}<details><summary>من جمعها مع بقية الروايات؟</summary><ul class="small">${['ابن عبد البر ذكر رواية '+r.z.join(' و')+' ضمن هذا الحديث '+(k=>link(1719,k,'التمهيد، ج8 ص'+(k-2546)))(({malik:2667,shuayb:2668,mamar:2668,uqayl:2668})[sOf(r)]||2669),...who(r)].map(z=>`<li>${z}</li>`).join('')}</ul></details></article>`).join('')}</div>
 <table class="tb"><thead><tr><th scope="col">الجزء</th><th scope="col">${rn(a)}</th><th scope="col">${rn(b)}</th></tr></thead><tbody>${EL.slice(1).map((e,i)=>{const x=v(a,i+1),y=v(b,i+1);return `<tr class="${x!=y?'df':''}"><th scope="row">${e}</th><td>${x}</td><td>${y}</td></tr>`}).join('')}</tbody></table>`;
 $$('[data-rw]').forEach(q=>q.setAttribute('aria-current',String(q.dataset.rw==$('#c2').value)))}
$('#c1').value=0;$('#c2').value=1;$('#c1').onchange=$('#c2').onchange=cmp;cmp();
$$('[data-rw]').forEach(q=>q.onclick=()=>{$('#c2').value=q.dataset.rw;cmp();$('#cout').scrollIntoView({behavior:'smooth',block:'start'})});
$$('[data-el]',box).forEach(q=>q.onclick=()=>{const e=+q.dataset.el;openSheet(`<div class="top"><h2>${ad(e)}. ${EL[e]}</h2>${closeBtn}</div><p>ذكره ${ar(R.filter(r=>has(r,e)).length)} من ${ar(R.length)} موضعًا.</p>`+(e==7?'<p>موضعه مختلف: بعد الوتر في رواية مالك، وبعد ركعتي الفجر في رواية غيره.</p>':''))});
}
