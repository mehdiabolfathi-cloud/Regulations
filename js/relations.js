/* ---------- relations ---------- */
function refRel(k){ensureKey(k);const e=document.querySelector('[data-rl="'+k+'"]');if(e)e.innerHTML=relHtml(k);refMk(k)}
const mkHtml=k=>(S.bm[k]?ic('bmf',14):'')+((S.rel[k]||[]).length?ic('rel',14):'')+((S.notes[k]||'').trim()?ic('note',14):'');
function refMk(k){const t=document.querySelector('.art-t[data-k="'+k+'"]'),m=t&&t.closest('.art').querySelector('.mk');if(m)m.innerHTML=mkHtml(k)}
function relResultsHtml(){const q=V.rq.trim();if(!q)return'';
 const res=S.docs.filter(x=>searchHas(x.title,q));
 return res.length?res.map(x=>`<button data-a="rlpick" data-v="${x.id}">${esc(x.title)}</button>`).join(''):'<p class="mu" style="padding:6px">موردی پیدا نشد</p>'}
const relFind=(d,n)=>artsOf(d.text).findIndex(a=>{const m=nrm(a).match(/^\s*ماده\s*(\d+)/);return m&&+m[1]===+n});
function relPrevHtml(){const d=find(V.rPick);if(!d)return'';const n=nrm(V.rn||'').replace(/\D/g,'');if(!n)return'<div class="mu">شماره ماده را بنویسید (خالی بماند = کل مقرره)</div>';const i=relFind(d,n);return i<0?'<div class="mu">ماده‌ای با این شماره پیدا نشد</div>':`<div class="np" style="white-space:pre-wrap;max-height:150px;overflow:auto">${esc(artsOf(d.text)[i])}</div>`}
function relPickHtml(){if(!V.rPick)return'';const d=find(V.rPick);if(!d)return'';
 return `<div class="rln" style="margin-top:6px">${esc(d.title)}</div><div class="mu">جستجوی ماده</div><input id="rl_n" inputmode="numeric" placeholder="شماره ماده" value="${esc(V.rn||'')}"><div id="rl_prev">${relPrevHtml()}</div><div class="row" style="justify-content:flex-end"><button class="b g" data-a="rladd">ثبت ارتباط</button></div>`}
function showRel(){const m=$('#modal');
 m.innerHTML=`<div class="card" style="max-height:85vh;overflow:auto"><b>ایجاد ارتباط با ماده‌ی دیگر</b>
 <div class="mu">جستجو عنوان</div><input id="rl_q" value="${esc(V.rq)}">
 <div id="rl_res" class="rres">${relResultsHtml()}</div>
 <div id="rl_pick">${relPickHtml()}</div>
 <div class="mu" style="margin-top:6px">ارتباط‌های ثبت‌شده</div>
 ${(S.rel[V.rk]||[]).map(x=>{const r=rlabel(x);return r?`<div class="row nw lr"><span class="rln" style="flex:1">${esc(r.t)}</span>${IB('rlrm',x,'x','حذف ارتباط')}</div>`:''}).join('')||'<p class="mu">هنوز ارتباطی ثبت نشده</p>'}
 <div class="dact"><button class="b s" data-a="rlclose">بستن</button></div></div>`;m.style.display='flex'}
