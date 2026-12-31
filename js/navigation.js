/* ---------- navigation ---------- */
function leaveSettings(next) {
  if(next!=='marks') {
    V.mcat='';
    V.mselected=[];
    V.msel=false;
    V.mdd=false;
    V.msd=false;
    V.mq=''
  }
  if(V.page==='settings'&&next!=='settings') {
    V.sa='';
    V.sb='';
    V.dq=''
  }
}
function centerCard() {
  const z=$('#zfab'),zr=z? z.getBoundingClientRect():null,y0=zr&&zr.height? zr.top+zr.height/2:innerHeight/2;
  /* the card that covers most of the zoom buttons' height; a gap between cards no longer picks the one above */
  const half=zr&&zr.height? zr.height/2:24,hits=new Map();
  for(let y=y0-half;y<=y0+half;y+=4) {
    const t=document.elementFromPoint(innerWidth/2,y)?.closest('.art')?.querySelector('.art-t[data-k]');
    if(t) hits.set(t.dataset.k,(hits.get(t.dataset.k)||0)+1)
  }
  if(hits.size) return [...hits].sort((a,b) => b[1]-a[1])[0][0];
  for(const dy of [24,-24,48,-48]) {
    const e=document.elementFromPoint(innerWidth/2,y0+dy),a=e&&e.closest&&e.closest('.art');
    if(a) {
      const t=a.querySelector('.art-t');
      if(t&&t.dataset.k) return t.dataset.k
    }
  }
  return topCard()
}
function saveLastRead(keep) {
  if(V.page==='doc'&&V.doc) {
    const o=S.lastDoc,k=keep? (o&&o.id===V.doc? o.k:''):centerCard();
    if(!keep) capturePos();
    S.lastDoc={ id: V.doc,sy: scrollY,at: Date.now(),k };
    save(true)
  }
}
let lastReadTimer=0;
addEventListener('scroll',() => {  
if(V.page==='doc'&&V.doc) {
    clearTimeout(lastReadTimer);
    lastReadTimer=setTimeout(saveLastRead,450)
  }
},{ passive: true });
function go(p,o={}) {
  if(p==='notes'&&V.page!=='doc') V.nd='';
  armBack();
  V.ret=null;
  if(V.page==='doc') saveLastRead();
  V.st.push({ p: V.page,doc: V.doc,sy: scrollY,pos: V.page==='doc'&&S.pos? S.pos[V.doc]:null });
  leaveSettings(p);
  V.page=p;
  if(o.doc) V.doc=o.doc;
  V.edit=null;
  V.menu=false;
  V.act=null;
  renderMenu();
  render();
  if(!(p==='doc'&&!V.ds&&restorePos(V.doc))) scrollRestore(o.resumeScroll||0);
  saveLastRead(true)
}
function goBack() {
  /* load first, so the scroll position can be restored right after drawing */
  const t=V.st[V.st.length-1],need=textNeeds(t? t.p:'home',t&&t.doc||V.doc).filter(d => !hasText(d));
  if(need.length) {
    ensureText(need).then(goBack,() => toast('خواندن متن مقرره ناموفق بود'));
    return
  }
  saveLastRead();
  const x=V.st.pop();
  const nx=x? x.p:'home';
  leaveSettings(nx);
  V.page=nx;
  if(x&&x.doc) V.doc=x.doc;
  V.edit=null;
  V.menu=false;
  V.act=null;
  if(V.page!=='doc') V.ds='';
  renderMenu();
  render();
  if(x&&V.page==='doc'&&x.pos&&!V.ds) {
    S.pos[x.doc]=x.pos;
    restorePos(x.doc)
  } else scrollRestore(x? x.sy:0);
  saveLastRead(true)
}
/* ---------- the phone's back button / gesture ----------
   Pages are changed only with the app's own buttons and menus. One "guard" history entry is kept in front of
   the app: a back press leaves it, at most closes an open menu or window, and steps forward onto it again.
   It is added only on a real tap, because Chrome ignores history entries added without one. */
const onGuard=() => !!(history.state&&history.state.guard);
/* first layer: on Android Chrome a CloseWatcher receives the back press itself, so no page is left at all.
   One may be made without a tap, and a new one is made each time it has been used. */
let _cw=null;
function watchBack() {
  if(_cw||!window.CloseWatcher||V.leaving||exitOpen()) return;
  try {
    _cw=new CloseWatcher();
    _cw.onclose=() => {
      _cw=null;
      closeOverlay();
      setTimeout(watchBack,0)
    }
  } catch(e) { _cw=null }
}
function unwatchBack() {
  if(_cw) _cw.destroy();
  _cw=null
}
/* second layer, for browsers without it: the guard history entry */
function armBack() {
  watchBack();
  if(onGuard()||V.leaving||V.rewind||exitOpen()) return;
  try { history.pushState({ guard: 1 },'') } catch(e) { }
}
/* both phases, so that a handler which stops the event cannot leave the app unguarded */
for(const t of ['pointerup','click','keydown']) {
  addEventListener(t,armBack,true);
  addEventListener(t,armBack)
}
addEventListener('pageshow',watchBack);
/* closes the top-most menu or window, if any */
function closeOverlay() {
  const shown=id => { const e=document.getElementById(id); return e&&getComputedStyle(e).display!=='none'? e:null };
  const m=shown('modal');
  if(m) {
    const no=m.querySelector('#mno');
    if(no) no.click(); else m.style.display='none';
    return true
  }
  if(bigClose()) return true;
  const box=document.getElementById('partsbox');
  if(box) { box.remove(); return true }
  const pv=shown('pv');
  if(pv) { pv.style.display='none'; return true }
  if(V.menu) {
    V.menu=false;
    renderMenu();
    return true
  }
  return false
}
addEventListener('popstate',() => {
  if(V.rewind) {
    V.rewind=false;
    return
  }
  if(V.leaving) {
    if(V.leaveStep===1) {
      V.leaveStep=2;
      finishLeave()
    }
    return
  }
  if(exitOpen()) {
    leaveApp();
    return
  }
  if(onGuard()) return;
  closeOverlay();
  try { history.forward() } catch(e) { }
});
const LOGO2='<span class="lg lg-m" aria-hidden="true"></span>';
function renderMenu() {
  const m=$('#menu');
  m.style.display=V.menu? 'block':'none';
  if(!V.menu) return;
  const nt=THEMES.find(x => x[0]===nextTheme()),
    it=(v,i,t) => `<button class="mi" data-a="m" data-v="${v}">${ic(i,20)} ${t}</button>`;
  m.innerHTML=`<div class="pn" data-a="noop"><div class="mh"><b class="mttl">قوانین و مقررات من</b>${LOGO2}</div>${it('home','home','خانه')}${S.lastDoc&&find(S.lastDoc.id)? it('lastread','history','آخرین مطالعه'):''}${it('advsearch','search','جستجوی پیشرفته')}${it('marks','bm','نشانه‌ها')}${it('notes','note','یادداشت‌ها')}${it('links','link','پیوندها')}${it('settings','gear','تنظیمات')}${it('theme',nt[2],'حالت '+nt[1])}${it('backup','info','اطلاعات برنامه')}${it('exit','exit','خروج از برنامه')}<div class="menu-ver">نسخه ${fa(APP_VERSION)}</div></div>`
}
