const C='qv-v23',A=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim()});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.hostname.includes('google.com')||u.hostname==='translate.googleapis.com')return;
const cdn=/^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);
e.respondWith((async()=>{const c=await caches.open(C),m=await c.match(r,{ignoreSearch:r.mode==='navigate'});
const net=fetch(r).then(x=>{if(x&&(x.ok||(cdn&&x.type==='opaque')))c.put(r,x.clone()).catch(()=>{});return x}).catch(()=>null);
if(m){e.waitUntil(net);return m}
const x=await net;return x||(r.mode==='navigate'?await c.match('./index.html'):null)||Response.error()})())});
async function chk(){const db=await new Promise((res,rej)=>{const r=indexedDB.open('qv',1);r.onsuccess=()=>res(r.result);r.onerror=rej});
 const m=await new Promise(res=>{try{const q=db.transaction('f').objectStore('f').get('__meta');q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)}catch(e){res(null)}});
 if(!m||!m.rem)return;const n=Date.now();
 if(m.lc>(m.lbt||0)&&n-(m.lbt||m.born||n)>=864e6)await self.registration.showNotification('یادآوری پشتیبان‌گیری',{body:'ده روز یا بیشتر از آخرین پشتیبان‌گیری گذشته است. از فهرست ← پشتیبان‌گیری فایل پشتیبان بگیرید.',icon:'icon-192.png',tag:'qv-bk'})}
self.addEventListener('periodicsync',e=>{if(e.tag==='qv-check')e.waitUntil(chk())});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow('./'))});
