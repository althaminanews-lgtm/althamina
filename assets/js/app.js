const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let SITE={},NEWS=[],cat='الكل',q='',shown=12;

function ytId(u){const m=String(u).match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/);return m&&m[1];}
function videoEmbed(u){
  if(!u)return '';
  const y=ytId(u);if(y)return `<iframe src="https://www.youtube.com/embed/${y}?autoplay=1&rel=0" allow="autoplay;encrypted-media;fullscreen" allowfullscreen></iframe>`;
  const v=String(u).match(/vimeo\.com\/(\d+)/);if(v)return `<iframe src="https://player.vimeo.com/video/${v[1]}?autoplay=1" allow="autoplay;fullscreen" allowfullscreen></iframe>`;
  if(/facebook\.com|fb\.watch/.test(u))return `<iframe src="https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false" allow="autoplay;encrypted-media;fullscreen" allowfullscreen></iframe>`;
  const t=String(u).match(/tiktok\.com\/.*video\/(\d+)/);if(t)return `<iframe src="https://www.tiktok.com/embed/v2/${t[1]}" allowfullscreen></iframe>`;
  return `<video src="${esc(u)}" controls autoplay playsinline preload="metadata"></video>`;
}
function thumb(n){if(n.image)return n.image;if(n.images&&n.images[0])return n.images[0];const y=ytId(n.video);return y?`https://img.youtube.com/vi/${y}/hqdefault.jpg`:'';}
function ago(d){const s=(Date.now()-new Date(d))/1000;if(s<60)return 'الآن';if(s<3600)return `قبل ${Math.floor(s/60)} دقيقة`;if(s<86400)return `قبل ${Math.floor(s/3600)} ساعة`;if(s<604800)return `قبل ${Math.floor(s/86400)} يوم`;return new Date(d).toLocaleDateString('ar-IQ',{year:'numeric',month:'long',day:'numeric'});}

async function load(){
  const v='?v='+Date.now();
  try{SITE=await (await fetch('data/site.json'+v)).json();}catch(e){SITE={categories:[]};}
  try{NEWS=await (await fetch('data/news.json'+v)).json();}catch(e){NEWS=[];}
  NEWS.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt));
  applySite();render();
  const id=new URLSearchParams(location.search).get('n');if(id){const n=NEWS.find(x=>x.id==id);if(n)open(n);}
  setTimeout(()=>$('#splash').classList.add('out'),500);
}
function applySite(){
  if(SITE.primary)document.documentElement.style.setProperty('--red',SITE.primary);
  if(SITE.logo)document.querySelectorAll('.lock img').forEach(i=>i.src=SITE.logo);document.querySelectorAll('[data-k]').forEach(e=>{if(SITE[e.dataset.k])e.textContent=SITE[e.dataset.k]});
  document.title=`${SITE.name||'الثامنة'} | ${SITE.tagline||'وكالة أنباء'}`;
  $('#about').textContent=SITE.about||'';$('#cname').textContent=SITE.name||'';$('#yr').textContent=new Date().getFullYear();
  if(SITE.contactEmail)$('#mail').innerHTML=`✉ <a href="mailto:${esc(SITE.contactEmail)}">${esc(SITE.contactEmail)}</a>`;
  const cats=['الكل',...(SITE.categories||[])];
  $('#cats').innerHTML=cats.map(c=>`<button class="${c==cat?'on':''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
  $('#fcats').innerHTML=(SITE.categories||[]).map(c=>`<li><a href="#" data-c="${esc(c)}">${esc(c)}</a></li>`).join('');
  const names={facebook:'فيسبوك',instagram:'إنستغرام',x:'X',youtube:'يوتيوب',telegram:'تيليغرام',tiktok:'تيك توك'};
  $('#soc').innerHTML=Object.entries(SITE.social||{}).filter(([k,v])=>v).map(([k,v])=>`<a href="${esc(v)}" target="_blank" rel="noopener">${names[k]||k}</a>`).join('')||'<span class="meta">—</span>';
  const brk=NEWS.filter(n=>n.breaking).map(n=>n.title);const items=[...brk,...(SITE.ticker||[])];
  $('#track').innerHTML=items.map(t=>`<span>${esc(t)}</span>`).join('');
}
function filtered(){return NEWS.filter(n=>(cat=='الكل'||n.category==cat)&&(!q||(n.title+n.summary+n.body).includes(q)));}
function card(n,i){
  const t=thumb(n);
  return `<article class="card rv" style="transition-delay:${(i%6)*70}ms" data-id="${n.id}">
   ${n.breaking?'<span class="tag brk">● عاجل</span>':''}
   <div class="ph ${t?'':'txt'}">${t?`<div style="background-image:url('${esc(t)}')"></div>`:`<span>8</span>`}${n.video?'<i class="play"></i>':''}</div>
   <div class="bd"><span class="tag ghost">${esc(n.category||'عام')}</span><h4>${esc(n.title)}</h4><p>${esc(n.summary||'')}</p>
   <div class="meta"><span>🕒 ${ago(n.createdAt)}</span>${n.type=='video'?'<span>🎬 فيديو</span>':n.images&&n.images.length>1?`<span>🖼 ${n.images.length} صور</span>`:''}</div></div></article>`;
}
function render(){
  const list=filtered();
  const feat=list.find(n=>n.featured)||list[0];
  const hero=$('#hero');
  if(!feat){hero.innerHTML='';$('#grid').innerHTML='<div class="empty">لا توجد أخبار بعد</div>';$('#more').hidden=true;return;}
  const side=list.filter(n=>n!==feat).slice(0,4);hero.classList.toggle('solo',!side.length);
  hero.innerHTML=`<div class="feat rv" data-id="${feat.id}"><div class="bg" style="background-image:url('${esc(thumb(feat))}');${thumb(feat)?'':'background:linear-gradient(135deg,var(--red2),var(--red))'}"></div>${feat.video?'<i class="play"></i>':''}
   <div class="in">${feat.breaking?'<span class="tag">● عاجل</span> ':''}<span class="tag ghost" style="background:rgba(255,255,255,.15);color:#fff">${esc(feat.category||'')}</span><h2>${esc(feat.title)}</h2><p>${esc(feat.summary||'')}</p><div class="meta" style="color:#ddd">🕒 ${ago(feat.createdAt)}</div></div></div>
   <div class="side">${side.map((n,i)=>`<div class="mini rv" style="transition-delay:${i*90}ms" data-id="${n.id}"><div class="th" style="background-image:url('${esc(thumb(n))}')"></div><div><span class="tag ghost">${esc(n.category||'')}</span><h4>${esc(n.title)}</h4><div class="meta">${ago(n.createdAt)}</div></div></div>`).join('')}</div>`;
  const rest=list.filter(n=>n!==feat&&!side.includes(n));
  $('#secTitle').textContent=cat=='الكل'?'آخر الأخبار':cat;
  $('#count').textContent=`${list.length} خبر`;
  $('#grid').innerHTML=rest.slice(0,shown).map(card).join('')||'<div class="empty">لا توجد أخبار أخرى في هذا القسم</div>';
  $('#more').hidden=rest.length<=shown;
  observe();
}
function open(n){
  const imgs=n.images||[];const main=n.image||imgs[0];
  $('#art').innerHTML=`<button class="x" onclick="closeM()">✕</button>
   ${n.video?`<div class="vid">${videoEmbed(n.video)}</div>`:main?`<div class="media"><img src="${esc(main)}" alt=""></div>`:''}
   <div class="in">${n.breaking?'<span class="tag">● عاجل</span> ':''}<span class="tag ghost">${esc(n.category||'')}</span>
   <h1>${esc(n.title)}</h1><div class="meta">${n.author?`✍ ${esc(n.author)} · `:''}🕒 ${ago(n.createdAt)}</div>
   ${n.summary?`<p style="font-weight:700;margin-top:14px;font-size:1.12rem">${esc(n.summary)}</p>`:''}
   <div class="body">${esc(n.body||'')}</div>
   ${imgs.length>1||(n.video&&imgs.length)?`<div class="gal">${imgs.map(s=>`<img src="${esc(s)}" loading="lazy" onclick="window.open(this.src)">`).join('')}</div>`:''}
   <div class="share"><button onclick="copyLink('${n.id}')">🔗 نسخ الرابط</button>
   <a target="_blank" href="https://wa.me/?text=${encodeURIComponent(n.title+' '+link(n.id))}">واتساب</a>
   <a target="_blank" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link(n.id))}">فيسبوك</a>
   <a target="_blank" href="https://t.me/share/url?url=${encodeURIComponent(link(n.id))}&text=${encodeURIComponent(n.title)}">تيليغرام</a></div></div>`;
  $('#modal').classList.add('on');document.body.style.overflow='hidden';
  history.replaceState(null,'','?n='+n.id);
}
function link(id){return location.origin+location.pathname+'?n='+id;}
function copyLink(id){navigator.clipboard.writeText(link(id));event.target.textContent='✓ تم النسخ';}
function closeM(){$('#modal').classList.remove('on');document.body.style.overflow='';$('#art').innerHTML='';history.replaceState(null,'',location.pathname);}

const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}}),{threshold:.08});
function observe(){document.querySelectorAll('.rv:not(.in)').forEach(el=>io.observe(el));}

document.addEventListener('click',e=>{
  const c=e.target.closest('[data-c]');if(c){e.preventDefault();cat=c.dataset.c;shown=12;applySite();render();scrollTo({top:0,behavior:'smooth'});return;}
  const it=e.target.closest('[data-id]');if(it){const n=NEWS.find(x=>x.id==it.dataset.id);if(n)open(n);}
});
$('#modal').addEventListener('click',e=>{if(e.target.id=='modal')closeM();});
addEventListener('keydown',e=>{if(e.key=='Escape')closeM();});
$('#more').onclick=()=>{shown+=12;render();};
$('#sbtn').onclick=()=>{$('#search').classList.toggle('open');$('#q').focus();};
$('#q').oninput=e=>{q=e.target.value.trim();render();};
$('#theme').onclick=()=>{const t=document.documentElement.dataset.theme=='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.theme=t}catch(e){}};
try{if(localStorage.theme)document.documentElement.dataset.theme=localStorage.theme}catch(e){}
addEventListener('scroll',()=>{const h=document.documentElement;$('#prog').style.width=(h.scrollTop/(h.scrollHeight-h.clientHeight)*100)+'%';$('#totop').classList.toggle('on',h.scrollTop>600);},{passive:true});
$('#totop').onclick=()=>scrollTo({top:0,behavior:'smooth'});
load();
