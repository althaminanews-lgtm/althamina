// ===== Al-Thamina admin =====
const DEFAULT_HASH='0e95cc04a482602b95cbd7bfba5e97ca8d2eaac4398930276db047bfaace17a9';
const S={pw:'',owner:'',repo:'',branch:'main',token:''};
let NEWS=[],SITE={},newsSha=null,siteSha=null,editing=null,imgs=[],vidFile=null;
const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);v===null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch(e){}};
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};

function toast(m,bad){const t=$('#toast');t.textContent=m;t.className='on'+(bad?' bad':'');clearTimeout(t._t);t._t=setTimeout(()=>t.className='',3200);}
const show=id=>['vLogin','vConnect','vApp'].forEach(v=>$('#'+v).hidden=v!==id);
async function sha256(s){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
const b64enc=s=>{const by=new TextEncoder().encode(s);let bin='';for(let i=0;i<by.length;i+=8192)bin+=String.fromCharCode(...by.subarray(i,i+8192));return btoa(bin);};
const b64dec=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g,'')),c=>c.charCodeAt(0)));

// ---- crypto for "remember me"
async function keyFrom(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
async function seal(obj,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const c=await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyFrom(pw,salt),new TextEncoder().encode(JSON.stringify(obj)));return JSON.stringify({s:[...salt],i:[...iv],c:[...new Uint8Array(c)]});}
async function unseal(str,pw){const o=JSON.parse(str);const p=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(o.i)},await keyFrom(pw,new Uint8Array(o.s)),new Uint8Array(o.c));return JSON.parse(new TextDecoder().decode(p));}

// ---- GitHub
async function gh(path,opt={}){
  const r=await fetch(`https://api.github.com/repos/${S.owner}/${S.repo}${path}`,{...opt,headers:{Authorization:`Bearer ${S.token}`,Accept:'application/vnd.github+json',...(opt.headers||{})}});
  if(!r.ok){let m=r.status;try{m=(await r.json()).message}catch(e){}const er=new Error(m);er.status=r.status;throw er;}
  return r.status==204?null:r.json();
}
async function getFile(p){try{const j=await gh(`/contents/${p}?ref=${S.branch}&t=${Date.now()}`);return {sha:j.sha,text:b64dec(j.content)};}catch(e){if(e.status==404)return {sha:null,text:null};throw e;}}
async function putFile(p,b64,msg,sha){return gh(`/contents/${p}`,{method:'PUT',body:JSON.stringify({message:msg,content:b64,branch:S.branch,...(sha?{sha}:{})})});}
async function delFile(p,sha,msg){return gh(`/contents/${p}`,{method:'DELETE',body:JSON.stringify({message:msg,sha,branch:S.branch})});}
async function saveJSON(p,data,msg,shaRef){
  for(let a=0;a<3;a++){
    try{const r=await putFile(p,b64enc(JSON.stringify(data,null,2)),msg,shaRef());return r.content.sha;}
    catch(e){if(e.status==409||e.status==422){const f=await getFile(p);if(p.endsWith('news.json'))newsSha=f.sha;else siteSha=f.sha;continue;}throw e;}
  }
  throw new Error('تعارض في الحفظ، أعد المحاولة');
}

// ---- login
$('#fLogin').onsubmit=async e=>{
  e.preventDefault();
  const lock=+ls('lockUntil')||0;if(Date.now()<lock){$('#lErr').textContent=`محاولات كثيرة، انتظر ${Math.ceil((lock-Date.now())/60000)} دقيقة`;return;}
  const pw=$('#pw').value;let hash=DEFAULT_HASH;
  try{const j=await (await fetch('data/auth.json?v='+Date.now())).json();if(j.hash)hash=j.hash;}catch(e){}
  if(await sha256(pw)!==hash){const n=(+ls('fails')||0)+1;ls('fails',n);if(n>=5){ls('lockUntil',Date.now()+5*60000);ls('fails',0);}$('#lErr').textContent='كلمة السر غير صحيحة';$('#fLogin').animate([{transform:'translateX(-10px)'},{transform:'translateX(10px)'},{transform:'none'}],{duration:300});return;}
  ls('fails',0);S.pw=pw;ss('pwok','1');
  const saved=ls('ghVault');
  if(saved){try{Object.assign(S,await unseal(saved,pw));return start();}catch(e){}}
  const sess=ss('gh');if(sess){Object.assign(S,JSON.parse(sess));return start();}
  guessRepo();show('vConnect');
};
function guessRepo(){$('#cOwner').value='althaminanews-lgtm';$('#cRepo').value='althamina';const h=location.hostname.match(/^([\w-]+)\.github\.io$/);if(h){$('#cOwner').value=h[1];const seg=location.pathname.split('/').filter(Boolean)[0];$('#cRepo').value=seg&&!seg.endsWith('.html')?seg:`${h[1]}.github.io`;}}
$('#fConn').onsubmit=async e=>{
  e.preventDefault();$('#cErr').textContent='';
  S.owner=$('#cOwner').value.trim();S.repo=$('#cRepo').value.trim();S.token=$('#cTok').value.trim();
  try{const r=await gh('');S.branch=r.default_branch||'main';if(!r.permissions||!r.permissions.push)throw new Error('المفتاح لا يملك صلاحية الكتابة على هذا المستودع');}
  catch(er){$('#cErr').textContent='فشل الاتصال: '+er.message;return;}
  ss('gh',JSON.stringify({owner:S.owner,repo:S.repo,branch:S.branch,token:S.token}));
  if($('#cRem').checked)ls('ghVault',await seal({owner:S.owner,repo:S.repo,branch:S.branch,token:S.token},S.pw));
  start();
};
$('#logout').onclick=()=>{ss('gh',null);ss('pwok',null);if(confirm('هل تريد أيضاً حذف المفتاح المحفوظ من هذا الجهاز؟'))ls('ghVault',null);location.reload();};

// ---- app
async function start(){
  show('vApp');toast('جارِ تحميل البيانات…');
  try{
    const [n,s]=await Promise.all([getFile('data/news.json'),getFile('data/site.json')]);
    NEWS=n.text?JSON.parse(n.text):[];newsSha=n.sha;SITE=s.text?JSON.parse(s.text):{categories:[]};siteSha=s.sha;
  }catch(e){toast('خطأ في التحميل: '+e.message,1);if(e.status==401){ss('gh',null);ls('ghVault',null);show('vConnect');}return;}
  if(SITE.primary)document.documentElement.style.setProperty('--red',SITE.primary);
  fillCats();renderList();renderStats();fillSettings();toast('تم الاتصال ✓');
}
function fillCats(){const c=SITE.categories||[];$('#eCat').innerHTML=c.map(x=>`<option>${esc(x)}</option>`).join('');$('#lc').innerHTML='<option value="">كل الأقسام</option>'+c.map(x=>`<option>${esc(x)}</option>`).join('');}
function renderStats(){
  const c=t=>NEWS.filter(n=>n.type==t).length;
  $('#stats').innerHTML=[[NEWS.length,'إجمالي الأخبار'],[c('text'),'نصية'],[c('image'),'مصورة'],[c('video'),'فيديو'],[NEWS.filter(n=>n.breaking).length,'عاجلة']].map(([v,l],i)=>`<div class="st" style="animation-delay:${i*60}ms"><b>${v}</b><span>${l}</span></div>`).join('');
}
function renderList(){
  const q=$('#lq').value.trim(),c=$('#lc').value;
  const L=NEWS.slice().sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)).filter(n=>(!c||n.category==c)&&(!q||(n.title+n.body).includes(q)));
  $('#list').innerHTML=L.map((n,i)=>{const t=n.image||(n.images||[])[0]||(ytId(n.video)?`https://img.youtube.com/vi/${ytId(n.video)}/mqdefault.jpg`:'');
    return `<div class="ai" style="animation-delay:${Math.min(i,15)*40}ms"><div class="th" style="background-image:url('${esc(rawUrl(t))}')">${t?'':({text:'📝',image:'🖼',video:'🎬'}[n.type])}</div>
    <div class="tx"><h4>${esc(n.title)}</h4><div class="meta"><span class="tag ghost">${esc(n.category||'')}</span><span>${new Date(n.createdAt).toLocaleString('ar-IQ')}</span></div></div>
    <div class="ac"><button class="${n.breaking?'on':''}" onclick="toggle('${n.id}','breaking')">عاجل</button><button class="${n.featured?'on':''}" onclick="toggle('${n.id}','featured')">رئيسي</button>
    <button onclick="edit('${n.id}')">✏️ تعديل</button><button class="del" onclick="removeNews('${n.id}')">🗑 حذف</button></div></div>`;}).join('')||'<div class="empty">لا توجد أخبار — أضف أول خبر من "خبر جديد"</div>';
}
// show freshly-uploaded media straight from raw (Pages may lag)
function rawUrl(p){if(!p||/^https?:/.test(p))return p;return `https://raw.githubusercontent.com/${S.owner}/${S.repo}/${S.branch}/${p}`;}
$('#lq').oninput=renderList;$('#lc').onchange=renderList;

document.querySelectorAll('.nv[data-v]').forEach(b=>b.onclick=()=>{if(b.dataset.v=='edit')resetForm();go(b.dataset.v);});
function go(v){document.querySelectorAll('.nv').forEach(x=>x.classList.toggle('on',x.dataset.v==v));document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!=='v-'+v);if(v=='media')loadMedia();scrollTo(0,0);}

async function commitNews(msg){newsSha=await saveJSON('data/news.json',NEWS,msg,()=>newsSha);renderList();renderStats();}
async function toggle(id,k){const n=NEWS.find(x=>x.id==id);n[k]=!n[k];if(k=='featured'&&n[k])NEWS.forEach(x=>{if(x!==n)x.featured=false;});renderList();try{await commitNews(`${k}: ${n.title}`);toast('تم التحديث ✓');}catch(e){toast(e.message,1);}}
async function removeNews(id){
  const n=NEWS.find(x=>x.id==id);if(!confirm(`حذف الخبر نهائياً؟\n"${n.title}"\nسيتم حذف صوره وملفاته من GitHub أيضاً.`))return;
  NEWS=NEWS.filter(x=>x.id!=id);
  try{await commitNews('حذف: '+n.title);
    for(const p of [...(n.images||[]),n.image,n.video].filter(p=>p&&p.startsWith('media/'))){try{const f=await gh(`/contents/${p}?ref=${S.branch}`);await delFile(p,f.sha,'حذف ملف');}catch(e){}}
    toast('تم الحذف ✓');}catch(e){toast(e.message,1);}
}

// ---- editor
const F=$('#fEdit');
function setType(t){F.type.value=t;$('#bImg').hidden=t=='text'&&!imgs.length?false:false;$('#bVid').hidden=t!='video';}
F.querySelectorAll('[name=type]').forEach(r=>r.onchange=()=>setType(r.value));
function localISO(d){const z=new Date(d);z.setMinutes(z.getMinutes()-z.getTimezoneOffset());return z.toISOString().slice(0,16);}
function resetForm(){editing=null;F.reset();imgs=[];vidFile=null;$('#vprev').innerHTML='';$('#eTitle').textContent='خبر جديد';$('#save').textContent='💾 نشر الخبر';F.date.value=localISO(new Date());setType('text');drawThumbs();}
function edit(id){
  const n=NEWS.find(x=>x.id==id);resetForm();editing=n;
  ['title','summary','body','category','author','video'].forEach(k=>F[k].value=n[k]||'');
  F.breaking.checked=!!n.breaking;F.featured.checked=!!n.featured;F.date.value=localISO(n.createdAt);
  imgs=[...(n.images||(n.image?[n.image]:[]))].map(p=>({path:p,url:rawUrl(p)}));
  setType(n.type||'text');drawThumbs();previewVid();
  $('#eTitle').textContent='تعديل الخبر';$('#save').textContent='💾 حفظ التعديلات';go('edit');
}
$('#cancel').onclick=()=>go('list');
function drawThumbs(){$('#thumbs').innerHTML=imgs.map((m,i)=>`<div class="tb" style="background-image:url('${m.url}')"><button type="button" onclick="imgs.splice(${i},1);drawThumbs()">✕</button>${i?`<button type="button" class="mv" title="اجعلها الغلاف" onclick="imgs.unshift(imgs.splice(${i},1)[0]);drawThumbs()">★</button>`:''}</div>`).join('');}
async function compress(file,max=1920,q=.84){
  const img=await createImageBitmap(file);let w=img.width,h=img.height;if(Math.max(w,h)>max){const r=max/Math.max(w,h);w=Math.round(w*r);h=Math.round(h*r);}
  const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);
  const blob=await new Promise(r=>c.toBlob(r,'image/webp',q));return {blob,url:URL.createObjectURL(blob),w,h};
}
async function addFiles(files){for(const f of files){if(!f.type.startsWith('image/'))continue;try{const c=await compress(f);imgs.push({blob:c.blob,url:c.url,name:f.name});drawThumbs();}catch(e){toast('تعذر قراءة '+f.name,1);}}if(F.type.value=='text')setType('image'),F.type.value='image';}
$('#fImgs').onchange=e=>{addFiles(e.target.files);e.target.value='';};
const dr=$('#drop');['dragenter','dragover'].forEach(ev=>dr.addEventListener(ev,e=>{e.preventDefault();dr.classList.add('ov')}));['dragleave','drop'].forEach(ev=>dr.addEventListener(ev,e=>{e.preventDefault();dr.classList.remove('ov')}));dr.addEventListener('drop',e=>addFiles(e.dataTransfer.files));
function previewVid(){const u=vidFile?URL.createObjectURL(vidFile):F.video.value.trim();$('#vprev').innerHTML=u?videoEmbed(rawUrl(u)).replace('autoplay=1','autoplay=0').replace(' autoplay',''):'';}
F.video.oninput=()=>{vidFile=null;$('#fVid').value='';previewVid();};
$('#fVid').onchange=e=>{const f=e.target.files[0];if(!f)return;if(f.size>25*1024*1024){toast('الملف أكبر من 25MB — ارفعه على يوتيوب وضع الرابط',1);e.target.value='';return;}vidFile=f;F.video.value='';previewVid();};
const blob64=b=>new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result.split(',')[1]);fr.readAsDataURL(b);});
const slug=s=>(s||'file').replace(/\.[^.]+$/,'').replace(/[^\w؀-ۿ-]+/g,'-').slice(0,40);
function prog(p,t){const el=$('#prog2');el.hidden=p==null;if(p!=null){el.querySelector('i').style.width=p+'%';el.querySelector('span').textContent=t;}}

F.onsubmit=async e=>{
  e.preventDefault();const btn=$('#save');btn.disabled=true;
  try{
    const type=F.type.value;const id=editing?editing.id:String(Date.now());
    if(type=='video'&&!vidFile&&!F.video.value.trim())throw new Error('أضف رابط الفيديو أو ارفع ملفاً');
    const steps=imgs.filter(m=>m.blob).length+(vidFile?1:0)+1;let done=0;
    const paths=[];
    for(const m of imgs){
      if(m.blob){prog(done/steps*100,`رفع الصور ${done+1}/${steps-1}…`);const p=`media/images/${Date.now()}-${slug(m.name)}.webp`;await putFile(p,await blob64(m.blob),'صورة: '+F.title.value);m.path=p;delete m.blob;done++;}
      paths.push(m.path);
    }
    let video=F.video.value.trim();
    if(vidFile){prog(done/steps*100,'رفع الفيديو… قد يستغرق دقيقة');const ext=(vidFile.name.split('.').pop()||'mp4').toLowerCase();video=`media/videos/${Date.now()}-${slug(vidFile.name)}.${ext}`;await putFile(video,await blob64(vidFile),'فيديو: '+F.title.value);done++;vidFile=null;}
    prog(done/steps*100,'حفظ الخبر…');
    const item={id,type,title:F.title.value.trim(),summary:F.summary.value.trim(),body:F.body.value,category:F.category.value,author:F.author.value.trim(),
      image:paths[0]||'',images:paths,video:type=='video'?video:'',breaking:F.breaking.checked,featured:F.featured.checked,createdAt:new Date(F.date.value||Date.now()).toISOString()};
    if(item.featured)NEWS.forEach(x=>x.featured=false);
    if(editing)NEWS[NEWS.findIndex(x=>x.id==id)]=item;else NEWS.unshift(item);
    await commitNews((editing?'تعديل: ':'خبر جديد: ')+item.title);
    prog(100,'تم ✓');toast(editing?'تم حفظ التعديلات ✓':'تم نشر الخبر ✓ سيظهر في الموقع خلال دقيقة');
    setTimeout(()=>{prog(null);resetForm();go('list');},900);
  }catch(er){prog(null);toast('فشل: '+er.message,1);}
  btn.disabled=false;
};

// ---- media
async function loadMedia(){
  $('#mlist').innerHTML='<div class="sk" style="height:180px"></div>'.repeat(4);
  const all=[];for(const d of ['media/images','media/videos']){try{(await gh(`/contents/${d}?ref=${S.branch}&t=${Date.now()}`)).forEach(f=>f.type=='file'&&f.name!='.gitkeep'&&all.push(f));}catch(e){}}
  const used=new Set(NEWS.flatMap(n=>[...(n.images||[]),n.image,n.video]));
  $('#mlist').innerHTML=all.map((f,i)=>`<div class="mi" style="animation-delay:${Math.min(i,20)*30}ms"><div class="th" style="${/\.(webp|png|jpe?g|gif)$/i.test(f.name)?`background-image:url('${rawUrl(f.path)}')`:''}">${/\.(mp4|webm)$/i.test(f.name)?'🎬':''}</div>
   <div class="f"><span title="${esc(f.name)}">${used.has(f.path)?'✅':'⚪'} ${(f.size/1024).toFixed(0)}KB</span><button onclick="delMedia('${f.path}','${f.sha}')">حذف</button></div></div>`).join('')||'<div class="empty">لا توجد ملفات</div>';
}
async function delMedia(p,sha){if(!confirm('حذف هذا الملف من GitHub نهائياً؟'))return;try{await delFile(p,sha,'حذف ملف');toast('تم الحذف');loadMedia();}catch(e){toast(e.message,1);}}
$('#mRef').onclick=loadMedia;

// ---- settings
const FS=$('#fSet');
function fillSettings(){
  ['name','nameEn','tagline','about','contactEmail'].forEach(k=>FS[k].value=SITE[k]||'');FS.primary.value=SITE.primary||'#D61122';
  FS.categories.value=(SITE.categories||[]).join('\n');FS.ticker.value=(SITE.ticker||[]).join('\n');
  Object.keys({facebook:1,instagram:1,x:1,youtube:1,telegram:1,tiktok:1,whatsapp:1}).forEach(k=>FS['s_'+k].value=(SITE.social||{})[k]||'');
  $('#sLogo').src=rawUrl(SITE.logo||'assets/img/icon.svg');
}
let logoBlob=null;$('#fLogo').onchange=e=>{logoBlob=e.target.files[0];if(logoBlob)$('#sLogo').src=URL.createObjectURL(logoBlob);};
FS.onsubmit=async e=>{
  e.preventDefault();
  try{
    ['name','nameEn','tagline','about','contactEmail','primary'].forEach(k=>SITE[k]=FS[k].value.trim());
    SITE.categories=FS.categories.value.split('\n').map(s=>s.trim()).filter(Boolean);
    SITE.ticker=FS.ticker.value.split('\n').map(s=>s.trim()).filter(Boolean);
    SITE.social={};['facebook','instagram','x','youtube','telegram','tiktok','whatsapp'].forEach(k=>SITE.social[k]=FS['s_'+k].value.trim());
    if(logoBlob){const ext=logoBlob.name.split('.').pop().toLowerCase();const p=`media/images/logo-${Date.now()}.${ext}`;await putFile(p,await blob64(logoBlob),'شعار جديد');SITE.logo=p;logoBlob=null;}
    siteSha=await saveJSON('data/site.json',SITE,'تحديث إعدادات الموقع',()=>siteSha);
    document.documentElement.style.setProperty('--red',SITE.primary);fillCats();toast('تم حفظ الإعدادات ✓');
  }catch(er){toast('فشل: '+er.message,1);}
};
$('#chpw').onclick=async()=>{
  const p=$('#npw').value;if(p.length<8)return toast('كلمة السر يجب أن تكون 8 أحرف على الأقل',1);
  if(!confirm('تغيير كلمة سر الإدارة؟'))return;
  try{const f=await getFile('data/auth.json');await putFile('data/auth.json',b64enc(JSON.stringify({hash:await sha256(p)})),'تغيير كلمة السر',f.sha);
    S.pw=p;if(ls('ghVault'))ls('ghVault',await seal({owner:S.owner,repo:S.repo,branch:S.branch,token:S.token},p));$('#npw').value='';toast('تم تغيير كلمة السر ✓');}catch(e){toast(e.message,1);}
};
$('#backup').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({site:SITE,news:NEWS},null,2)],{type:'application/json'}));a.download=`althamina-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();};

// auto-resume within the same tab
if(ss('pwok')&&ss('gh')){Object.assign(S,JSON.parse(ss('gh')));start();}


// ---- categories manager
function catCount(c){return NEWS.filter(n=>n.category==c).length;}
async function saveCats(msg,newsToo){
  SITE.categories=SITE.categories.filter(Boolean);
  siteSha=await saveJSON('data/site.json',SITE,msg,()=>siteSha);
  if(newsToo)await commitNews(msg);
  fillCats();FS.categories.value=SITE.categories.join('\n');renderCats();
}
function renderCats(){
  const C=SITE.categories||[];
  $('#catList').innerHTML=C.map((c,i)=>`<div class="ai" style="animation-delay:${i*40}ms"><div class="th">🗂</div>
   <div class="tx"><input value="${esc(c)}" data-i="${i}" class="cin" style="margin:0"><div class="meta">${catCount(c)} خبر</div></div>
   <div class="ac"><button onclick="moveCat(${i},-1)" ${i?'':'disabled'}>⬆</button><button onclick="moveCat(${i},1)" ${i<C.length-1?'':'disabled'}>⬇</button>
   <button onclick="renameCat(${i})">💾 حفظ الاسم</button><button class="del" onclick="delCat(${i})">🗑 حذف</button></div></div>`).join('')||'<div class="empty">لا توجد أقسام بعد</div>';
}
async function addCat(name){
  name=(name||'').trim();if(!name)return toast('اكتب اسم القسم',1);
  if((SITE.categories||[]).includes(name))return toast('هذا القسم موجود',1);
  (SITE.categories=SITE.categories||[]).push(name);
  try{await saveCats('قسم جديد: '+name);toast('تمت إضافة القسم ✓');return true;}catch(e){SITE.categories.pop();toast(e.message,1);}
}
async function renameCat(i){
  const old=SITE.categories[i],nw=document.querySelector(`.cin[data-i="${i}"]`).value.trim();
  if(!nw||nw==old)return;if(SITE.categories.includes(nw))return toast('الاسم مستخدم',1);
  SITE.categories[i]=nw;let n=0;NEWS.forEach(x=>{if(x.category==old){x.category=nw;n++;}});
  try{await saveCats(`إعادة تسمية القسم: ${old} ← ${nw}`,n>0);toast(`تم تغيير الاسم ✓ (${n} خبر)`);}catch(e){toast(e.message,1);}
}
async function moveCat(i,d){const C=SITE.categories;[C[i],C[i+d]]=[C[i+d],C[i]];try{await saveCats('ترتيب الأقسام');}catch(e){toast(e.message,1);}}
async function delCat(i){
  const c=SITE.categories[i],n=catCount(c);
  let to=null;
  if(n){const others=SITE.categories.filter(x=>x!=c);
    to=prompt(`القسم «${c}» فيه ${n} خبر.\nاكتب اسم القسم الذي تُنقل إليه الأخبار:\n${others.join('، ')}`,others[0]||'');
    if(to===null)return;to=to.trim();if(!others.includes(to))return toast('اسم القسم غير موجود',1);}
  else if(!confirm(`حذف القسم «${c}»؟`))return;
  SITE.categories.splice(i,1);if(n)NEWS.forEach(x=>{if(x.category==c)x.category=to;});
  try{await saveCats('حذف القسم: '+c,n>0);toast('تم حذف القسم ✓');}catch(e){toast(e.message,1);}
}
$('#catAdd').onclick=async()=>{if(await addCat($('#catNew').value))$('#catNew').value='';};
$('#catNew').onkeydown=e=>{if(e.key=='Enter'){e.preventDefault();$('#catAdd').click();}};
document.querySelector('.nv[data-v="cats"]').addEventListener('click',renderCats);
$('#eCatAdd').onclick=async()=>{const n=prompt('اسم القسم الجديد:');if(n&&await addCat(n))F.category.value=n.trim();};
