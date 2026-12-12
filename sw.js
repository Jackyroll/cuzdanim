/* Çevrimdışı çalışma: uygulama dosyaları önce ağdan istenir, ağ yoksa önbellekten verilir.
   Böylece çevrimiçiyken her zaman son sürüm gelir, çevrimdışıyken son açılan sürüm çalışır.
   Fiyat istekleri (başka alan adları) hiç önbelleğe alınmaz. Kullanıcı verisi burada değil, şifreli olarak IndexedDB'de durur. */
const CACHE='cuzdanim-v5';
const NET_TIMEOUT=3000;
/* tüm uygulama dosyaları: ilk ziyaretten sonra çevrimdışı açılabilsin (npm run check bu listeyi denetler) */
const SHELL=[
 './',
 './index.html',
 './css/app.css',
 './manifest.webmanifest',
 './icons/icon.svg',
 './icons/icon-192.png',
 './icons/icon-512.png',
 './js/app.js',
 './js/config.js',
 './js/events.js',
 './js/finance/cards.js',
 './js/finance/ledger.js',
 './js/finance/loans.js',
 './js/finance/memo.js',
 './js/finance/positions.js',
 './js/finance/real.js',
 './js/finance/recurring.js',
 './js/finance/tips.js',
 './js/main.js',
 './js/notify.js',
 './js/prices.js',
 './js/quick.js','./js/ics.js',
 './js/sample.js',
 './js/security.js',
 './js/store.js',
 './js/ui/components.js',
 './js/ui/theme.js',
 './js/util.js',
 './js/vault.js',
 './js/views/assets.js',
 './js/views/cards.js',
 './js/views/forms.js',
 './js/views/home.js',
 './js/views/plan.js',
 './js/views/regular.js',
 './js/views/settings.js',
 './js/views/tips.js',
 './js/views/tx.js',
 './js/views/watch.js'
];

self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const req=e.request;const url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 /* ağ önce (HTTP önbelleği atlanır ki modüller hep aynı sürümden gelsin); 3 sn içinde yanıt yoksa önbellek */
 const net=new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('zaman aşımı')),NET_TIMEOUT);
  fetch(new Request(req.url,{cache:'no-cache',credentials:'same-origin'})).then(r=>{clearTimeout(t);res(r)},err=>{clearTimeout(t);rej(err)})});
 e.respondWith(net.then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}return res})
  .catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||(req.mode==='navigate'?caches.match('./index.html'):fetch(req)))))});
