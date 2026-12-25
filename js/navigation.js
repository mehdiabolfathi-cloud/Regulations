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
  for(const dy of [0,-24,24,-48,48]) {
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
  V.ret=null;
  if(V.page==='doc') saveLastRead();
  V.st.push({ p: V.page,doc: V.doc,sy: scrollY,pos: V.page==='doc'&&S.pos? S.pos[V.doc]:null });
  try { history.pushState({ n: V.st.length },'') } catch(e) { V.hs=false }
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
let exitBackArmed=false,exitBackTimer=null;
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
  if(V.page==='settings'&&V.edit) {
    try { history.pushState({ n: V.st.length },'') } catch(e) { }
    leave();
    return
  }
  if(!V.st.length) {
    showExit();
    return
  }
  goBack()
});
const LOGO2='<span class="lg lg-m" aria-hidden="true"></span>';
function renderMenu() {
  const m=$('#menu');
  m.style.display=V.menu? 'block':'none';
  if(!V.menu) return;
  const nt=THEMES.find(x => x[0]===nextTheme()),
    it=(v,i,t) => `<button class="mi" data-a="m" data-v="${v}">${ic(i,20)} ${t}</button>`;
  m.innerHTML=`<div class="pn" data-a="noop"><div class="mh"><button class="b s ib" data-a="mclose" title="بستن فهرست">${ic('menu',20)}</button>${LOGO2}</div>${it('home','home','خانه')}${S.lastDoc&&find(S.lastDoc.id)? it('lastread','history','آخرین مطالعه'):''}${it('advsearch','search','جستجوی پیشرفته')}${it('marks','bm','نشانه‌ها')}${it('notes','note','یادداشت‌ها')}${it('links','link','پیوندها')}${it('settings','gear','تنظیمات')}${it('theme',nt[2],'حالت '+nt[1])}${it('backup','cloud','پشتیبان‌گیری')}${it('exit','exit','خروج از برنامه')}<div class="menu-ver">نسخه ۲.۲۰.۱</div></div>`
}
