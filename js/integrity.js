/* ---------- data integrity helpers (v2.9.4) ---------- */
const ID_OK=/^[A-Za-z0-9_-]{1,80}$/,
  NOTE_OK=/^[A-Za-z0-9_-]{1,80}_(?:\d{1,6}|i)$/,
  REL_OK=/^(?:D:[A-Za-z0-9_-]{1,80}|[A-Za-z0-9_-]{1,80}_(?:\d{1,6}|i))$/;
const idOk=v => ID_OK.test(String(v))&&!String(v).startsWith('__');
const safeUrl=u => {
  u=String(u||'').trim();
  return /^https?:\/\/[^\s"'<>]+$/i.test(u)? u:''
};
const asStr=v => typeof v==='string'? v:(v==null? '':String(v));
const normUrl=u => {
  u=asStr(u).trim();
  if(/^[a-z][a-z0-9+.\-]*:(?!\d)/i.test(u)&&!/^https?:/i.test(u)) return '';
  return safeUrl(fixUrl(u))
};
function cleanDoc(d) {
  if(!d||typeof d!=='object'||!idOk(d.id)) return null;
  const o={
    id: String(d.id),
    title: asStr(d.title),
    text: asStr(d.text),
    type: TYPES.includes(d.type)? d.type:TYPES[0],
    cat: asStr(d.cat)
  };
  if(!o.title.trim()) return null;
  for(const k of ['numA','numB','other','source','dd','mm','yy','dd2','mm2','yy2']) o[k]=asStr(d[k]);
  o.links=(Array.isArray(d.links)? d.links:[]).map(x => ({ t: asStr(x&&x.t),u: normUrl(x&&x.u) })).filter(x => x.u);
  o.atts=(Array.isArray(d.atts)? d.atts:[]).filter(a => a&&idOk(a.id)).map(a => Object.assign({ id: String(a.id),name: asStr(a.name) },
    +a.size>0? { size: +a.size }:{},a.k==='i'||(Number.isInteger(a.k)&&a.k>=0)? { k: a.k }:{}));
  o._mig=d._mig? 1:0;
  migDoc(o);
  o.intro=splitDoc(o.text).intro;
  return o
}
function cleanState(j) {
  const Z=(j&&j.S&&typeof j.S==='object')? j.S:{},
    obj=v => v&&typeof v==='object'&&!Array.isArray(v)? v:{},
    arr=v => Array.isArray(v)? v:[],
    out={
      docs: arr(Z.docs).map(cleanDoc).filter(Boolean),
      notes: {},
      fmt: {},
      bm: {},
      rel: {},
      bmcat: {},
      mcats: [],
      cats: [],
      sites: []
    };
  for(const [k,v] of Object.entries(obj(Z.notes))) if(NOTE_OK.test(k)&&typeof v==='string'&&v.trim()) out.notes[k]=v;
  for(const [k,v] of Object.entries(obj(Z.bm))) if(NOTE_OK.test(k)) out.bm[k]=+v||Date.now();
  for(const [k,v] of Object.entries(obj(Z.rel))) if(REL_OK.test(k)) out.rel[k]=arr(v).filter(x => typeof x==='string'&&REL_OK.test(x));
  for(const [k,v] of Object.entries(obj(Z.fmt))) if(NOTE_OK.test(k)&&Array.isArray(v)) {
    const l=v.filter(f => f&&typeof f.t==='string'&&f.t&&FMT.includes(f.s)&&Number.isInteger(f.n)&&f.n>=0&&f.n<1000).map(f => ({ t: f.t,n: f.n,s: f.s }));
    if(l.length) out.fmt[k]=l
  }
  for(const [k,v] of Object.entries(obj(Z.bmcat))) if(NOTE_OK.test(k)) {
    const r=(Array.isArray(v)? v:[v]).filter(x => typeof x==='string'&&idOk(x));
    if(r.length) out.bmcat[k]=[...new Set(r)]
  }
  out.mcats=arr(Z.mcats).filter(c => c&&idOk(c.id)&&asStr(c.name).trim()).map(c => ({ id: String(c.id),name: asStr(c.name),sort: MSORTS.some(m => m[0]===c.sort)? c.sort:'new' }));
  out.cats=arr(Z.cats).filter(c => typeof c==='string'&&c.trim());
  out.sites=arr(Z.sites).map(x => ({ n: asStr(x&&x.n),u: normUrl(x&&x.u) })).filter(x => x.n.trim()&&x.u);
  return out
}
/* map old article index -> new index (-1 = removed) so notes/bookmarks/relations follow their article after a text edit */
function artMap(oldT,newT) {
  const ky=x => {
    const q=PFX.exec(x),r=(q? x.slice(q[1].length):x).trim();
    return faClean(r||x.trim())
  },
    a=splitDoc0(oldT).arts.map(ky),
    b=splitDoc0(newT).arts.map(ky),
    m=new Array(a.length).fill(-1);
  let s=0;
  while(s<a.length&&s<b.length&&a[s]===b[s]) {
    m[s]=s;
    s++
  }
  let ea=a.length,eb=b.length;
  while(ea>s&&eb>s&&a[ea-1]===b[eb-1]) {
    ea--;
    eb--;
    m[ea]=eb
  }
  const na=ea-s,nb=eb-s,pairs=[];
  if(na&&nb&&na*nb<=4e6) {
    const w=nb+1,L=new Int32Array((na+1)*w);
    for(let i=na-1;i>=0;i--)for(let j=nb-1;j>=0;j--)L[i*w+j]=a[s+i]===b[s+j]? L[(i+1)*w+j+1]+1:Math.max(L[(i+1)*w+j],L[i*w+j+1]);
    let i=0,j=0;
    while(i<na&&j<nb) {      
if(a[s+i]===b[s+j]) {
        pairs.push([i,j]);
        i++;
        j++
      } else if(L[(i+1)*w+j]>=L[i*w+j+1]) i++; else j++    
}
  }
  pairs.push([na,nb]);
  let pi=0,pj=0;
  for(const [qi,qj] of pairs) {
    const k=Math.min(qi-pi,qj-pj);
    for(let t=0;t<k;t++)m[s+pi+t]=s+pj+t;
    if(qi<na) m[s+qi]=s+qj;
    pi=qi+1;
    pj=qj+1
  }
  return m
}
function remapKeys(id,m) {
  const pre=id+'_',
    mv=k => {
      if(!k.startsWith(pre)) return k;
      if(k.slice(pre.length)==='i') return k;
      const i=+k.slice(pre.length),n=m[i];
      return (n===undefined||n<0)? null:pre+n
    };
  for(const o of ['notes','bm','bmcat','fmt']) {
    const n={};
    for(const k of Object.keys(S[o]||{})) {
      const nk=mv(k);
      if(nk!==null) n[nk]=S[o][k]
    }
    S[o]=n
  }
  const r={};
  for(const k of Object.keys(S.rel)) {
    const nk=mv(k);
    if(nk===null) continue;
    const l=(S.rel[k]||[]).map(mv).filter(x => x!==null);
    if(l.length) r[nk]=l
  }
  S.rel=r;
  if(S.lastDoc&&S.lastDoc.id===id&&S.lastDoc.k) {
    const nk=mv(S.lastDoc.k);
    S.lastDoc.k=nk||''
  }
  V.on={};
  V.act=null
}
