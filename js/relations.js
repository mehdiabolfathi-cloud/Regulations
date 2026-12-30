/* ---------- relations ---------- */
function refRel(k) {
  ensureKey(k);
  const e=document.querySelector('[data-rl="'+k+'"]');
  if(e) e.innerHTML=relHtml(k);
  refMk(k)
}
const mkHtml=k => (S.bm[k]? ic('bmf',14):'')+((S.rel[k]||[]).length? ic('rel',14):'')+((S.notes[k]||'').trim()? ic('note',14):'')+(cardAtts(k).length? ic('clip',14):'');
function refMk(k) {
  const t=document.querySelector('.art-t[data-k="'+k+'"]'),m=t&&t.closest('.art').querySelector('.mk');
  if(m) m.innerHTML=mkHtml(k)
}
function relResultsHtml() {
  const q=V.rq.trim();
  if(!q) return '';
  const res=S.docs.filter(x => searchHas(x.title,q));
  return res.length? res.map(x => `<button data-a="rlpick" data-v="${x.id}">${esc(x.title)}</button>`).join(''):'<p class="mu" style="padding:6px">موردی پیدا نشد</p>'
}
/* every article with this number: «ماده ۵», «ماده ۵ مکرر», … */
const relMatches=(d,n) => artsOf(d.text).reduce((o,a,i) => {
  const m=nrm(a).match(/^\s*(?:ماده|اصل)\s*(\d+)/);
  if(m&&+m[1]===+n) o.push(i);
  return o
},[]);
/* a short name for a card: «ماده ۵ مکرر», «اصل دوم», «۱-۱», «الف», or its first words */
const relHead=a => {
  const t=String(a).replace(/^[\s\u200b-\u200f\ufeff]+/,''),
    m=t.match(/^(?:ماده|اصل|تبصره)\s*[\d۰-۹]+(?:[\s\u200c]*(?:مکرر|الحاقی)(?:[\s\u200c]*[\d۰-۹]+)?)?|^اصل\s+[^\s\-–—:.]+|^[\d۰-۹]+(?:[\-.–][\d۰-۹]+)*(?=[\s\-–—.):ـ])|^(?:الف|[بپتثجچحخدذرزس])(?=\s*[\-–—)ـ])/);
  return m? m[0].trim():t.split(/\s+/).slice(0,5).join(' ')
};
/* the cards that fit what was typed; every card when nothing was typed */
function relList(d) {
  const q=String(V.rn||'').trim(),all=artsOf(d.text).map((a,i) => ({ i,a }));
  if(introOf(d)) all.unshift({ i: 'i',a: introOf(d) });
  if(!q) return all;
  if(/^\d+$/.test(nrm(q))) {
    const n=relMatches(d,nrm(q));
    if(n.length) return all.filter(x => n.includes(x.i))
  }
  return all.filter(x => searchHas(x.a,q))
}
/* the chosen card; a typed article number alone also chooses its article */
function relFind(d) {
  if(V.rv!=null) return V.rv;
  const n=nrm(String(V.rn||'').trim());
  if(!/^\d+$/.test(n)) return null;
  const l=relMatches(d,n),plain=l.find(i => !/مکرر|الحاقی/.test(relHead(artsOf(d.text)[i])));
  return plain!==undefined? plain:l.length? l[0]:null
}
function relPrevHtml() {
  const d=find(V.rPick);
  if(!d) return '';
  const l=relList(d),sel=relFind(d),text=a => a.replace(/\s+/g,' ').slice(0,70);
  return (l.length? `<div class="rres">${l.slice(0,60).map(x => `<button data-a="rlvar" data-v="${x.i}" class="${x.i===sel? 'on':''}">${esc(text(x.a))}</button>`).join('')}</div>`:'<div class="mu">کارتی پیدا نشد</div>')+
    (l.length>60? `<div class="mu">${fa(l.length-60)} کارت دیگر؛ برای محدود کردن، جستجو کنید</div>`:'')+
    (sel!=null? `<div class="np" style="white-space:pre-wrap;max-height:120px;overflow:auto">${esc(sel==='i'? introOf(d):artsOf(d.text)[sel])}</div>`:'<div class="mu">کارتی انتخاب نشده = ارتباط با کل مقرره</div>')
}
function relPickHtml() {
  if(!V.rPick) return '';
  const d=find(V.rPick);
  if(!d) return '';
  return `<div class="rln" style="margin-top:6px">${esc(d.title)}</div><div class="mu">جستجو یا انتخاب کارت</div><input id="rl_n" placeholder="شماره یا بخشی از متن" value="${esc(V.rn||'')}"><div id="rl_prev">${relPrevHtml()}</div><div class="row" style="justify-content:flex-end"><button class="b g" data-a="rladd">ثبت ارتباط</button></div>`
}
function showRel() {
  const m=$('#modal');
  m.innerHTML=`<div class="card" style="max-height:85vh;overflow:auto"><b>ایجاد ارتباط با ماده‌ی دیگر</b>
 <div class="mu">جستجو عنوان</div><input id="rl_q" value="${esc(V.rq)}">
 <div id="rl_res" class="rres">${relResultsHtml()}</div>
 <div id="rl_pick">${relPickHtml()}</div>
 <div class="mu" style="margin-top:6px">ارتباط‌های ثبت‌شده</div>
 ${(S.rel[V.rk]||[]).map(x => {
    const r=rlabel(x);
    return r? `<div class="row nw lr"><span class="rln" style="flex:1">${esc(r.t)}</span>${IB('rlrm',x,'x','حذف ارتباط')}</div>`:''
  }).join('')||'<p class="mu">هنوز ارتباطی ثبت نشده</p>'}
 <div class="dact"><button class="b s" data-a="rlclose">بستن</button></div></div>`;
  m.style.display='flex'
}
