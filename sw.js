/* Al-Thamina service worker */
const V='thamina-v1';
const SHELL=['./','index.html','assets/css/style.css','assets/css/extras.css','assets/css/mobile.css','assets/js/app.js','assets/js/extras.js','assets/js/pwa.js','assets/img/icon.svg','assets/img/icon-192.png','manifest.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||u.pathname.includes('admin'))return;
  // data & pages: network first (fresh news), fall back to cache offline
  if(u.pathname.includes('/data/')||r.mode==='navigate'){
    e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(V).then(x=>x.put(r,c));return res;}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./'))));
    return;
  }
  // assets & media: cache first, update in background
  e.respondWith(caches.match(r).then(m=>{const f=fetch(r).then(res=>{if(res.ok){const c=res.clone();caches.open(V).then(x=>x.put(r,c));}return res;}).catch(()=>m);return m||f;}));
});
