/* ---------- backup ---------- */
const b2d=b => new Promise(r => {
  const f=new FileReader();
  f.onload=() => r(f.result);
  f.readAsDataURL(b)
});
const d2b=u => {
  const [h,b]=u.split(','),m=h.match(/:(.*?);/)[1],bin=atob(b),a=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);
  return new Blob([a],{ type: m })
};
const bkSum=Z => fa((Z.docs||[]).length)+' مقرره، '+fa(Object.keys(Z.bm||{}).length)+' نشانه، '+fa((Z.mcats||[]).length)+' دسته‌بندی نشانه‌ها، '+fa(Object.values(Z.notes||{}).filter(x => x&&x.trim()).length)+' یادداشت';
async function mkBackup() {
  await ensureText();
  const files={};
  for(const d of S.docs) for(const a of d.atts||[]) {
    const b=await idb('get',a.id);
    if(b) files[a.id]=await b2d(b)
  }
  return new File([JSON.stringify({ app: 'qavanin',v: 3,S,files })],'qavanin-backup-'+new Date().toISOString().slice(0,10)+'.json',{ type: 'application/json' })
}
function markBackup() {
  S.lastBackup=new Date().toLocaleString('fa-IR');
  S.lbt=Date.now();
  save(true)
}
/* mode: 'add' only new items | 'merge' also joins differing notes | 'over' the backup wins */
const mapKey=(k,maps) => {
  const m=/^(D:)?(.*?)(?:_(\d+|i))?$/.exec(k),mp=maps.get(m[2]);
  if(m[1]||!mp||m[3]===undefined||m[3]==='i') return k;
  const n=mp[+m[3]];
  return n===undefined||n<0? null:m[2]+'_'+n
};
function reKey(o,maps,keep) {
  const out={};
  let lost=0;
  for(const [k,v] of Object.entries(o||{})) {
    let n=mapKey(k,maps);
    if(n===null) {
      if(!keep) {
        lost++;
        continue
      }
      n=k
    }
    const val=Array.isArray(v)&&v.every(x => typeof x==='string')? v.map(x => mapKey(x,maps)||(keep? x:null)).filter(Boolean):v;
    if(n in out&&typeof val==='string')
      out[n]+='\n'+val; else if(n in out&&Array.isArray(val)) out[n]=[...new Set([...out[n],...val])]; else out[n]=val
  }
  return { out,lost }
}
function restoreObj(Z,mode='add') {
  const over=mode==='over',maps=new Map();
  let lost=0;
  for(const d of Z.docs) {
    const c=S.docs.find(x => x.id===d.id);
    if(c&&c.text!==d.text) maps.set(d.id,over? artMap(c.text,d.text):artMap(d.text,c.text))
  }
  /* article numbers follow the text version that is kept */
  S.fmt=S.fmt||{};
  Z.fmt=Z.fmt||{};
  for(const n of ['notes','bm','bmcat','rel','fmt']) {
    if(over) S[n]=reKey(S[n],maps,true).out; else {
      const r=reKey(Z[n],maps,false);
      Z[n]=r.out;
      lost+=r.lost
    }
  }
  for(const d of Z.docs) {
    const i=S.docs.findIndex(x => x.id===d.id);
    if(i<0) S.docs.push(d); else if(over) S.docs[i]=d; else {
      /* files attached in the other copy are added too, on the matching article */
      const c=S.docs[i],more=(d.atts||[]).filter(a => !(c.atts||[]).some(x => x.id===a.id)),m=maps.get(d.id);
      if(m) moveAtts(more,n => m[n]);
      c.atts=[...(c.atts||[]),...more]
    }
  }
  for(const [k,v] of Object.entries(Z.notes)) {
    const c=S.notes[k];
    if(!c||!c.trim()||over)
      S.notes[k]=v; else if(mode==='merge'&&!c.includes(v.trim())) S.notes[k]=c+'\n— از پشتیبان —\n'+v
  }
  for(const n of ['bm','bmcat']) for(const [k,v] of Object.entries(Z[n])) if(!(k in S[n])||over) S[n][k]=v;
  for(const [k,v] of Object.entries(Z.fmt)) S.fmt[k]=[...new Map([...(S.fmt[k]||[]),...v].map(f => [f.s+f.n+f.t,f])).values()];
  for(const [k,v] of Object.entries(Z.rel)) S.rel[k]=[...new Set([...(S.rel[k]||[]),...v])];
  Z.mcats.forEach(c => {
    const o=S.mcats.find(x => x.id===c.id);
    if(!o) S.mcats.push(c); else if(over) {
      o.name=c.name;
      o.sort=c.sort
    }
  });
  Z.cats.forEach(c => { if(!S.cats.includes(c)) S.cats.push(c) });
  Z.sites.forEach(s => { if(!S.sites.some(y => y.u===s.u)) S.sites.push(s) });
  V.on={};
  V.act=null;
  save();
  return lost
}
/* safety copy of the current data before any restore */
async function preRestore() { try { await runAuto() } catch(e) { localStorage.setItem('qv2-prerestore',JSON.stringify(S)) } }
async function applyRestore(Z,blobs,mode) {
  try { await preRestore() } catch(e) {
    toast('نسخه‌ی ایمنی ساخته نشد؛ بازیابی انجام نشد. اول فایل پشتیبان بگیرید');
    return
  }
  try {
    await ensureText();
    for(const [id,b] of blobs) if(mode==='over'||!(await idb('get',id))) await idb('put',id,b);
    const lost=restoreObj(Z,mode);
    render();
    if(!(await persistNow())) return;
    toast('بازیابی شد: '+bkSum(Z)+(lost? ' ('+fa(lost)+' مورد به‌دلیل تغییر متن منتقل نشد)':''))
  }
  catch(e) { toast('بازیابی ناموفق بود') }
}
async function chooseRestore(Z,blobs,when) {
  await ensureText();
  if(!S.docs.length&&!Object.keys(S.notes).length&&!Object.keys(S.bm).length)
    return applyRestore(Z,blobs,'over');
  const docs=Z.docs.filter(d => {
    const c=S.docs.find(x => x.id===d.id);
    return c&&(c.text!==d.text||c.title!==d.title)
  }).length,
    notes=Object.entries(Z.notes).filter(([k,v]) => S.notes[k]&&S.notes[k]!==v).length;
  askN((when&&S.lc>when? 'توجه: اطلاعات فعلی بعد از ساخت این پشتیبان تغییر کرده است. ':'')+'تفاوت با پشتیبان: '+fa(docs)+' مقرره و '+fa(notes)+' یادداشت. پیش از بازیابی یک نسخه‌ی ایمنی ساخته می‌شود.',
    [['فقط افزودن موارد جدید',() => applyRestore(Z,blobs,'add'),'g'],['ادغام (هر دو یادداشت بمانند)',() => applyRestore(Z,blobs,'merge'),'s'],
    ['جایگزینی با پشتیبان',() => askN('موارد متفاوتِ فعلی با نسخه‌ی پشتیبان جایگزین می‌شوند. مطمئنید؟',[['بله، جایگزین شود',() => applyRestore(Z,blobs,'over'),'r'],['انصراف',null,'s']]),'r'],['انصراف',null,'s']])
}
async function restore(f) {
  try {
    const j=JSON.parse(await f.text());
    if(!j||j.app!=='qavanin'||!j.S||typeof j.S!=='object') throw 0;
    const Z=cleanState(j),blobs=[],fl=j.files&&typeof j.files==='object'? j.files:{};
    for(const id of Object.keys(fl)) if(idOk(id)&&typeof fl[id]==='string'&&fl[id].startsWith('data:')) blobs.push([id,d2b(fl[id])]);
    await chooseRestore(Z,blobs,+j.S.lc||+j.S.lbt||0)
  }
  catch(e) { toast('فایل پشتیبان معتبر نیست') }
}
/* ---------- auto backup / reminders ---------- */
function autoDue() {
  const a=S.auto;
  if(!a||a.mode==='off') return false;
  const now=Date.now(),
    iv=a.mode==='custom'? Math.max(1,+a.hours||24)*36e5:(a.mode==='weekly'? 6048e5:864e5);
  if(now-(a.last||0)<iv-18e5) return false;
  if(a.mode!=='custom') {
    const [h,m]=(a.time||'20:00').split(':').map(Number),d=new Date();
    if(d.getHours()*60+d.getMinutes()<h*60+m) return false
  }
  return true
}
async function runAuto() {
  await ensureText();
  const k='__auto'+Date.now(),put=(...x) => idb(...x).catch(e => {
    if(!locked) storeFull(e);
    throw e
  });
  await put('put',k,JSON.stringify({
    app: 'qavanin',
    S: { docs: S.docs,cats: S.cats,notes: S.notes,bm: S.bm,rel: S.rel,mcats: S.mcats,bmcat: S.bmcat,sites: S.sites }
  }));
  S.autoList=S.autoList||[];
  S.autoList.unshift({ k,ts: Date.now() });
  while(S.autoList.length>3) {
    const o=S.autoList.pop();
    await idb('delete',o.k).catch(() => { })
  }
  S.auto.last=Date.now();
  save(true);
  if(V.page==='backup'||V.page==='settings') render()
}
async function notify(t,b) {
  try {
    if(typeof Notification!=='undefined'&&Notification.permission==='granted') {
      const r=await navigator.serviceWorker.ready;
      await r.showNotification(t,{ body: b,icon: 'icon-192.png',tag: 'qv-bk' });
      return
    }
  } catch(e) { }
  toast(b)
}
function checkRemind() {
  if(!S.rem) return;
  const n=Date.now();
  if(S.lc>(S.lbt||0)&&n-(S.lbt||S.born)>=864e6&&n-(S.ln||0)>864e5) {
    S.ln=n;
    save(true);
    notify('یادآوری پشتیبان‌گیری','ده روز یا بیشتر از آخرین پشتیبان‌گیری گذشته است. از فهرست ← تنظیمات ← پشتیبان‌گیری فایل پشتیبان بگیرید.')
  }
}
/* in-app warning when 90% of the space the browser allows the app is used; once per start */
let _spaceWarned=false;
async function checkSpace() {
  if(!S.warnFull||_spaceWarned) return;
  try {
    const e=await navigator.storage.estimate();
    if(!e.quota||e.usage/e.quota<.9||getComputedStyle($('#modal')).display!=='none') return;
    _spaceWarned=true;
    askN('حافظه‌ی برنامه بیش از ۹۰ درصد پر شده است. از «تنظیمات ← پشتیبان‌گیری» فایل پشتیبان ذخیره کنید و فضای دستگاه را خالی کنید.',[['متوجه شدم',null,'s']])
  } catch(err) { }
}
async function autoTick() {  
try {
    if(autoDue()) {
      await runAuto();
      await autoToDevice()
    }
    checkRemind();
    checkSpace()
  } catch(e) { }
}

mkBackup=holdText(mkBackup);
runAuto=holdText(runAuto);
applyRestore=holdText(applyRestore);
chooseRestore=holdText(chooseRestore);
