/* ---------- views ---------- */
const pageHead=(t,a,ex) => `<div class="ph"><button class="b s bk" data-a="${a}" data-tip="بازگشت" aria-label="بازگشت" style="height:34px;padding:0 10px">${ic('back',20)}</button><span class="ptitle" style="${t.length>14? 'font-size:18px;padding:0 70px':''}">${t}</span>${ex? `<span class="ex mu">${ex}</span>`:''}</div>`;
/* the home box searches titles only; article text is searched from the advanced search page */
function visDocs() {
  const q=V.q.trim();
  return S.docs.filter(d => (!V.type||d.type===V.type)&&(!V.cat||d.cat===V.cat)&&(!q||searchHas(d.title,q))).map(d => ({ d,m: [] }))
}
const snip=(a,q) => {
  const re=qre(q),
    mt=re&&re.exec(a),
    i=mt? mt.index:0,
    s=Math.max(0,i-50),
    e=i+(mt? mt[0].length:q.length)+110;
  return (s? '… ':'')+hq(a.slice(s,e).replace(/\n/g,' '),q)+(a.length>e? ' …':'')
};
/* results are shown 60 at a time */
function homeLimit() {
  const k=V.q.trim()+'|'+V.type+'|'+V.cat;
  if(k!==V.lk) {
    V.lk=k;
    V.lim=60
  }
  return V.lim
}
function homeView() {
  const q=V.q.trim(),l=visDocs();
  return `<div class="top htop"><button class="logobtn" data-a="menu" aria-label="باز کردن فهرست"><span class="lg lg-s" aria-hidden="true"></span></button><div class="sbox">${ic('search',16)}<input id="q" class="srch sm" placeholder="جستجو در عناوین قوانین و مقررات" value="${esc(V.q)}"></div><span class="cnt">${fa(l.length)} مورد</span></div>
 <div class="chips"><span class="chip ${!V.type? 'on':''}" data-a="type" data-v="">همه</span>${TYPES.map(t => `<span class="chip ${V.type===t? 'on':''}" data-a="type" data-v="${t}">${t}</span>`).join('')}</div>
 <div class="row nw" style="margin:0 0 4px"><button class="fl" style="flex:1;text-align:right;height:36px" data-a="pickhomecat">${esc(V.cat||'دسته‌بندی موضوعی')}　⌄</button><button class="fl fli ${V.mv? 'on':''}" data-a="mvt" data-tip="جابجایی" aria-label="جابجایی">${ic('swap',16)}</button></div>`+
    (l.slice(0,homeLimit()).map(({ d,m },n) => `<div class="card dc" data-a="open" data-v="${d.id}"><div class="row nw"><div style="flex:1;min-width:0"><span class="tag">${esc(d.type)}</span><b class="ttlbig">${hq(d.title,q)}</b><div class="mu" style="font-size:11.5px;line-height:1.5">${esc(meta(d))}</div></div>${V.mv? `<div class="row nw">${n>0? IB('mv',d.id+':u','up','بالا'):''}${n<l.length-1? IB('mv',d.id+':d','down','پایین'):''}</div>`:''}</div>${m.length? `<div class="mu" style="margin-top:2px">${fa(m.length)} ماده مطابق جستجو</div>`+m.slice(0,3).map(a => `<div style="font-size:13px;border-top:1px dashed var(--bd);padding-top:2px;margin-top:2px">${snip(a,q)}</div>`).join('')+(m.length>3? `<div class="mu">و ${fa(m.length-3)} مورد دیگر…</div>`:''):''}</div>`).join('')+(l.length>V.lim? `<button class="b s" data-a="more">نمایش بیشتر (${fa(l.length-V.lim)})</button>`:'')||(V.q.trim()? '<p class="mu">عنوانی پیدا نشد. برای جستجو در متن مواد به «جستجوی پیشرفته» بروید.</p>':'')||'<p class="mu">موردی نیست. از فهرست ← تنظیمات ← افزودن، مقررات اضافه کنید.</p>');
}
/* normalised copies of every article, built once per document (keeps typing in the search box fast) */
const _ai=new Map();
function artIdx(d) {
  const arts=artsOf(d.text);
  let c=_ai.get(d.id);
  if(!c||c.arts!==arts) {
    c={ arts,n: new Array(arts.length),ns: new Array(arts.length) };
    _ai.set(d.id,c)
  }
  return c
}
function artHas(c,i,n,nn) {
  let h=c.n[i];
  if(h===undefined) h=c.n[i]=normFa(c.arts[i]);
  if(h.includes(n)) return true;
  let g=c.ns[i];
  if(g===undefined) g=c.ns[i]=nsp(h);
  return g.includes(nn)
}
const _qr=new Map();
const qreM=q => {
  let r=_qr.get(q);
  if(r===undefined) {
    r=qre(q);
    if(_qr.size>20) _qr.clear();
    _qr.set(q,r)
  }
  return r
};
/* extra parts of an article card (toolbar, translation, relations, note) are created only when a card is opened */
const cardExtra=(k,i,act) => `<div class="row tb" data-tb="${k}" style="display:${act? 'flex':'none'}">${IB('bm',k,S.bm[k]? 'bmf':'bm','نشانه‌گذاری')}${IB('tts',i,'spk','خواندن')}${IB('trn',k,'tr','ترجمه')}${IB('shr',i,'share','اشتراک')}${IB('rel',k,'rel','ارتباط با ماده‌ی دیگر')}${IB('nt',k,'note','یادداشت')}${IB('catt',k,'clip','پیوست فایل')}<span style="margin-right:auto">${IB('aedit',k,'edit','ویرایش ماده')}</span></div><div data-tr="${k}"></div><div data-rl="${k}">${relHtml(k)}</div><div data-np="${k}">${V.on[k]? noteBox(k):''}</div><div class="nv" data-nv="${k}" style="display:none"></div>`;
function ensureCard(ar) {
  if(!ar||ar.querySelector('.tb')) return;
  const t=ar.querySelector('.art-t');
  if(!t) return;
  const k=t.dataset.k;
  ar.insertAdjacentHTML('beforeend',cardExtra(k,idxOf(k),false))
}
function ensureKey(k) {
  const t=document.querySelector('.art-t[data-k="'+k+'"]');
  if(t) ensureCard(t.closest('.art'));
  return t
}
/* display only: which kind of heading a card starts with, so each kind gets its own colour */
const HEAD_KINDS=['جلد','کتاب','باب','فصل','مبحث','گفتار','قسمت','بخش'];
const headKind=a => {
  const line=String(a).split('\n')[0].replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g,'').replace(/ك/g,'ک').trim();
  if(line.length>90) return '';
  const i=HEAD_KINDS.findIndex(w => new RegExp('^'+w+'(?=$|[\\s\\d۰-۹٠-٩\\-–—:.)(/«»])').test(line));
  return i<0? '':' hd hk hk'+i
};
const introCard=(d,lrk) => {
  const t=introOf(d);
  if(!t) return '';
  const k=d.id+'_i',act=V.act===k,full=act||V.on[k]||(S.rel[k]||[]).length;
  return `<div class="art hd intro hk hki${BOOK.test(t)? ' bk':''}${act? ' act':''}${lrk===k? ' lr':''}"><div class="mk">${mkHtml(k)}</div><div class="art-t" data-k="${k}"><div style="white-space:pre-wrap;line-height:1.85">${esc(t).replace(/^(\s*)(مقدمه)(?![آ-ی\u200c])/,'$1<b>$2</b>')}</div></div>${full? cardExtra(k,-1,act):''}</div>`
};
function artsPart(d) {
  const q=V.ds.trim(),
    qs=q.length>=3,
    c=artIdx(d),
    arts=c.arts,
    lrk=S.lastDoc&&S.lastDoc.id===d.id? S.lastDoc.k:'',
    n=qs? normFa(q):'',
    nn=qs? nsp(n):'',
    rq=qs? qreM(q):null;
  let hits=0,out='';
  /* long documents: cards are put in groups, and the browser only draws the groups near the screen */
  let grp='',gn=0,gh=0;
  const flush=() => {
    if(!gn) return;
    out+=`<div class="ag" style="contain-intrinsic-size:auto ${Math.round(gh)}px">${grp}</div>`;
    grp='';
    gn=gh=0
  };
  const last=arts.length-1,
    big=arts.length>600,
    cpl=Math.max(10,Math.floor((innerWidth-72)/(S.zoom*.5))),
    lh=S.zoom*1.9;
  for(let i=0;i<arts.length;i++) {
    if(qs&&!artHas(c,i,n,nn)) continue;
    const a=arts[i],k=d.id+'_'+i;
    if(rq) {
      rq.lastIndex=0;
      let m;
      while((m=rq.exec(a))&&m[0]) hits++
    }
    const act=V.act===k,full=act||V.on[k]||(S.rel[k]||[]).length;
    const card=`<div class="art${act? ' act':''}${lrk===k? ' lr':''}${BOOK.test(a)? ' hd bk':(HD2.test(a)||i===last)? ' hd':''}${headKind(a)}${i===last&&!HD2.test(a)? ' lst':''}"><div class="mk">${mkHtml(k)}</div><div class="art-t" data-k="${k}"${big? ` style="--h:${Math.round(Math.max(1,Math.ceil(a.length/cpl))*lh)}px;contain-intrinsic-size:auto calc(var(--h)*var(--cr,1))"`:''}>${cardHtml(a,q)}</div>${d.atts&&d.atts.length&&cardAtts(k).length? cardAttHtml(k):''}${full? cardExtra(k,i,act):''}</div>`;
    if(!big) { out+=card; continue }
    grp+=card;
    /* estimated card: its text, padding and the gap below it */
    gh+=Math.max(1,Math.ceil(a.length/cpl))*lh+33;
    if(++gn===40) flush()
  }
  flush();
  return { html: (qs? '':introCard(d,lrk))+(out||'<p class="mu">ماده‌ای مطابق جستجو نیست</p>'),hits: hits,qs: qs }
}
function docView() {
  const d=find(V.doc);
  if(!d) return pageHead('','back');
  const r=artsPart(d);
  return `<div class="dochead"><div class="dtop"><button class="b s" data-a="back" data-tip="بازگشت" aria-label="بازگشت" style="height:36px;padding:0 10px;margin:0">${ic('back',16)}</button><div class="sbox">${ic('search',16)}<input id="dq" class="srch sm" placeholder="جستجو در این متن" value="${esc(V.ds)}"></div><span class="cnt" id="dcnt" style="white-space:nowrap">${r.qs? fa(r.hits)+' نتیجه':''}</span></div>
  <div class="card dc ttlcard doc-title-sticky" style="margin-top:2px"><div class="row nw" style="justify-content:space-between"><div data-a="dfeat" style="flex:1;min-width:0"><span class="tag">${esc(d.type)}</span><b class="ttlbig">${esc(d.title)}</b><div class="mu" style="line-height:1.5">${esc(meta(d))}</div></div></div>
  <div id="feat" style="display:${V.feat? 'block':'none'};border-top:1px dashed var(--bd);margin-top:5px;padding-top:4px">
  ${(d.links||[]).filter(x => safeUrl(x.u)).map(x => `<div><a href="${esc(safeUrl(x.u))}" target="_blank" rel="noopener" style="color:var(--pr)">${ic('link',14)} ${esc(x.t||x.u)}</a></div>`).join('')}
  ${(d.atts||[]).filter(a => a.k===undefined).map(a => `<div><a href="#" data-a="att" data-v="${a.id}" style="color:var(--pr)">${ic('clip',14)} ${esc(a.name)}</a></div>`).join('')}
  <div class="row nw" style="justify-content:space-between"><label style="display:flex;gap:6px;align-items:center;flex:1"><input type="checkbox" id="wn" style="width:auto;margin:0" ${V.wn? 'checked':''}> خروجی همراه با یادداشت‌ها</label><span class="row nw" style="gap:2px">${IB('pv','','printer','اشتراک و چاپ')}${IB('dedit',d.id,'edit','ویرایش')}</span></div></div></div></div>
  <div id="doctr" data-tr=""></div>
  <div id="arts" class="${artsOf(d.text).length>600? 'cv':''}" style="font-size:${S.zoom}px;margin-top:6px">${r.html}</div>
  <div id="zfab"><button class="b s ib" data-a="zi" aria-label="بزرگ‌کردن متن">${ic('plus')}</button><button class="b s ib" data-a="zo" aria-label="کوچک‌کردن متن">${ic('minus')}</button></div>`
}
/* typing in the in-document search box: only the article list is rebuilt, never the whole page */
let _dsT=0;
function docSearchSoon() {
  clearTimeout(_dsT);
  const d=dnow(),n=d? artsOf(d.text).length:0;
  _dsT=setTimeout(docSearchNow,400)
}
function docSearchNow() {
  const d=dnow(),box=$('#arts');
  if(!d||V.page!=='doc'||!box) return;
  V.act=null;
  V.on={};
  const r=artsPart(d);
  box.innerHTML=r.html;
  box.classList.toggle('cv',artsOf(d.text).length>600);
  syncZfab();
  const c=$('#dcnt');
  if(c) c.textContent=r.qs? fa(r.hits)+' نتیجه':'';
  V._nv=[]
}
