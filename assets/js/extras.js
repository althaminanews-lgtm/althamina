/* ===== Al-Thamina extras: hero slider + smart assistant ===== */
(function(){
/* ---------- SLIDER ---------- */
let SL={i:0,n:0,t:null,auto:true,dur:6000,items:[]};
try{SL.auto=localStorage.slAuto!=='0'}catch(e){}
const _render=render;
render=function(){_render();buildSlider();};
function buildSlider(){
  const list=filtered();const hero=$('#hero');clearInterval(SL.t);
  if(!list.length)return;
  const feat=list.find(n=>n.featured)||list[0];
  SL.items=[feat,...list.filter(n=>n!==feat).slice(0,4)];SL.n=SL.items.length;SL.i=0;
  hero.classList.toggle('solo',SL.n<2);
  hero.innerHTML=`<div class="slider rv" id="slider" tabindex="0" aria-roledescription="carousel">
    ${SL.items.map((n,i)=>{const t=thumb(n);return `<div class="slide${i?'':' on'}" data-id="${n.id}" aria-hidden="${i?'true':'false'}">
      <div class="bg" style="${t?`background-image:url('${esc(t)}')`:'background:linear-gradient(135deg,var(--red2),var(--red))'}"></div>${n.video?'<i class="play"></i>':''}
      <div class="in">${n.breaking?'<span class="tag">● عاجل</span> ':''}<span class="tag ghost" style="background:rgba(255,255,255,.15);color:#fff">${esc(n.category||'')}</span>
      <h2>${esc(n.title)}</h2><p>${esc(n.summary||'')}</p><div class="meta" style="color:#ddd">🕒 ${ago(n.createdAt)}</div><span class="readbtn">اقرأ الخبر ←</span></div></div>`}).join('')}
    ${SL.n>1?`<button class="sl-arr prev" aria-label="السابق">›</button><button class="sl-arr next" aria-label="التالي">‹</button>
    <div class="sl-bar"><div class="sl-dots">${SL.items.map((_,i)=>`<button class="dot${i?'':' on'}" data-go="${i}" aria-label="خبر ${i+1}"></button>`).join('')}</div>
    <button class="sl-mode" id="slMode"></button></div><div class="sl-prog"><i id="slProg"></i></div>`:''}
  </div>
  ${SL.n>1?`<div class="side">${SL.items.map((n,i)=>`<div class="mini rv${i?'':' on'}" data-go="${i}" style="transition-delay:${i*80}ms"><div class="th" style="background-image:url('${esc(thumb(n))}')"></div><div><span class="tag ghost">${esc(n.category||'')}</span><h4>${esc(n.title)}</h4><div class="meta">${ago(n.createdAt)}</div></div><i class="mp"></i></div>`).join('')}</div>`:''}`;
  if(SL.n<2){observe();return;}
  const s=$('#slider');
  s.querySelector('.prev').onclick=e=>{e.stopPropagation();go(SL.i-1,true)};
  s.querySelector('.next').onclick=e=>{e.stopPropagation();go(SL.i+1,true)};
  $('#slMode').onclick=e=>{e.stopPropagation();SL.auto=!SL.auto;try{localStorage.slAuto=SL.auto?'1':'0'}catch(_){};mode();};
  hero.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();go(+b.dataset.go,true)}));
  s.addEventListener('mouseenter',()=>s.classList.add('hold'));s.addEventListener('mouseleave',()=>s.classList.remove('hold'));
  s.addEventListener('keydown',e=>{if(e.key=='ArrowLeft')go(SL.i+1,true);if(e.key=='ArrowRight')go(SL.i-1,true);});
  let x0=null;s.addEventListener('touchstart',e=>x0=e.touches[0].clientX,{passive:true});
  s.addEventListener('touchend',e=>{if(x0==null)return;const d=e.changedTouches[0].clientX-x0;if(Math.abs(d)>45)go(SL.i+(d>0?1:-1),true);x0=null;});
  mode();observe();
}
function go(i,user){
  SL.i=(i+SL.n)%SL.n;
  document.querySelectorAll('.slide').forEach((el,k)=>{el.classList.toggle('on',k==SL.i);el.setAttribute('aria-hidden',k!=SL.i)});
  document.querySelectorAll('.dot').forEach((el,k)=>el.classList.toggle('on',k==SL.i));
  document.querySelectorAll('.side .mini').forEach((el,k)=>el.classList.toggle('on',k==SL.i));
  restart();
}
let el0=0;
function restart(){const p=$('#slProg');if(!p)return;el0=0;p.style.transition='none';p.style.width='0';}
function mode(){
  const b=$('#slMode');if(!b)return;b.innerHTML=SL.auto?'⏸ تلقائي':'▶ يدوي';b.title=SL.auto?'اضغط للتقليب اليدوي':'اضغط للتقليب التلقائي';
  $('#slider').classList.toggle('manual',!SL.auto);clearInterval(SL.t);restart();
  if(!SL.auto||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  SL.t=setInterval(()=>{const s=$('#slider');if(!s){clearInterval(SL.t);return}
    if(s.classList.contains('hold')||document.hidden||$('#modal').classList.contains('on'))return;
    el0+=100;const p=$('#slProg');if(p){p.style.transition='width .1s linear';p.style.width=(el0/SL.dur*100)+'%';}
    if(el0>=SL.dur)go(SL.i+1);
  },100);
}

/* ---------- SMART ASSISTANT ---------- */
const N=s=>String(s||'').toLowerCase().replace(/[ً-ْـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي');
const STOP=new Set(N('في من على الى عن ما ماذا هل اريد اعطني اخبرني عن اخر شو ايش كيف لماذا متى اين هو هي هذا هذه ذلك التي الذي مع او و ثم كل بعض عندكم لديكم خبر اخبار الاخبار').split(' '));
const box=document.createElement('div');box.id='ai';
box.innerHTML=`<button id="aiBtn" aria-label="المساعد الذكي"><span class="ai-ic">✦</span><span class="ai-lb">المساعد الذكي</span></button>
<section id="aiPanel" aria-label="المساعد الذكي" hidden>
 <header><div class="ai-av">✦</div><div><b>مساعد الثامنة</b><small><i></i> متصل الآن</small></div><button id="aiX" aria-label="إغلاق">✕</button></header>
 <div id="aiLog"></div>
 <div id="aiChips"></div>
 <form id="aiForm"><input id="aiIn" placeholder="اسألني عن أي خبر…" autocomplete="off"><button aria-label="إرسال">➤</button></form>
</section>`;
document.body.appendChild(box);
const log=$('#aiLog');
function say(html,me){const d=document.createElement('div');d.className='msg '+(me?'me':'bot');d.innerHTML=html;log.appendChild(d);log.scrollTop=log.scrollHeight;return d;}
function chips(){const c=['آخر الأخبار','الأخبار العاجلة',...(SITE.categories||[]).slice(0,4).map(x=>'أخبار '+x),'الفيديوهات','تواصل معنا'];
  $('#aiChips').innerHTML=c.map(x=>`<button>${esc(x)}</button>`).join('');}
function cards(L){return `<div class="ai-cards">${L.map(n=>`<a href="#" data-open="${n.id}"><span class="ai-th" style="background-image:url('${esc(thumb(n))}')"></span><span><b>${esc(n.title)}</b><small>${esc(n.category||'')} · ${ago(n.createdAt)}</small></span></a>`).join('')}</div>`;}
function sum(n){const t=(n.summary||'')+' '+(n.body||'');const s=t.split(/(?<=[.!؟?\n])\s+/).filter(x=>x.trim().length>15).slice(0,3).join(' ');return s||n.title;}
let last=[];
function answer(q){
  const nq=N(q),all=NEWS.slice();
  const has=(...w)=>w.some(x=>nq.includes(N(x)));
  if(/^(مرحبا|اهلا|هلا|السلام|هاي|صباح|مساء)/.test(nq))return `أهلاً بك في <b>${esc(SITE.name||'الثامنة')}</b> 👋<br>أنا مساعدك الذكي. أستطيع أن أبحث لك في الأخبار، وألخّصها، وأعرض العاجل وآخر المستجدات حسب القسم.`;
  if(has('شكرا','تسلم','مشكور'))return 'العفو! 🌹 أنا هنا متى ما احتجتني.';
  if(has('تواصل','واتساب','رقم','ايميل','بريد','فيسبوك','انستغرام','يوتيوب','تيك توك','حسابات')){
    const s=SITE.social||{},nm={whatsapp:'واتساب',facebook:'فيسبوك',instagram:'إنستغرام',youtube:'يوتيوب',tiktok:'تيك توك',telegram:'تيليغرام',x:'X'};
    return 'يمكنك التواصل معنا عبر:<div class="ai-links">'+Object.entries(s).filter(([k,v])=>v).map(([k,v])=>`<a target="_blank" rel="noopener" href="${esc(v)}">${nm[k]||k}</a>`).join('')+(SITE.contactEmail?`<a href="mailto:${esc(SITE.contactEmail)}">البريد</a>`:'')+'</div>';}
  if(has('من انتم','عن الوكاله','عن الموقع','ما هي الثامنه','تعريف'))return esc(SITE.about||'');
  if((has('لخص','ملخص','تلخيص','اختصر'))&&last.length){const n=last[0];return `<b>ملخص: ${esc(n.title)}</b><br>${esc(sum(n))}`+cards([n]);}
  if(!all.length)return 'لا توجد أخبار منشورة حالياً. تابعنا قريباً!';
  let L=null,title='';
  if(has('عاجل','عاجله','breaking')){L=all.filter(n=>n.breaking);title='الأخبار العاجلة';}
  else if(has('فيديو','فيديوهات','مقطع')){L=all.filter(n=>n.video);title='الفيديوهات';}
  else if(has('صور','مصور')){L=all.filter(n=>(n.images||[]).length);title='الأخبار المصورة';}
  const cat=(SITE.categories||[]).find(c=>nq.includes(N(c)));
  if(cat){L=(L||all).filter(n=>n.category==cat);title=(title?title+' – ':'أخبار ')+cat;}
  if(!L&&has('اخر','جديد','اليوم','الان','مستجدات','اهم')){L=all;title='آخر الأخبار';}
  if(L){last=L.slice(0,4);return L.length?`إليك <b>${esc(title)}</b> (${L.length}):`+cards(last):`لا توجد ${esc(title)} حالياً.`;}
  const toks=nq.split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>1&&!STOP.has(w));
  if(!toks.length)return 'لم أفهم سؤالك تماماً 🤔 جرّب أن تكتب كلمة من الخبر الذي تبحث عنه، أو اختر من الاقتراحات.';
  const sc=all.map(n=>{const T=N(n.title),B=N((n.summary||'')+' '+(n.body||'')+' '+(n.category||''));let s=0;
    toks.forEach(w=>{const r=w.replace(/^ال/,'');if(T.includes(r))s+=3;if(B.includes(r))s+=1;});return [s,n];}).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]);
  if(!sc.length)return `لم أجد أخباراً عن «${esc(q)}». جرّب كلمات أخرى أو تصفّح الأقسام.`;
  last=sc.slice(0,4).map(x=>x[1]);
  const top=last[0];
  return `وجدت ${sc.length} نتيجة. أقربها:<br><b>${esc(top.title)}</b><br><span class="ai-sum">${esc(sum(top))}</span>`+cards(last)+(last.length?'<small class="ai-hint">اكتب «لخّص» لتلخيص الخبر الأول.</small>':'');
}
function ask(q){q=q.trim();if(!q)return;say(esc(q),1);$('#aiIn').value='';
  const t=say('<span class="typing"><i></i><i></i><i></i></span>');
  setTimeout(()=>{t.innerHTML=answer(q);log.scrollTop=log.scrollHeight;},500+Math.random()*500);}
let opened=false;
$('#aiBtn').onclick=()=>{const p=$('#aiPanel');p.hidden=!p.hidden;box.classList.toggle('open',!p.hidden);
  if(!p.hidden){if(!opened){opened=true;chips();say(answer('مرحبا'));}setTimeout(()=>$('#aiIn').focus(),200);}};
$('#aiX').onclick=()=>$('#aiBtn').click();
$('#aiForm').onsubmit=e=>{e.preventDefault();ask($('#aiIn').value);};
$('#aiChips').onclick=e=>{const b=e.target.closest('button');if(b)ask(b.textContent);};
log.addEventListener('click',e=>{const a=e.target.closest('[data-open]');if(a){e.preventDefault();e.stopPropagation();const n=NEWS.find(x=>x.id==a.dataset.open);if(n)open(n);}});
box.addEventListener('click',e=>e.stopPropagation());
})();
