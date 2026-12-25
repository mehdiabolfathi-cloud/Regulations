
const find=id => S.docs.find(d => d.id===id);
const numStr=d => (d.numA||d.numB)? `${fa(d.numA||'…')} / ت ${fa(d.numB||'…')} ه‍`:'';
const dateStr1=d => d.yy? fa(d.yy+'/'+String(d.mm||'').padStart(2,'0')+'/'+String(d.dd||'').padStart(2,'0')):'';
const dateStr2=d => d.yy2? fa(d.yy2+'/'+String(d.mm2||'').padStart(2,'0')+'/'+String(d.dd2||'').padStart(2,'0')):'';
const meta=d => [d.cat,numStr(d)&&'شماره مصوبه '+numStr(d),d.other&&'شماره '+fa(d.other),d.source&&'مرجع صدور '+d.source,dateStr1(d)&&'تاریخ سند '+dateStr1(d),dateStr2(d)&&'تاریخ تصویب '+dateStr2(d)].filter(Boolean).join(' · ');
const migDoc=d => {  
if(!d._mig) {
    if(d.yy&&!d.yy2) {
      d.dd2=d.dd;
      d.mm2=d.mm;
      d.yy2=d.yy
    }
    d.dd=d.mm=d.yy='';
    d._mig=1
  }
};
function migBm() {
  S.bmcat=S.bmcat||{};
  for(const k of Object.keys(S.bmcat)) {
    const v=S.bmcat[k];
    if(Array.isArray(v)) continue;
    if(typeof v==='string'&&v) S.bmcat[k]=[v]; else delete S.bmcat[k]
  }
}
function migrateDocs() {
  S.docs.forEach(migDoc);
  migBm()
}
migrateDocs();
const EQ={ 'ی': 'یيىئ','ک': 'کك','ه': 'هۀة','ا': 'اأإٱآ','و': 'وؤ' };
const SPEC=[['هییت','هی[یيىئأإا]ت'],['مسیول','مس[یيىئؤو]ول']];
const qre=q => {
  const n=normFa(q);
  if(!n) return null;
  let p='';
  const dc='[\\u064B-\\u065F\\u0670\\u0640]*';
  for(let i=0;i<n.length;) {
    const sp=SPEC.find(x => n.startsWith(x[0],i));
    if(sp) {
      p+=sp[1]+dc;
      i+=sp[0].length;
      continue
    }
    const c=n[i++];
    if(c===' ')
      p+='[\\s\\u200c\\u200d]*'; else {
      const dg='0123456789'.indexOf(c);
      p+=(dg>=0? '['+c+'۰۱۲۳۴۵۶۷۸۹'[dg]+'٠١٢٣٤٥٦٧٨٩'[dg]+']':EQ[c]? '['+EQ[c]+']':rx(c))+dc
    }
  }
  try { return new RegExp(p,'g') } catch(e) { return null }
};
const hq=(t,q) => {
  t=String(t??'');
  const re=q&&q.length>=3? qre(q):null;
  if(!re) return esc(t);
  let o='',i=0,m;
  while((m=re.exec(t))&&m[0]) {
    o+=esc(t.slice(i,m.index))+'<mark>'+esc(m[0])+'</mark>';
    i=m.index+m[0].length
  }
  return o+esc(t.slice(i))
};
const linksHtml=t => (String(t||'').match(/(https?:\/\/|www\.)[^\s]+/g)||[]).map(u => `<div><a href="${esc(u.startsWith('www')? 'https://'+u:u)}" target="_blank" rel="noopener" style="color:var(--pr)">${ic('link',14)} ${esc(u)}</a></div>`).join('');
const fixUrl=u => {
  u=u.trim();
  return u&&!/^https?:\/\//i.test(u)? 'https://'+u:u
};
const IB=(a,v,i,t,c='s') => `<button class="b ${c} ib" data-a="${a}" data-v="${v}" data-tip="${t}" aria-label="${t}">${ic(i)}</button>`;
const idxOf=k => {
  const t=k.slice(k.lastIndexOf('_')+1);
  return t==='i'? -1:+t
};
const docOf=k => find(k.slice(0,k.lastIndexOf('_')));
const rlabel=k => {
  if(k.startsWith('D:')) {
    const d=find(k.slice(2));
    return d? { d,t: 'کل مقرره: '+d.title,whole: true }:null
  }
  const d=docOf(k),a=d&&artAt(d,idxOf(k));
  if(!a) return null;
  const m=relHead(a);
  return { d,t: (idxOf(k)<0? 'مقدمه':m)+' — '+d.title }
};
const relHtml=k => (S.rel[k]||[]).map(x => {
  const r=rlabel(x);
  return r? `<div class="rln" data-a="mkopen" data-v="${esc(x)}">${ic('rel',12)} مرتبط با: ${esc(r.t)}</div>`:''
}).join('');
