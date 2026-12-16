/* Al-Thamina: install as app + service worker */
(function(){
if('serviceWorker' in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(standalone)return;
const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let deferred=null;
const btn=document.createElement('button');btn.id='instBtn';btn.className='ib';btn.title='ثبّت التطبيق';btn.innerHTML='📲';btn.hidden=true;
const tools=document.querySelector('.tools');if(tools)tools.prepend(btn);
const bar=document.createElement('div');bar.id='instBar';bar.hidden=true;
bar.innerHTML='<img src="assets/img/icon-192.png" alt=""><div><b>تطبيق الثامنة</b><small>ثبّته على هاتفك لتصلك الأخبار بلمسة</small></div><button class="go">تثبيت</button><button class="no" aria-label="إغلاق">✕</button>';
document.body.appendChild(bar);
const sheet=document.createElement('div');sheet.id='iosSheet';sheet.hidden=true;
sheet.innerHTML='<div class="in"><img src="assets/img/icon-192.png" alt=""><h3>ثبّت تطبيق الثامنة على الآيفون</h3><ol><li>اضغط زر المشاركة <span class="sh">⬆︎</span> أسفل متصفح Safari</li><li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b></li><li>اضغط <b>«إضافة»</b> في الأعلى ✅</li></ol><button>فهمت</button></div>';
document.body.appendChild(sheet);
let dismissed=false;try{dismissed=Date.now()<+(localStorage.instNo||0)}catch(e){}
function show(){btn.hidden=false;if(!dismissed)setTimeout(()=>{bar.hidden=false;requestAnimationFrame(()=>bar.classList.add('on'))},4000);}
async function install(){
  if(deferred){deferred.prompt();const r=await deferred.userChoice;deferred=null;if(r.outcome==='accepted'){bar.remove();btn.remove();}}
  else if(ios){sheet.hidden=false;}
  else alert('من قائمة المتصفح ⋮ اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»');
}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;show();});
addEventListener('appinstalled',()=>{bar.remove();btn.remove();});
if(ios)show();
btn.onclick=install;bar.querySelector('.go').onclick=install;
bar.querySelector('.no').onclick=()=>{bar.classList.remove('on');setTimeout(()=>bar.hidden=true,400);try{localStorage.instNo=Date.now()+7*864e5}catch(e){}};
sheet.onclick=e=>{if(e.target===sheet||e.target.tagName==='BUTTON')sheet.hidden=true;};
})();
