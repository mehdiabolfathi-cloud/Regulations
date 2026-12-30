/* ---------- reading position per document: article + distance from the top of the screen ---------- */
const posCards=() => document.querySelectorAll('#app .art-t[data-k]');
const posSnip=t => t.textContent.slice(0,60);
/* the cards to search for a line at height y: in a long document only those of the first group reaching below it */
function cardsFrom(y) {
  treeBuild();
  /* cards hidden in closed branches have no place on the screen */
  const seen=list => [...list].filter(e => !e.closest('.tz'));
  const g=seen(document.querySelectorAll('#app .ag'));
  if(!g.length) return seen(posCards());
  let lo=0,hi=g.length-1;
  while(lo<hi) {
    const m=(lo+hi)>>1;
    if(g[m].getBoundingClientRect().bottom>y) hi=m; else lo=m+1
  }
  return seen(g[lo].querySelectorAll('.art-t[data-k]'))
}
function capturePos() {
  if(V.page!=='doc'||!V.doc||V.ds) return;
  const c=cardsFrom(80);
  if(!c.length) return;
  let lo=0,hi=c.length-1;
  while(lo<hi) {
    const m=(lo+hi)>>1;
    if(c[m].closest('.art').getBoundingClientRect().bottom>80) hi=m; else lo=m+1
  }
  S.pos=S.pos||{};
  S.pos[V.doc]={
    k: c[lo].dataset.k,
    off: Math.round(c[lo].closest('.art').getBoundingClientRect().top),
    s: posSnip(c[lo])
  }
}
/* finds the saved article even if articles were added or removed before it */
function posTarget(p) {
  const c=[...posCards()],same=c.find(t => t.dataset.k===p.k);
  if(same&&posSnip(same)===p.s) return same;
  return c.find(t => posSnip(t)===p.s)||same
}
function restorePos(id) {
  const p=S.pos&&S.pos[id],t=p&&posTarget(p);
  if(!t) return false;
  if(!t.dataset.k.endsWith('_i')) reveal(t.dataset.k);
  settleCard(t.dataset.k,'top',p.off);
  const run=_settle;
  setTimeout(() => {
    /* not when the reader, or another jump, has taken over meanwhile */
    if(run!==_settle||V.page!=='doc'||V.doc!==id||V.act) return;
    const c=centerCard();
    if(c) {
      markLR(c);
      S.lastDoc=Object.assign({},S.lastDoc,{ id,k: c })
    }
  },750);
  return true
}
/* the app always opens on the home page. Only when the phone closed it while another app or site, opened
   from here, was in front, does it return to where the reader was */
function resumeAtStart() {
  const x=S.ext;
  delete S.ext;
  if(!x||Date.now()-x.at>=18e5) return;
  setTimeout(async () => {
    if(V.page!=='home'||V.q||getComputedStyle($('#modal')).display!=='none') return;
    if(!x.id) {
      if(['links','notes','marks','advsearch'].includes(x.page)) go(x.page);
      return
    }
    const d=find(x.id);
    if(!d) return;
    try { await ensureText(docsOfKeys([d.id,...relKeys()])) } catch(err) { return }
    V.ds='';
    V.feat=false;
    go('doc',{ doc: d.id });
    openCard(x.k);
    settleCard(x.k,'top',x.top)
  },100)
}
addEventListener('visibilitychange',() => { if(document.visibilityState==='hidden'&&booted&&V.page==='doc') saveLastRead() });
/* ---------- keep a card where it is on the screen while the page is changed ---------- */
const cardOf=k => (document.querySelector('.art-t[data-k="'+k+'"]')||document.querySelector('[data-ae="'+k+'"]'))?.closest('.art');
/* Forcing every card to be drawn (class rs) freezes the page for seconds when there are thousands of them,
   so it is only used for short documents; long ones are corrected step by step instead. */
const useRs=() => document.querySelectorAll('#app .art-t').length<=800;
/* In long documents far-away cards only have estimated heights, so the card is corrected for a short while,
   also after the estimates come back. A touch, wheel or key from the reader stops it at once. */
let _settle=0;
for(const t of ['touchstart','wheel','keydown','pointerdown']) addEventListener(t,() => _settle++,{ passive: true,capture: true });
function settleCard(k,edge,off) {
  const root=document.documentElement,id=++_settle,t0=performance.now();
  let n=0;
  if(useRs()) root.classList.add('rs');
  const step=() => {
    if(id!==_settle||V.page!=='doc') return root.classList.remove('rs');
    const c=cardOf(k);
    if(c) {
      const d=c.getBoundingClientRect()[edge]-off;
      if(Math.abs(d)>=.5) scrollBy(0,d)
    }
    if(++n===6) root.classList.remove('rs');
    if(performance.now()-t0<700) requestAnimationFrame(step); else root.classList.remove('rs')
  };
  step()
}
/* call before the change; the returned function puts the card back afterwards */
function holdCard(k) {
  const a=cardOf(k),y=scrollY;
  if(!a) return () => scrollTo(0,y);
  const r=a.getBoundingClientRect(),head=document.querySelector('.dochead'),
    /* in a long article whose top is off screen, the reader is near its bottom (where the buttons are) */
    edge=r.top<(head? head.getBoundingClientRect().bottom:0)? 'bottom':'top',off=r[edge];
  return () => {
    scrollTo(0,y);
    settleCard(k,edge,off)
  }
}
/* editing the whole document from the reading page: remember the place and come back to it */
function rememberReading(id) {
  const k=V.act||centerCard(),a=k&&cardOf(k);
  V.ret=a? { id,k,top: a.getBoundingClientRect().top,ds: V.ds }:{ id,k: '',top: 0,ds: V.ds }
}
function returnToReading() {
  const p=V.ret;
  V.ret=null;
  if(!p||!find(p.id)) return false;
  V.page='doc';
  V.doc=p.id;
  V.ds=p.ds;
  V.edit=null;
  V.act=null;
  ensureText(docsOfKeys([p.id,...relKeys()])).then(() => {
    render();
    if(p.k) {
      markLR(p.k);
      settleCard(p.k,'top',p.top)
    }
  });
  return true
}
/* ---------- translate / share: come back to the same article ---------- */
let _extLeft=false;
function openCard(k) {
  ensureKey(k);
  if(!k.endsWith('_i')) reveal(k);
  const a=cardOf(k),t=a&&a.querySelector('.tb');
  if(!a) return;
  a.classList.add('act');
  if(t) t.style.display='flex';
  V.act=k;
  markLR(k);
  syncZfab()
}
/* call just before another app or window is opened */
function leaveForApp() {
  _extLeft=false;
  /* links and searches can be opened from other pages too */
  if(V.page!=='doc'||!V.doc) {
    S.ext={ page: V.page,at: Date.now() };
    save(true);
    if(useIdb) persistNow();
    return
  }
  const k=V.act||V.selKey||centerCard(),a=k&&cardOf(k);
  if(!a) return;
  _extLeft=false;
  S.ext={ id: V.doc,k,top: Math.round(a.getBoundingClientRect().top),at: Date.now() };
  save(true);
  if(useIdb) persistNow()
}
function comeBack() {
  const e=S.ext;
  if(!e||(e.id&&(V.page!=='doc'||V.doc!==e.id))) return;
  delete S.ext;
  _extLeft=false;
  save(true);
  if(!e.id) return;
  openCard(e.k);
  settleCard(e.k,'top',e.top)
}
addEventListener('blur',() => { if(S.ext) _extLeft=true });
document.addEventListener('visibilitychange',() => {
  if(document.visibilityState==='hidden') { if(S.ext) _extLeft=true } else if(_extLeft) comeBack()
});
for(const t of ['focus','pageshow']) addEventListener(t,() => { if(_extLeft) comeBack() });
/* once the reader touches the page again, the remembered article is no longer needed */
for(const t of ['touchstart','wheel']) addEventListener(t,() => {
  if(S.ext) {
    delete S.ext;
    _extLeft=false
  }
},{ passive: true });
/* other ways of leaving for another site or window: web links, attachments, web search */
document.addEventListener('click',ev => {
  if(ev.target.closest('a[target="_blank"],[data-a="att"],[data-a="gg"],[data-a="site"]')) leaveForApp()
},true);
