/* ---------- document text on demand (stage 8) ----------
   An unloaded document has no `text` property; its stored record 'doc:id' keeps the text. */
const hasText=d => typeof d.text==='string';
/* loads the missing texts; fails loudly rather than ever treating a missing text as empty */
async function ensureText(docs=S.docs) {
  const need=docs.filter(d => !hasText(d));
  if(!need.length) return;
  const d0=await db,st=d0.transaction('f').objectStore('f');
  await Promise.all(need.map(d => new Promise((res,rej) => {
    const q=st.get('doc:'+d.id);
    q.onerror=() => rej(q.error);
    q.onsuccess=() => {
      if(!q.result||typeof q.result.text!=='string') return rej(new Error('missing text '+d.id));
      d.text=q.result.text;
      const p=P.m.get(d.id);
      if(p) p.text=d.text;
      res()
    }
  })))
}
/* frees memory, only for texts that are already committed exactly as they are */
function unloadText(docs=S.docs) {
  if(!useIdb||locked||P.run||textHolds) return 0;
  let n=0;
  for(const d of docs) {
    const p=P.m.get(d.id);
    if(p&&hasText(d)&&p.text===d.text) {
      const o=SX.sent.get(d.id);
      if(o) { if(o.text===d.text||o.text===null) o.text=null; else SX.sent.delete(d.id) }
      delete d.text;
      p.text=undefined;
      n++
    }
  }
  return n
}
/* which documents need their text before a page is drawn (when unsure: all of them) */
const idOfKey=k => String(k).replace(/^D:/,'').replace(/_(\d+|i)$/,'');
const docsOfKeys=keys => {
  const ids=new Set(keys.map(idOfKey));
  return S.docs.filter(d => ids.has(d.id))
};
const relKeys=() => Object.entries(S.rel||{}).flatMap(([k,v]) => [k,...v]);
function textNeeds(page=V.page,id=V.doc) {
  /* both searches read article text inside the worker */
  if(page==='home'||page==='advsearch') return SX.w||!SX.dead? []:S.docs;
  if(page==='doc') return docsOfKeys([id,...relKeys()]);
  if(page==='notes') return docsOfKeys(Object.keys(S.notes||{}));
  if(page==='marks'||page==='bm') return docsOfKeys(Object.keys(S.bm||{}));
  return S.docs
}
function deferRender() {
  const need=textNeeds().filter(d => !hasText(d));
  if(!need.length) return false;
  ensureText(need).then(render,() => toast('خواندن متن مقرره ناموفق بود'));
  return true
}
/* buttons: load what the action may read before it runs */
const NO_TEXT=new Set(['type','more','mvt','mv','pickhomecat','theme','notif','appclose','clrcache','aqsearch','aqmore','so','sohelp','checkupdate','camera','efmt','bigx','tmore','bxclose','bxsave','bxundo','fundo','ndoc','bxfmt','bxtable','emic','sofile','catt','cattdel']);
async function loadForAction(name,v) {
  if(NO_TEXT.has(name)) return true;
  const one=v&&S.docs.find(d => d.id===idOfKey(v));
  try {
    await ensureText(one? docsOfKeys([one.id,...relKeys()]):S.docs);
    return true
  } catch(e) {
    toast('خواندن متن مقرره ناموفق بود');
    return false
  }
}
/* long operations keep every text in memory until they finish */
let textHolds=0;
const holdText=f => async (...a) => {
  textHolds++;
  try { return await f(...a) } finally { textHolds-- }
};
/* stage 8.4: a moment after the home page is shown, texts (and caches holding them) are released */
function freeTexts() {
  if(!booted||!useIdb||V.page!=='home'||V.edit||SX.dead||!SX.w||getComputedStyle($('#modal')).display!=='none')
    return 0;
  const n=unloadText();
  if(n) {
    _sd.clear();
    _sz=0;
    nf0.clear();
    nsp.clear();
    _ai.clear()
  }
  return n
}
let _freeT=0;
const scheduleFree=() => {
  clearTimeout(_freeT);
  _freeT=setTimeout(freeTexts,2500)
};
