/* ---------- storage ---------- */
const db=new Promise((res,rej) => {
  if(!window.indexedDB) return rej(new Error('noidb'));
  const r=indexedDB.open('qv',1);
  r.onupgradeneeded=() => r.result.createObjectStore('f');
  r.onsuccess=() => res(r.result);
  r.onerror=() => rej(r.error);
  r.onblocked=() => rej(new Error('blocked'))
});
db.catch(() => { });
/* reads resolve with the request; writes only when the whole transaction has committed */
const idb=(m,k,v) => locked&&m!=='get'? Promise.reject(new Error('locked')):db.then(d => new Promise((res,rej) => {
  const w=m!=='get',
    tx=d.transaction('f',w? 'readwrite':'readonly'),
    s=tx.objectStore('f'),
    q=m==='put'? s.put(v,k):s[m](k);
  if(w) tx.oncomplete=() => res(q.result); else q.onsuccess=() => res(q.result);
  tx.onerror=tx.onabort=() => rej(tx.error||q.error||new Error('tx'))
}));
const loadScript=u => new Promise((res,rej) => {
  const ex=document.querySelector('script[src="'+u+'"]');
  if(ex&&ex.dataset.ok) return res();
  const s=document.createElement('script');
  s.src=u;
  s.onload=() => {
    s.dataset.ok='1';
    res()
  };
  s.onerror=() => {
    s.remove();
    rej(new Error('load'))
  };
  document.head.appendChild(s)
});
const vurl=p => new URL('vendor/'+p,location.href).href,_lib={};
/* try the local copy in vendor/ first (works offline), then the CDN */
async function loadLib(k,local,cdn,test) {
  if(_lib[k]) return _lib[k];
  try {
    await loadScript(vurl(local));
    if(!test()) throw 0;
    _lib[k]='local'
  } catch(e) {
    document.querySelectorAll('script[src="'+vurl(local)+'"]').forEach(x => x.remove());
    await loadScript(cdn);
    _lib[k]='cdn'
  }
  return _lib[k]
}
const TESS_CDN='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
async function tess(input) {
  const src=await loadLib('tess','tesseract/tesseract.min.js',TESS_CDN,() => typeof Tesseract!=='undefined');
  if(src==='local') {
    try {
      return await Tesseract.recognize(input,'fas',{
        workerPath: vurl('tesseract/worker.min.js'),
        corePath: vurl('tesseract/'),
        langPath: vurl('tesseract/lang/')
      })
    } catch(e) { }
  }
  return await Tesseract.recognize(input,'fas')
}
