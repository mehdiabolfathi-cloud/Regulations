
const C='qv-v2242-s26',
  VC='qv-vendor',
  A=['./','./index.html','./css/base.css','./css/features.css','./css/dialogs-forms.css','./css/modern.css','./css/backup.css','./css/reading.css','./js/core.js','./js/text.js','./js/icons.js','./js/storage.js','./js/textstore.js','./js/state.js','./js/articles.js','./js/format.js','./js/navigation.js','./js/view-home.js','./js/view-lists.js','./js/view-forms.js','./js/render.js','./js/export.js','./js/share.js','./js/integrity.js','./js/backup.js','./js/bigbackup.js','./js/files.js','./js/editor.js','./js/tree.js','./js/fmt.js','./js/relations.js','./js/settings.js','./js/actions.js','./js/events.js','./js/search.js','./js/position.js','./js/main.js','./manifest.json','./icon-192.png','./icon-512.png','./icon-maskable-512.png'];
/* optional offline libraries: files that are missing are simply skipped (see vendor/README-vendor.txt) */
const VENDOR=['./vendor/fonts/Vazirmatn-variable.woff2','./vendor/fonts/NotoNaskhArabic-variable.woff2','./vendor/fonts/NotoSansArabic-variable.woff2','./vendor/fonts/Amiri-Regular.woff2','./vendor/fonts/Amiri-Bold.woff2','./vendor/pdfjs/pdf.min.js','./vendor/pdfjs/pdf.worker.min.js','./vendor/tesseract/tesseract.min.js','./vendor/tesseract/worker.min.js','./vendor/tesseract/tesseract-core.wasm.js','./vendor/tesseract/tesseract-core-simd.wasm.js','./vendor/tesseract/tesseract-core-lstm.wasm.js','./vendor/tesseract/tesseract-core-simd-lstm.wasm.js','./vendor/tesseract/lang/fas.traineddata.gz'];
self.addEventListener('install',e => {
  e.waitUntil((async () => {
    const c=await caches.open(C);
    await c.addAll(A.map(u => new Request(u,{ cache: 'reload' })));
    const v=await caches.open(VC);
    await Promise.allSettled(VENDOR.map(async u => {
      if(await v.match(u)) return;
      const r=await fetch(u,{ cache: 'no-cache' });
      const ct=r.headers.get('content-type')||'';
      if(r.ok&&!/text\/html/i.test(ct)) await v.put(u,r)
    }))
  })());
  self.skipWaiting()
});
/* opaque cross-origin responses are counted by the browser as ~7 MB each, whatever their real size: drop them */
async function purgeOpaque() {
  try {
    const c=await caches.open(VC);
    for(const q of await c.keys()) {
      const r=await c.match(q);
      if(r&&r.type==='opaque') await c.delete(q)
    }
  } catch(e) { }
}
self.addEventListener('activate',e => {
  e.waitUntil((async () => {
    const k=await caches.keys();
    await Promise.all(k.filter(x => x!==C&&x!==VC).map(x => caches.delete(x)));
    await purgeOpaque()
  })());
  self.clients.claim()
});
const cacheCors=(c,r) => fetch(new Request(r.url,{ mode: 'cors',credentials: 'omit' })).then(y => { if(y&&y.ok&&y.type!=='opaque') return c.put(r.url,y) }).catch(() => { });
self.addEventListener('fetch',e => {
  const r=e.request;
  if(r.method!=='GET') return;
  const u=new URL(r.url);
  /* the update check must always reach the server */
  if(u.pathname.endsWith('/version.json')) return;
  if(u.hostname.includes('google.com')||u.hostname==='translate.googleapis.com') return;
  const cdn=/^(cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname);
  const vend=u.origin===location.origin&&u.pathname.includes('/vendor/');
  e.respondWith((async () => {
    const c=await caches.open(vend||cdn? VC:C),
      m=await c.match(r,{ ignoreSearch: r.mode==='navigate',ignoreVary: true });
    const net=fetch(r).then(x => {
      if(x) {
        if(cdn&&x.type==='opaque')
          e.waitUntil(cacheCors(c,r)); else if(x.ok&&!(vend&&/text\/html/i.test(x.headers.get('content-type')||'')))
          c.put(r,x.clone()).catch(() => { })
      }
      return x
    }).catch(() => null);
    if(m) {
      e.waitUntil(net);
      return m
    }
    const x=await net;
    return x||(r.mode==='navigate'? await c.match('./index.html'):null)||Response.error()
  })())
});
async function chk() {
  const db=await new Promise((res,rej) => {
    const r=indexedDB.open('qv',1);
    r.onupgradeneeded=() => { if(!r.result.objectStoreNames.contains('f')) r.result.createObjectStore('f') };
    r.onsuccess=() => res(r.result);
    r.onerror=() => rej(r.error)
  });
  if(!db.objectStoreNames.contains('f')) {
    db.close();
    return
  }
  const m=await new Promise(res => {
    try {
      const q=db.transaction('f').objectStore('f').get('__meta');
      q.onsuccess=() => res(q.result);
      q.onerror=() => res(null)
    } catch(e) { res(null) }
  });
  db.close();
  if(!m||!m.rem) return;
  const n=Date.now();
  if(m.lc>(m.lbt||0)&&n-(m.lbt||m.born||n)>=864e6)
    await self.registration.showNotification('یادآوری پشتیبان‌گیری',{
      body: 'ده روز یا بیشتر از آخرین پشتیبان‌گیری گذشته است. از فهرست ← تنظیمات ← پشتیبان‌گیری فایل پشتیبان بگیرید.',
      icon: 'icon-192.png',
      tag: 'qv-bk'
    })
}
self.addEventListener('periodicsync',e => { if(e.tag==='qv-check') e.waitUntil(chk().catch(() => { })) });
self.addEventListener('notificationclick',e => {
  e.notification.close();
  e.waitUntil(clients.openWindow('./'))
});
