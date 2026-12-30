/* for every release change this, version.json and the cache name in sw.js together */
const APP_VERSION='2.24.2';

const TYPES=['قانون','آیین‌نامه','تصویب‌نامه','رأی','بخشنامه','دستورالعمل','ابلاغیه','نظریه','سایر'];
const LANGS={ en: 'انگلیسی',fr: 'فرانسوی',fa: 'فارسی',ar: 'عربی' };
let S={
  docs: [],
  cats: ['عمومی','مدنی','کیفری','اداری'],
  notes: {},
  fmt: {},
  tree: {},
  bm: {},
  rel: {},
  theme: '',
  font: '',
  zoom: 16,
  lastBackup: '',
  lbt: 0,
  lc: 0,
  born: 0,
  ln: 0,
  rem: true,
  warnFull: false,
  justify: false,
  auto: { mode: 'off',time: '20:00',hours: 24,last: 0 },
  autoList: [],
  tl: 'en',
  sites: [{ n: 'مرکز پژوهش‌های مجلس',u: 'https://rc.majlis.ir' },{ n: 'دیوان عدالت اداری',u: 'https://divan-edalat.ir' }]
};
try { Object.assign(S,JSON.parse(localStorage.getItem('qv2')||'{}')) } catch(e) { }
S.auto=Object.assign({ mode: 'off',time: '20:00',hours: 24,last: 0 },S.auto);
S.rel=S.rel||{};
S.mcats=S.mcats||[];
S.bmcat=S.bmcat||{};
S.bm=S.bm||{};
if(!S.born) S.born=Date.now();
let useIdb=false,booted=false,locked=false;
const FLAG='qv-idb';
const P={ m: new Map(),t: 0,run: null,again: false },
  DK=window.IDBKeyRange? IDBKeyRange.bound('doc:','doc:\uffff'):null;
let _meta='';
const save=(noch) => {
  if(!booted||locked) return;
  if(lsGet('qv-owner')&&lsGet('qv-owner')!==ME) return standby();
  if(!noch) S.lc=Date.now();
  if(useIdb)
    persistSoon(); else {      
try { localStorage.setItem('qv2',JSON.stringify(S)) } catch(e) {
        storeFull(e);
        return false
      }  
}
  /* __meta is a tiny copy of a few fields for the service worker (backup reminder): the page itself never needs to read it */
  try {
    const m={ lc: S.lc,lbt: S.lbt,born: S.born,rem: S.rem },j=JSON.stringify(m);
    if(j!==_meta) {
      _meta=j;
      idb('put','__meta',m).catch(() => { _meta='' })
    }
  } catch(e) { }
};
/* storage problems: never just a toast — a warning window with a backup button (memory still holds the latest data) */
let _sfT=0;
function storeFull(e) {
  try { console.warn(e) } catch(x) { }
  if(Date.now()-_sfT<90000) return;
  _sfT=Date.now();
  const quota=!!e&&(e.name==='QuotaExceededError'||e.code===22||e.code===1014||/quota/i.test(String(e.message||'')));
  showStoreWarn(quota? 'full':'fail')
}
function showStoreWarn(kind) {
  const m=$('#modal'),
    t={
      full: ['حافظه‌ی دستگاه پر است','فضای ذخیره‌سازی مرورگر پر شده و تغییرات اخیر شما ذخیره نشد.'],
      fail: ['ذخیره‌سازی ناموفق بود','تغییرات اخیر شما در حافظه‌ی برنامه ذخیره نشد.'],
      mig: ['انتقال اطلاعات کامل نشد','انتقال اطلاعات به ذخیره‌سازی جدید با خطا روبه‌رو شد. اطلاعات شما در حافظه‌ی قبلی دست‌نخورده است و برنامه با همان کار می‌کند.']
    }[kind]||['هشدار ذخیره‌سازی',''];
  m.innerHTML=`<div class="card"><b style="color:var(--del2)">⚠ ${t[0]}</b><div class="dmsg">${t[1]} همین حالا یک فایل پشتیبان بگیرید تا اطلاعاتتان از بین نرود${kind==='mig'? '.':'؛ سپس فضای دستگاه را خالی کنید.'}</div><div class="dact"><button class="b g" data-a="bkwarn">پشتیبان‌گیری</button><button class="b s" data-a="mclosepick">بعداً</button></div></div>`;
  m.style.display='flex'
}
function persistSoon() {
  clearTimeout(P.t);
  P.t=setTimeout(() => persistNow(),250)
}
/* the returned promise settles only after the latest data is committed (or has failed) */
function persistNow() {
  clearTimeout(P.t);
  if(locked) return Promise.resolve(false);
  if(!useIdb) return Promise.resolve(true);
  if(P.run) {
    P.again=true;
    return P.run
  }
  return P.run=(async () => {
    let ok;
    do {
      P.again=false;
      ok=await writeOnce()
    } while(P.again&&!locked);
    P.run=null;
    return ok
  })()
}
async function writeOnce() {
  let ok=true;
  try {
    const d=await db,
      tx=d.transaction('f','readwrite'),
      st=tx.objectStore('f'),
      seen=new Set(),
      upd=[],
      del=[];
    /* checked inside the write transaction, so a stale (frozen) window can never overwrite a newer one */
    if(owned) {
      const own=await new Promise((res,rej) => {
        const q=st.get('__owner');
        q.onsuccess=() => res(q.result);
        q.onerror=() => rej(q.error)
      });
      if(own!==ME) {
        tx.abort();
        standby();
        return false
      }
    }
    for(const x of S.docs) {
      seen.add(x.id);
      const { text,...m }=x,ms=JSON.stringify(m),p=P.m.get(x.id);
      if(!p||p.ms!==ms||p.text!==x.text) {
        let rec=x;
        /* unloaded text: keep the stored one; never write a document without text */
        if(typeof x.text!=='string') {
          const old=await new Promise((res,rej) => {
            const q=st.get('doc:'+x.id);
            q.onsuccess=() => res(q.result);
            q.onerror=() => rej(q.error)
          });
          if(!old||typeof old.text!=='string') {
            tx.abort();
            throw new Error('text missing '+x.id)
          }
          rec={ ...x,text: old.text }
        }
        st.put(rec,'doc:'+x.id);
        upd.push([x.id,{ ms,text: x.text }])
      }
    }
    for(const id of [...P.m.keys()]) if(!seen.has(id)) {
      st.delete('doc:'+id);
      del.push(id)
    }
    const { docs,...rest }=S;
    st.put({ ...rest,order: S.docs.map(x => x.id) },'__state');
    await new Promise((res,rej) => {
      tx.oncomplete=res;
      tx.onerror=tx.onabort=() => rej(tx.error)
    });
    for(const [id,v] of upd) P.m.set(id,v);
    for(const id of del) P.m.delete(id)
  }
  catch(e) {
    ok=false;
    storeFull(e)
  }
  return ok
}
/* read everything back from IndexedDB and compare with memory before the old copy is allowed to be deleted */
async function verifyStore() {
  const d=await db,
    docs=await new Promise((res,rej) => {
      const q=d.transaction('f').objectStore('f').getAll(DK);
      q.onsuccess=() => res(q.result);
      q.onerror=() => rej(q.error)
    }),
    st=await idb('get','__state');
  if(!st||docs.length!==S.docs.length) return false;
  const by=new Map(docs.map(x => [x.id,x]));
  for(const x of S.docs) {
    const y=by.get(x.id);
    if(!y||y.text!==x.text||y.title!==x.title||y.type!==x.type||JSON.stringify(y.links||[])!==JSON.stringify(x.links||[]))
      return false
  }
  const n=o => Object.keys(o||{}).length,l=a => (a||[]).length;
  return n(st.notes)===n(S.notes)&&n(st.bm)===n(S.bm)&&n(st.bmcat)===n(S.bmcat)&&n(st.rel)===n(S.rel)&&l(st.mcats)===l(S.mcats)&&l(st.cats)===l(S.cats)&&l(st.sites)===l(S.sites)&&(st.order||[]).join()===S.docs.map(x => x.id).join()
}
/* locked = stored data could not be read safely: nothing is written until a later boot succeeds */
const lsGet=k => { try { return localStorage.getItem(k) } catch(e) { return null } },
  lsSet=(k,v) => {    
try {
      localStorage.setItem(k,v);
      return true
    } catch(e) { return false }  
};
function lockStore(canStart) {
  locked=true;
  useIdb=false;
  const o=document.createElement('div');
  o.id='lockbox';
  o.dir='rtl';
  o.style.cssText='position:fixed;inset:0;z-index:2147483647;background:var(--bg,#fff);color:var(--tx,#111);overflow:auto;padding:24px;line-height:2;text-align:center';
  o.innerHTML='<h3>⚠ اطلاعات ذخیره‌شده خوانده نشد</h3><p>برای حفظ اطلاعات قبلی، برنامه چیزی ذخیره یا پاک نمی‌کند. برنامه را ببندید و دوباره باز کنید. داده‌های مرورگر را پاک نکنید.</p>';
  const btn=(id,t,fn) => {
    const x=document.createElement('button');
    x.id=id;
    x.className='b s';
    x.textContent=t;
    x.style.margin='6px';
    x.onclick=fn;
    o.appendChild(x)
  };
  btn('lk-retry','تلاش دوباره',() => location.reload());
  if(S.docs.length)
    btn('lk-bk','دریافت پشتیبان از آنچه خوانده شد',() => mkBackup().then(f => {
      const l=document.createElement('a');
      l.href=URL.createObjectURL(f);
      l.download=f.name;
      o.appendChild(l);
      l.click();
      l.remove()
    }).catch(() => alert('ساخت پشتیبان ناموفق بود')));
  if(canStart)
    btn('lk-new','اولین استفاده است؛ ادامه بده',() => {
      if(!confirm('اگر قبلاً در این برنامه اطلاعاتی داشته‌اید «لغو» را بزنید. ادامه می‌دهید؟')) return;
      locked=false;
      o.remove();
      render()
    });
  document.body.appendChild(o)
}
const readDocs=() => db.then(d => new Promise((res,rej) => {
  const q=d.transaction('f').objectStore('f').getAll(DK);
  q.onsuccess=() => res(q.result);
  q.onerror=() => rej(q.error)
}));
/* only the newest window may write. Older ones save what they have, then stop. */
const ME=Date.now().toString(36)+Math.random().toString(36).slice(2),
  chan=window.BroadcastChannel? new BroadcastChannel('qv'):null;
let owned=false;
function standby() {
  if(locked) return;
  locked=true;
  clearTimeout(P.t);
  const o=document.createElement('div');
  o.id='standby';
  o.dir='rtl';
  o.style.cssText='position:fixed;inset:0;z-index:2147483647;background:var(--bg,#fff);color:var(--tx,#111);padding:24px;line-height:2;text-align:center';
  o.innerHTML='<h3>برنامه در پنجره دیگری باز شد</h3><p>برای اینکه اطلاعات روی هم نوشته نشود، این پنجره متوقف است.</p>';
  const x=document.createElement('button');
  x.className='b s';
  x.textContent='استفاده در همین پنجره';
  x.onclick=() => location.reload();
  o.appendChild(x);
  document.body.appendChild(o)
}
if(chan) chan.onmessage=async () => {
  if(!booted||locked) return;
  await persistNow();
  standby()
};
addEventListener('storage',e => { if(e.key==='qv-owner'&&booted&&e.newValue!==ME) setTimeout(standby,chan? 600:0) });
async function claim() {
  if(chan) {
    chan.postMessage('takeover');
    await new Promise(r => setTimeout(r,300))
  }
  lsSet('qv-owner',ME);
  try {
    await idb('put','__owner',ME);
    owned=true
  } catch(e) { }
}
async function bootStore() {
  await claim();
  const old=lsGet('qv2'),used=!!lsGet(FLAG);
  try {
    await db;
    const st=await idb('get','__state'),docs=await readDocs();
    if(st) {
      const have=new Set(docs.map(x => x.id));
      if((st.order||[]).some(id => !have.has(id))) {
        S.docs=docs;
        lockStore(false)
      }
      else {
        const pos=new Map((st.order||[]).map((id,i) => [id,i]));
        docs.sort((a,b) => (pos.has(a.id)? pos.get(a.id):1e9)-(pos.has(b.id)? pos.get(b.id):1e9));
        delete st.order;
        Object.assign(S,st);
        S.docs=docs;
        useIdb=true;
        lsSet(FLAG,'1');
        /* a leftover old copy is kept aside, never just deleted */
        if(old&&lsSet('qv2-old',old)) localStorage.removeItem('qv2');
        for(const x of docs) {
          const { text,...m }=x;
          P.m.set(x.id,{ ms: JSON.stringify(m),text: x.text })
        }
      }
    }
    else if(docs.length||(used&&!old)) {
      S.docs=docs.length? docs:S.docs;
      lockStore(!docs.length)
    }
    else {
      useIdb=true;
      let ok=false;
      try { ok=(await persistNow())&&await verifyStore() } catch(e) { ok=false }
      if(ok) {
        lsSet(FLAG,'1');
        try { localStorage.removeItem('qv2') } catch(e) { }
      } else {
        useIdb=false;
        V.migFail=true;
        P.m.clear();
        try {
          for(const x of S.docs) await idb('delete','doc:'+x.id);
          await idb('delete','__state')
        } catch(e) { }
      }
    }
  }
  catch(e) {
    useIdb=false;
    if(used)
      lockStore(false); else if(old) {        
try {
          JSON.parse(old);
          V.migFail=true
        } catch(x) { lockStore(false) }      
} else if(window.indexedDB) lockStore(true)
  }
  S.auto=Object.assign({ mode: 'off',time: '20:00',hours: 24,last: 0 },S.auto);
  S.rel=S.rel||{};
  S.mcats=S.mcats||[];
  S.bmcat=S.bmcat||{};
  S.bm=S.bm||{};
  S.notes=S.notes||{};
  if(!S.born) S.born=Date.now();
  booted=true;
  try { navigator.storage&&navigator.storage.persist&&navigator.storage.persist() } catch(e) { }
}
addEventListener('pagehide',() => { if(useIdb) persistNow() });
document.addEventListener('visibilitychange',() => { if(document.hidden&&useIdb) persistNow() });
function fillStg() {
  try {
    navigator.storage.estimate().then(e => {
      const el=$('#stg');
      if(!el) return;
      const mb=x => fa((x/1048576).toFixed(1)),
        u=e.usageDetails||{},
        dat=(u.indexedDB||0)+(S.docs.length? 0:0),
        cch=u.caches||0;
      el.textContent='فضای مصرفی برنامه: '+mb(e.usage)+' مگابایت'+(u.indexedDB!==undefined? ' (داده‌های شما '+mb(u.indexedDB)+'، حافظه‌ی موقت '+mb(cch)+')':'')+(e.quota? ' از حدود '+fa(Math.round(e.quota/1048576))+' مگابایت مجاز':'')+(useIdb? '':' (حالت ذخیره‌سازی قدیمی)')
    })
  } catch(e) { }
}
const $=s => document.querySelector(s);
