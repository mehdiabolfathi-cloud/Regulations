/* ---------- translate / copy / share ---------- */
async function copyTxt(t) {
  try {
    if(navigator.clipboard&&window.isSecureContext) {
      await navigator.clipboard.writeText(t);
      return true
    }
  } catch(e) { }
  try {
    const x=document.createElement('textarea');
    x.value=t;
    x.setAttribute('readonly','');
    x.style.cssText='position:fixed;top:0;left:0;width:2px;height:2px;padding:0;border:0;opacity:0;font-size:16px';
    document.body.appendChild(x);
    x.focus({ preventScroll: true });
    x.select();
    x.setSelectionRange(0,x.value.length);
    const ok=document.execCommand('copy');
    x.remove();
    return !!ok
  } catch(e) { return false }
}

async function gtr(text,tl) {
  const ch=[];
  let cur='';
  for(const l of text.split('\n')) {
    if((cur+l).length>3500) {
      ch.push(cur);
      cur=''
    }
    cur+=l+'\n'
  }
  if(cur.trim()) ch.push(cur);
  let out='';
  for(const c of ch) {
    const u='https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl='+encodeURIComponent(tl)+'&dt=t&q='+encodeURIComponent(c);
    const r=await fetch(u,{ method: 'GET',mode: 'cors',cache: 'no-store' });
    if(!r.ok) throw new Error('HTTP '+r.status);
    const j=await r.json();
    if(!Array.isArray(j[0])) throw new Error('پاسخ ترجمه معتبر نیست');
    out+=j[0].map(x => x[0]||'').join('')
  }
  return out.trim()
}
async function trApp(text) {
  const t=String(text||'').trim();
  if(!t) {
    toast('متنی برای ترجمه وجود ندارد');
    return
  }
  if(!S.trOk) {
    askN('برای ترجمه، متن انتخاب‌شده برای سرویس Google Translate ارسال می‌شود (نشانی صفحه‌ی ترجمه شامل خود متن است). ادامه می‌دهید؟',[['ادامه',() => {
      S.trOk=1;
      save(true);
      trApp(t)
    },'g'],['انصراف',null,'s']]);
    return
  }
  leaveForApp();
  const ok=await copyTxt(t),
    cut=t.slice(0,1000),
    web='https://translate.google.com/?sl=fa&tl=en&text='+encodeURIComponent(cut)+'&op=translate',
    ua=navigator.userAgent;
  toast(ok? (t.length>cut.length? 'متن کپی شد؛ بخش اول ترجمه می‌شود و برای ادامه می‌توانید متن کپی‌شده را بچسبانید':'متن کپی شد و در نسخه وب Google Translate باز می‌شود'):'کپی خودکار ممکن نشد؛ نسخه وب باز می‌شود');
  if(/Android/i.test(ua)&&/Chrome\//.test(ua)&&!/(EdgA|SamsungBrowser|OPR|Vivaldi|YaBrowser|UCBrowser|; wv\))/.test(ua))
    location.href='intent://'+web.slice(8)+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent('https://translate.google.com/?sl=fa&tl=en&op=translate')+';end';
  else
    window.open(web,'_blank','noopener')
}

async function shareText(t,title) {
  leaveForApp();
  if(navigator.share) {
    try {
      await navigator.share({ title,text: t });
      return comeBack()
    } catch(e) { if(e&&e.name==='AbortError') return comeBack() }
  }
  await copyTxt(t);
  comeBack();
  toast('اشتراک‌گذاری در این مرورگر در دسترس نبود؛ متن کپی شد')
}
async function doTr(key,text) {
  V.ts[key]=text;
  ensureKey(key);
  const b=document.querySelector('[data-tr="'+key+'"]');
  if(!b) return;
  const head=`<div class="row nw"><button class="fl" style="width:auto" data-a="picklang">${LANGS[S.tl]||'انگلیسی'}　⌄</button><span style="flex:1"></span>${IB('trapp',key,'tr','باز کردن در برنامه‌ی Google Translate')}${IB('trx','','x','بستن')}</div>`;
  b.innerHTML='<div class="np">'+head+'<div class="mu">در حال ترجمه…</div></div>';
  try {
    const o=await gtr(text,S.tl||'en');
    V.tout=V.tout||{};
    V.tout[key]=o;
    b.innerHTML=`<div class="np">${head}<div class="sl" dir="auto" style="white-space:pre-wrap;font-size:.92em">${esc(o)}</div></div>`
  }
  catch(e) {
    if(V.tout) delete V.tout[key];
    b.innerHTML=`<div class="np">${head}<div class="mu">ترجمهٔ مستقیم در این محیط در دسترس نیست. برای انتقال متن به برنامهٔ Google Translate، آیکون ترجمهٔ کنار زبان را لمس کنید؛ متن ابتدا در کلیپ‌بورد قرار می‌گیرد.</div></div>`
  }
}

const mAdd=(ks,ids) => ks.forEach(k => { S.bmcat[k]=[...new Set([...catsOf(k),...ids])] });
const mOut=(ks,id) => ks.forEach(k => {
  const r=catsOf(k).filter(x => x!==id);
  if(r.length) S.bmcat[k]=r; else delete S.bmcat[k]
});
const mDel=ks => ks.forEach(k => {
  delete S.bm[k];
  delete S.bmcat[k]
});
function mDone(msg) {
  V.mselected=[];
  V.msel=false;
  save();
  render();
  if(msg) toast(msg)
}
function mNeed() {
  if(!V.msel) {
    V.msel=true;
    render();
    toast('نشانه‌ها را تیک بزنید، سپس دوباره همین دکمه را بزنید');
    return false
  }
  if(!V.mselected.length) {
    toast('دست‌کم یک نشانه را تیک بزنید');
    return false
  }
  return true
}
function pickCats(ex) {
  const list=S.mcats.filter(c => !(ex&&c.id===V.mcat));
  if(!list.length) {
    toast('دسته‌بندی دیگری برای انتخاب وجود ندارد؛ ابتدا یک دسته‌بندی بسازید');
    return
  }
  const m=$('#modal');
  m.innerHTML=`<div class="card"><b>${ex? 'افزودن به دسته‌بندی‌های دیگر':'انتقال به دسته‌بندی'}</b><div class="sbox" style="margin:6px 0">${ic('search',16)}<input id="mpk" class="srch sm" placeholder="جستجوی دسته‌بندی" autocomplete="off"></div><div class="picklist">${list.map(c => `<label class="pickopt" data-n="${esc(c.name)}" style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-mpk="${c.id}" style="width:auto;margin:0"><span style="flex:1">${esc(c.name)}</span></label>`).join('')}</div><div class="dact"><button class="b g" data-a="mpkok">تأیید</button><button class="b s" data-a="mcancelm">انصراف</button></div></div>`;
  m.style.display='flex'
}
/* anchored option popover: sits just under (or above) the control that opened it */
function openPop(t,items) {
  const m=$('#modal');
  m.innerHTML=`<div class="card popc" role="listbox">${items.map(o => `<button class="po ${o.on? 'on':''}" data-a="${o.a}" data-v="${esc(o.v)}"${o.st? ` style="${o.st}"`:''}><span>${o.t}</span>${o.on? '<i>✓</i>':''}</button>`).join('')}</div>`;
  m.style.display='flex';
  const c=m.firstElementChild,
    r=(t&&t.getBoundingClientRect)? t.getBoundingClientRect():{ left: 10,right: innerWidth-10,top: innerHeight/2,bottom: innerHeight/2,width: 240 },
    vw=innerWidth,
    vh=innerHeight,
    w=Math.min(Math.max(r.width,190),vw-20);
  c.style.setProperty('width',w+'px','important');
  c.style.maxHeight=Math.min(Math.round(vh*.62),390)+'px';
  c.style.left=Math.round(Math.min(Math.max(10,r.right-w),vw-w-10))+'px';
  const h=c.offsetHeight,below=vh-r.bottom-12,above=r.top-12;
  let top=(below>=h||below>=above)? r.bottom+6:r.top-6-h;
  c.style.top=Math.round(Math.max(10,Math.min(top,vh-h-10)))+'px';
  m.onclick=ev => { if(ev.target===m&&m.querySelector('.popc')) m.style.display='none' }
}
function ask(msg,fn,fields,ok,onNo) {
  const m=$('#modal');
  m.innerHTML=`<div class="card"><div class="dmsg">${esc(msg)}</div>${(fields||[]).map(f => `<input class="mf" placeholder="${esc(f.p||'')}" value="${esc(f.v||'')}">`).join('')}<div class="dact"><button class="b" id="mok">${ok||'تأیید'}</button><button class="b s" id="mno">انصراف</button></div></div>`;
  m.style.display='flex';
  $('#mno').onclick=() => {
    m.style.display='none';
    if(onNo) onNo()
  };
  $('#mok').onclick=() => {
    const v=[...m.querySelectorAll('.mf')].map(x => x.value.trim());
    m.style.display='none';
    fn(v)
  }
}
function askN(msg,btns,compact) {
  const m=$('#modal');
  m.innerHTML=`<div class="card${compact? ' cmp':''}"><div class="dmsg">${esc(msg)}</div><div class="dact">${btns.map((b,i) => `<button class="b ${b[2]||'s'}" id="mb${i}">${b[0]}</button>`).join('')}</div></div>`;
  m.style.display='flex';
  btns.forEach((b,i) => $('#mb'+i).onclick=() => {
    m.style.display='none';
    if(b[1]) b[1]()
  })
}
const cs=fn => ask('آیا از ذخیره کردن این عملیات اطمینان دارید؟',fn,null,'بله');
