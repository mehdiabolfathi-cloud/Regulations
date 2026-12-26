/* ---------- home search in a Web Worker: same matching as searchHas, without freezing the page ---------- */
const SX={ w: null,dead: false,sent: new Map(),res: new Map(),seq: 0,pend: new Map() };
const sxHead=d => d.title+numStr(d)+(d.other||'')+(d.source||'');
function sxBody() {
  const D=new Map(),ns=s => s.replace(/\s/g,'');
  let chain=Promise.resolve(),db;
  /* unloaded documents are read by the worker itself */
  const read=id => (db=db||new Promise((res,rej) => {
    const q=indexedDB.open('qv');
    q.onsuccess=() => res(q.result);
    q.onerror=rej
  })).then(d => new Promise((res,rej) => {
    const q=d.transaction('f').objectStore('f').get('doc:'+id);
    q.onsuccess=() => q.result&&typeof q.result.text==='string'? res(q.result.text):rej();
    q.onerror=rej
  }));
  onmessage=e => { chain=chain.then(() => handle(e.data)).catch(() => postMessage({ fail: true })) };
  async function handle(m) {
    if(m.t==='sync') {
      for(const id of m.del) D.delete(id);
      for(const x of m.docs) {
        if(typeof x.text!=='string') x.text=await read(x.id);
        const h=normFa0(x.head),arts=splitDoc0(x.text).arts,n=arts.map(normFa0);
        D.set(x.id,{ h,hs: ns(h),arts,n,s: n.map(ns) })
      }
      return
    }
    const q=normFa0(m.q),qs=ns(q),out=[];
    if(q)
      for(const [id,d] of D) {
        let c=0;
        const top=[];
        for(let i=0;i<d.n.length;i++)if(d.n[i].includes(q)||d.s[i].includes(qs)) {
          c++;
          if(top.length<3) top.push(d.arts[i])
        }
        if(c||d.h.includes(q)||d.hs.includes(qs)) out.push([id,c,top])
      }
    postMessage({ seq: m.seq,out })
  }
}
function sxWorker() {
  if(SX.w||SX.dead) return SX.w;
  try {
    const src=`const BLK=${BLK},KWD=${KWD},HD=${HD};const normFa0=${normFa0};${splitDoc0};(${sxBody})()`;
    SX.w=new Worker(URL.createObjectURL(new Blob([src],{ type: 'text/javascript' })));
    SX.w.onmessage=e => {
      if(e.data.fail) return SX.w.onerror();
      const q=SX.pend.get(e.data.seq);
      SX.pend.delete(e.data.seq);
      if(q===undefined) return;
      SX.res.set(q,new Map(e.data.out.map(([id,c,top]) => [id,{ c,top }])));
      if(V.page==='advsearch'&&V.aqApplied&&V.aqApplied.t.trim()===q) advRefresh()
    };
    SX.w.onerror=() => {
      SX.dead=true;
      SX.w=null;
      if(V.page==='advsearch') advRefresh()
    }
  }
  catch(e) { SX.dead=true }
  return SX.w
}
/* sends only new, edited or removed documents; returns true when nothing is left to send */
function sxSync(max=Infinity) {
  const w=sxWorker();
  if(!w) return true;
  const docs=[],seen=new Set();
  let more=false;
  for(const d of S.docs) {
    seen.add(d.id);
    const head=sxHead(d),o=SX.sent.get(d.id);
    if(o&&o.head===head&&(!hasText(d)||o.text===d.text)) continue;
    if(docs.length>=max) {
      more=true;
      continue
    }
    SX.sent.set(d.id,{ text: d.text,head });
    docs.push({ id: d.id,head,text: d.text })
  }
  const del=[...SX.sent.keys()].filter(id => !seen.has(id));
  del.forEach(id => SX.sent.delete(id));
  if(docs.length||del.length) {
    SX.res.clear();
    SX.pend.clear();
    w.postMessage({ t: 'sync',docs,del })
  }
  return !more
}
function startIndex() {
  const step=() => { if(!sxSync(100)) setTimeout(step,30) };
  setTimeout(step,300)
}
/* Map(id -> {c,top}) when ready, null while searching */
function sxFind(q) {
  sxSync();
  if(SX.res.has(q)) return SX.res.get(q);
  if(![...SX.pend.values()].includes(q)) {
    SX.pend.set(++SX.seq,q);
    SX.w.postMessage({ t: 'q',q,seq: SX.seq })
  }
  return null
}
