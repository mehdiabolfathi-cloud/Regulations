
function notesView() {
  const q=(V.nq||'').trim(),
    all=Object.keys(S.notes).map(k => {
      const t=(S.notes[k]||'').trim(),d=t&&docOf(k);
      if(!d) return null;
      const a=artAt(d,idxOf(k))||'';
      return { k,d,t,h: a.split('\n')[0].slice(0,70) }
    }).filter(Boolean),
    groups=[...all.reduce((m,x) => m.set(x.d.id,[...(m.get(x.d.id)||[]),x]),new Map()).values()],
    one=V.nd&&groups.find(g => g[0].d.id===V.nd),
    /* first the documents that have notes; a tap shows that document's notes only */
    list=q? (one||all).filter(x => searchHas(x.t+' '+x.d.title,q)):one||[];
  if(!one) V.nd='';
  const folders=!q&&!one? groups.map(g => `<div class="card dc" data-a="ndoc" data-v="${g[0].d.id}"><span class="tag">${esc(g[0].d.type)}</span><b class="ttlbig">${esc(g[0].d.title)}</b><div class="mu">${fa(g.length)} یادداشت</div></div>`).join(''):'';
  return pageHead('یادداشت‌ها','back',fa(one? one.length:all.length)+' یادداشت')+(one? `<button class="b s" data-a="ndoc" data-v="">${ic('list',15)} همه‌ی مقررات</button><div class="rln">${esc(one[0].d.title)}</div>`:'')+`<input id="nq" class="srch" placeholder="جستجو در یادداشت‌ها و عنوان مقررات" value="${esc(V.nq||'')}" style="margin-bottom:6px">`
    +folders+(folders? '':list.map(x => `<div class="card dc"><div class="row nw"><b class="ttlbig" style="flex:1">${esc(x.d.title)}</b>${IB('mkopen',x.k,'eye','باز کردن ماده')}${IB('ntdel',x.k,'trash','حذف یادداشت','r')}</div><div class="mu" style="font-size:11px">${esc(x.h)}</div><div class="np" style="white-space:pre-wrap;margin-top:4px">${hq(x.t,q)}</div></div>`).join('')||`<p class="mu">${all.length? 'یادداشتی مطابق جستجو نیست':'هنوز یادداشتی ننوشته‌اید. با لمس یک ماده و آیکون یادداشت، یادداشت بنویسید.'}</p>`)
}
const dkey=d => {
  const a=(+d.yy)? [d.yy,d.mm,d.dd]:[d.yy2,d.mm2,d.dd2];
  return (+a[0]||0)*10000+(+a[1]||0)*100+(+a[2]||0)
};
const catsOf=k => {
  const a=S.bmcat[k],r=Array.isArray(a)? a:(a? [a]:[]);
  return r.filter(id => S.mcats.some(c => c.id===id))
};
const MSORTS=[['new','افزودن: جدید به قدیم'],['old','افزودن: قدیم به جدید'],['dnew','تاریخ سند: جدید به قدیم'],['dold','تاریخ سند: قدیم به جدید']];
const markItems=() => Object.keys(S.bm).map(k => {
  const d=docOf(k),a=d&&artAt(d,idxOf(k));
  return a? { k,d,a }:null
}).filter(Boolean);
const markSort=(arr,m) => arr.sort((x,y) => {
  if(m==='dnew'||m==='dold') {
    const a=dkey(x.d),b=dkey(y.d);
    if(!a!==!b) return a? -1:1;
    if(a!==b) return m==='dnew'? b-a:a-b
  }
  return (m==='old'||m==='dold')? S.bm[x.k]-S.bm[y.k]:S.bm[y.k]-S.bm[x.k]
});
const markCard=({ k,d,a }) => `<div class="card dc mark-card"><div class="row nw">${V.msel? `<input type="checkbox" style="width:auto;margin:0 3px" data-mcheck="${k}" ${V.mselected.includes(k)? 'checked':''}>`:''}<b class="ttlbig" style="flex:1">${esc(d.title)}</b>${IB('mkopen',k,'eye','باز کردن')}</div><div class="mu" style="font-size:11px">${esc(dateStr1(d)? 'تاریخ سند '+dateStr1(d):dateStr2(d)? 'تاریخ تصویب '+dateStr2(d):'')}</div><div class="mark-preview">${esc(a.length>400? a.slice(0,400)+' …':a)}</div></div>`;
const MTB=(a,i,t,on,st) => `<button class="b s ib mtb ${on? 'on':''}" data-a="${a}" data-tip="${t}" aria-label="${t}"${st? ` style="${st}"`:''}>${ic(i,17)}</button>`;
const sortBox=cur => `<div class="ddw"><button class="fl" data-a="msdt" style="min-width:104px">مرتب‌سازی　⌄</button>${V.msd? `<div class="ddp">${MSORTS.map(([k,t]) => `<button class="pickopt ${cur===k? 'on':''}" data-a="msort" data-v="${k}">${t}</button>`).join('')}</div>`:''}</div>`;
function marksView() {
  const all=markItems(),valid=new Set(all.map(x => x.k));
  V.mselected=V.mselected.filter(k => valid.has(k));
  if(V.mcat&&V.mcat!=='__all'&&V.mcat!=='__none'&&!S.mcats.some(c => c.id===V.mcat)) V.mcat='';
  const cur=S.mcats.find(c => c.id===V.mcat),
    inCat=c => all.filter(x => catsOf(x.k).includes(c.id)),
    rest=all.filter(x => !catsOf(x.k).length),
    withCat=all.filter(x => catsOf(x.k).length);
  if(V.mcat==='__none') {
    const items=markSort([...rest],'new');
    return pageHead('نشانه‌های بدون دسته‌بندی','mcback',fa(items.length)+' نشانه')+`<div class="row nw mtool">${MTB('mseltg','sel','انتخاب',V.msel)}${MTB('mcnew','plus','ایجاد دسته‌بندی')}${MTB('mcmove','fmove','انتقال به دسته‌بندی')}${MTB('mcrm','trash','حذف نشانه')}</div>`+(items.map(markCard).join('')||'<p class="mu">نشانه‌ی بدون دسته‌بندی وجود ندارد.</p>')
  }
  if(V.mcat==='__all') {
    const items=markSort([...withCat],V.mas);
    return pageHead('همه دسته‌ها','mcback',fa(items.length)+' نشانه')+`<div class="row nw mtool">${sortBox(V.mas)}</div>`+(items.map(markCard).join('')||'<p class="mu">هنوز نشانه‌ای در دسته‌بندی‌ها نیست.</p>')
  }
  if(cur) {
    const items=markSort(inCat(cur),cur.sort||'new');
    return pageHead(cur.name,'mcback',fa(items.length)+' نشانه')+`<div class="row nw mtool">${sortBox(cur.sort||'new')}${MTB('mseltg','sel','انتخاب',V.msel)}${MTB('mcadd','fplus','افزودن به دسته‌بندی دیگر')}${MTB('mcout','fminus','خروج از دسته‌بندی')}${MTB('mcrm','trash','حذف نشانه')}${MTB('mprintc','printer','چاپ و ذخیره Word / PDF',false,'margin-right:auto')}</div>`+(items.map(markCard).join('')||'<p class="mu">این دسته‌بندی خالی است.</p>')
  }
  const q=V.mq.trim(),
    opts=[...(!q||searchHas('همه دسته‌ها',q)? [['__all','همه دسته‌ها',withCat.length]]:[]),...S.mcats.filter(c => !q||searchHas(c.name,q)).map(c => [c.id,c.name,inCat(c).length])];
  const dd=`<div class="ddw"><button class="fl" data-a="mddt" style="min-width:140px;text-align:right">انتخاب دسته‌ها　⌄</button>${V.mdd? `<div class="ddp"><div class="sbox" style="margin-bottom:4px">${ic('search',16)}<input id="mq" class="srch sm" placeholder="جستجوی دسته‌بندی" value="${esc(V.mq)}" autocomplete="off"></div>${opts.map(([id,n,c]) => `<button class="pickopt" data-a="mgo" data-v="${id}">${esc(n)} <span class="cnt">(${fa(c)})</span></button>`).join('')||'<p class="mu" style="padding:6px">موردی پیدا نشد</p>'}</div>`:''}</div>`;
  const shown=S.mcats.map((c,i) => [c,i]).filter(([c]) => !q||searchHas(c.name,q));
  return pageHead('نشانه‌ها','back',fa(all.length)+' نشانه')+`<div class="row nw mtool">${dd}<span style="flex:1"></span>${S.mcats.length>1? MTB('mcmvt','swap','جابجایی',V.mmv):''}${MTB('mprint','printer','چاپ و ذخیره Word / PDF')}</div>`
    +`<div class="card dc unc" data-a="mcopen" data-v="__none"><div class="row nw">${ic('bm',16)}<b style="flex:1">نشانه‌های بدون دسته‌بندی</b><span class="cnt">${fa(rest.length)} نشانه</span></div></div>`
    +(q&&!V.mdd? `<div class="row nw mu" style="margin:4px 0"><span style="flex:1">نمایش دسته‌بندی‌های مشابه «${esc(q)}»</span><button class="b s" data-a="mqclear">نمایش همه</button></div>`:'')
    +shown.map(([c,i]) => `<div class="card dc" data-a="mcopen" data-v="${c.id}"><div class="row nw">${ic('bm',16)}<b style="flex:1">${esc(c.name)}</b><span class="cnt">${fa(inCat(c).length)} نشانه</span>${V.mmv&&!q? `${i>0? IB('mcmv',c.id+':u','up','بالا'):''}${i<S.mcats.length-1? IB('mcmv',c.id+':d','down','پایین'):''}`:''}</div></div>`).join('')
    +(S.mcats.length? (shown.length? '':'<p class="mu">دسته‌بندی مشابهی پیدا نشد.</p>'):'<p class="mu" style="margin-top:8px">هنوز دسته‌بندی‌ای ساخته نشده است. از تنظیمات (افزودن ← نشانه‌ها) یا از صفحه‌ی «نشانه‌های بدون دسته‌بندی» می‌توانید دسته‌بندی بسازید.</p>')
}
function linksView() {
  return pageHead('پیوندها','back')+`<div class="card"><b>جستجوی گوگل</b><div class="row nw"><div class="sbox" style="flex:1">${ic('search',16)}<input id="g" class="srch sm" placeholder="عبارت مورد نظر را بنویسید"></div><button class="b" data-a="gg">جستجو</button></div></div>
 <div class="card"><div class="row"><b style="flex:1">پیوندهای ذخیره‌شده</b><button class="fl fli ${V.smv? 'on':''}" data-a="mvs" data-tip="جابجایی" aria-label="جابجایی">${ic('swap',16)}</button></div>${S.sites.map((x,i) => `<div class="row nw"><button class="b s" style="flex:1;justify-content:flex-start" data-a="site" data-v="${i}">${ic('link',15)} ${esc(x.n)}</button>${V.smv? (i>0? IB('smv',i+':u','up','بالا'):'')+(i<S.sites.length-1? IB('smv',i+':d','down','پایین'):''):''}</div>`).join('')||'<p class="mu">پیوندی ثبت نشده. از تنظیمات اضافه کنید.</p>'}</div>`
}
function advView() {
  const q=V.aq,ap=V.aqApplied;
  const part=(m,y) => {
    const mm=+nrm(String(m||'')),yy=+nrm(String(y||''));
    return mm>=1&&mm<=12&&yy>=1300&&yy<=1600? yy*100+mm:0
  };
  /* title or article text; article text is searched from three letters on */
  const t=ap&&ap.hasId? ap.t.trim():'',deep=t.length>=3;
  let waiting=false,found=null;
  if(deep&&sxWorker()) {
    found=sxFind(t);
    waiting=!found&&!SX.dead
  }
  const hits=d => {
    if(!deep||waiting) return { c: 0,top: [] };
    if(found) return found.get(d.id)||{ c: 0,top: [] };
    const m=artsOf(d.text).filter(a => searchHas(a,t));
    return { c: m.length,top: m.slice(0,3) }
  };
  const res=ap&&ap.hasId? S.docs.filter(d => {
    if(ap.src.trim()&&!searchHas(d.source||'',ap.src)) return false;
    if(ap.n.trim()) {
      const hay=normFa([numStr(d),d.other].filter(Boolean).join(' '));
      if(!hay.includes(normFa(ap.n))) return false
    }
    if(ap.types.length&&!ap.types.includes(d.type)) return false;
    const raw=ap.dateKind==='approval'? (d.yy2? `${d.yy2}${String(d.mm2||'').padStart(2,'0')}`:''):(d.yy? `${d.yy}${String(d.mm||'').padStart(2,'0')}`:'');
    const val=raw? +raw:0,L=part(ap.fromMonth,ap.fromYear),H=part(ap.toMonth,ap.toYear);
    if((L||H)&&!val) return false;
    if(L&&val<L) return false;
    if(H&&val>H) return false;
    return true
  }).map(d => ({ d,x: hits(d),named: titleLike(d.title,t) })).filter(r => !t||r.named||r.x.c):[];
  const types=TYPES.map(t => `<label class="typecheck"><input type="checkbox" data-atype="${esc(t)}" ${q.types.includes(t)? 'checked':''}> ${esc(t)}</label>`).join('');
  const range=(side,label,cls) => `<div style="flex:1;min-width:0"><div class="mu">${label}</div><div class="row nw"><input data-aqpart="${side}Month" inputmode="numeric" maxlength="2" placeholder="ماه" value="${esc(q[side+'Month'])}" class="month-field ${cls}" style="flex:.65;text-align:center"><input data-aqpart="${side}Year" inputmode="numeric" maxlength="4" placeholder="سال" value="${esc(q[side+'Year'])}" class="year-field ${cls}" style="flex:1.35;text-align:center"></div></div>`;
  return pageHead('جستجوی پیشرفته','back')+`<div class="card">
 <div class="mu">عنوان یا متن:</div><input id="aq_t" value="${esc(q.t)}">
 <div class="mu">شماره:</div><input id="aq_n" value="${esc(q.n)}" placeholder="" dir="auto">
 <div class="mu">مرجع صدور:</div><input id="aq_src" value="${esc(q.src)}">
 <div class="mu" style="margin-top:8px">بازه زمانی</div><div class="row nw">${range('from','از تاریخ:','from-date')}${range('to','تا تاریخ:','to-date')}</div>
 <div class="mu" style="margin-top:8px">مبنای تاریخ</div><div class="typechecks dk"><label class="typecheck"><input type="radio" name="dateKind" value="doc" ${q.dateKind==='doc'? 'checked':''}> تاریخ سند</label><label class="typecheck"><input type="radio" name="dateKind" value="approval" ${q.dateKind==='approval'? 'checked':''}> تاریخ تصویب</label></div>
 <div class="mu" style="margin-top:8px">نوع متن</div><div class="typechecks">${types}</div>
 <button class="b" style="width:100%;justify-content:center;margin-top:10px" data-a="aqsearch">جستجو</button></div>
 <div class="mu">${ap&&ap.hasId? (waiting? 'در حال جستجو در متن مواد…':fa(res.length)+' نتیجه'):''}</div>${res.slice(0,V.aqLim||60).map(({ d,x }) => `<div class="card dc" data-a="open" data-v="${d.id}"><span class="tag">${esc(d.type)}</span><b class="ttlbig">${hq(d.title,t)}</b><div class="mu" style="font-size:11.5px">${esc(meta(d))}</div>${x.c? `<div class="mu" style="margin-top:2px">${fa(x.c)} ماده مطابق جستجو</div>`+x.top.map(a => `<div style="font-size:13px;border-top:1px dashed var(--bd);padding-top:2px;margin-top:2px">${snip(a,t)}</div>`).join('')+(x.c>3? `<div class="mu">و ${fa(x.c-3)} مورد دیگر…</div>`:''):''}</div>`).join('')}${res.length>(V.aqLim||60)? `<button class="b s" data-a="aqmore">نمایش بیشتر (${fa(res.length-(V.aqLim||60))})</button>`:''}`
}
/* a title matches as a phrase, or when all the typed words are in it in any order (the former «similar title») */
function titleLike(title,t) {
  if(!t) return false;
  return searchHas(title,t)||t.split(/\s+/).every(w => searchHas(title,w))
}
function advRefresh() {
  const f=document.activeElement;
  if(f&&/^aq_/.test(f.id)) rerenderKeep(f.id,0); else render()
}
