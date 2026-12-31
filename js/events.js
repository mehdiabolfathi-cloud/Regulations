
let tipTimer=null,tipHideTimer=null,tipTarget=null;
/* hide every visible hint (also the one from an earlier long-press) and drop focus so :focus-visible cannot keep it on screen */
function hideTip() {
  clearTimeout(tipTimer);
  clearTimeout(tipHideTimer);
  document.querySelectorAll('.tip-on').forEach(e => {
    e.classList.remove('tip-on');
    if(e.blur) e.blur()
  });
  tipTarget=null
}
document.addEventListener('pointerdown',ev => {
  hideTip();
  const el=ev.target.closest('[data-tip]');
  if(!el) return;
  tipTarget=el;
  tipTimer=setTimeout(() => {    
if(tipTarget===el) {
      el.classList.add('tip-on');
      tipHideTimer=setTimeout(hideTip,2500)
    }  
},380)
});
const clearTip=() => {
  clearTimeout(tipTimer);
  if(tipTarget&&tipTarget.classList.contains('tip-on')) {
    clearTimeout(tipHideTimer);
    tipHideTimer=setTimeout(hideTip,1100)
  } else
    tipTarget=null
};
addEventListener('scroll',() => { if(document.querySelector('.tip-on')) hideTip() },{ passive: true });
document.addEventListener('visibilitychange',hideTip);
document.addEventListener('pointerup',clearTip);
document.addEventListener('pointercancel',clearTip);
document.addEventListener('pointerleave',clearTip);
document.addEventListener('touchmove',ev => { if(ev.touches&&ev.touches.length>1) ev.preventDefault() },{ passive: false });
document.addEventListener('gesturestart',ev => ev.preventDefault(),{ passive: false });
document.addEventListener('click',async ev => {
  const tg=ev.target,at=tg.closest('.art-t');
  {
    const ar=tg.closest('.art'),np=ar&&ar.querySelector('[data-np]');
    closeNotes(np&&!tg.closest('#modal')? np.dataset.np:null)
  }
  if(at&&!tg.closest('a')) {
    const sl=getSelection();
    if(sl&&!sl.isCollapsed) return;
    const k=at.dataset.k,same=V.act===k;
    document.querySelectorAll('.art.act').forEach(e => {
      e.classList.remove('act');
      const tb0=e.querySelector('.tb');
      if(tb0) tb0.style.display='none'
    });
    if(V.feat) {
      V.feat=false;
      const fe=$('#feat');
      if(fe) fe.style.display='none'
    }
    V.act=same? null:k;
    closeNotes(same? null:k);
    if(!same) {
      S.lastDoc=Object.assign({},S.lastDoc,{ id: V.doc,k,at: Date.now() });
      markLR(k);
      save(true)
    }
    if(!same) {
      const a=at.closest('.art');
      ensureCard(a);
      a.classList.add('act');
      a.querySelector('.tb').style.display='flex'
    }
    syncZfab();
    return
  }
  const t=tg.closest('[data-a]');
  if(!t) return;
  if(t.tagName==='A') ev.preventDefault();
  const f=H[t.dataset.a];
  if(f) {
    if(S.docs.some(d => !hasText(d))&&!(await loadForAction(t.dataset.a,t.dataset.v))) return;
    await f(t.dataset.v,t)
  }
});
const _deb={},SRCK={ q: 'q',dq: 'ds',sq: 'dq',nq: 'nq',mq: 'mq',smq: 'smq' };
function rerenderKeep(id,ms=140) {
  clearTimeout(_deb[id]);
  _deb[id]=setTimeout(() => {
    const el=$('#'+id);
    if(!el) return;
    const p=el.selectionStart;
    render();
    const n=$('#'+id);
    if(n) {
      n.focus();
      try { n.setSelectionRange(p,p) } catch(e) { }
    }
  },ms)
}
document.addEventListener('click',ev => {
  if((V.mdd||V.msd)&&!ev.composedPath().some(n => n.classList&&n.classList.contains('ddw'))) {
    V.mdd=false;
    V.msd=false;
    render()
  }
});
document.addEventListener('compositionend',ev => {
  const t=ev.target;
  if(t&&t.id==='dq') {
    V.ds=t.value;
    docSearchSoon();
    return
  }
  if(t&&SRCK[t.id]) {
    V[SRCK[t.id]]=t.value;
    rerenderKeep(t.id,t.id==='q'||t.id==='nq'? 400:0)
  }
});
/* Enter = search right now (and close the keyboard) */
document.addEventListener('keydown',ev => {
  if(ev.key!=='Enter'||ev.isComposing) return;
  const t=ev.target,id=t&&t.id;
  if(id==='dq') {
    ev.preventDefault();
    clearTimeout(_dsT);
    V.ds=t.value;
    docSearchNow();
    t.blur()
  } else if(id==='q'||id==='nq') {
    ev.preventDefault();
    V[id]=t.value;
    rerenderKeep(id,0);
    setTimeout(() => {
      const n=$('#'+id);
      if(n) n.blur()
    },40)
  }
});
document.addEventListener('input',ev => {
  const t=ev.target;
  if(t.dataset.dig) {
    const v=nrm(t.value).replace(/\D/g,'').slice(0,+t.dataset.dig);
    if(t.value!==v) t.value=v
  }
  else if(t.id==='dq') {
    V.ds=t.value;
    if(!ev.isComposing) docSearchSoon()
  }
  else if(t.id==='sq'||t.id==='q') {
    if(t.id==='sq') V.dq=t.value; else V.q=t.value;
    if(!ev.isComposing) rerenderKeep(t.id,t.id==='q'? 400:140)
  }
  else if(['aq_t','aq_n','aq_src'].includes(t.id)) {
    const k={ aq_t: 't',aq_n: 'n',aq_src: 'src' }[t.id];
    V.aq[k]=t.value
  }
  else if(t.id==='rl_q') {
    V.rq=t.value;
    const p=t.selectionStart;
    const el=$('#rl_res');
    if(el) el.innerHTML=relResultsHtml();
    const n=$('#rl_q');
    n.focus();
    n.setSelectionRange(p,p)
  }
  else if(t.id==='rl_n') {
    V.rn=t.value;
    V.rv=null;
    const pv=$('#rl_prev');
    if(pv) pv.innerHTML=relPrevHtml()
  }
  else if(t.id==='nq') {
    V.nq=t.value;
    if(!ev.isComposing) rerenderKeep('nq',400)
  }
  else if(t.id==='mq') {
    V.mq=t.value;
    if(!ev.isComposing) rerenderKeep('mq')
  }
  else if(t.id==='smq') {
    V.smq=t.value;
    if(!ev.isComposing) rerenderKeep('smq')
  }
  else if(t.id==='mpk'||t.id==='mpq') {
    const q=t.value.trim();
    t.closest('.card').querySelectorAll('label.pickopt[data-n]').forEach(r => { r.style.display=(!q||searchHas(r.dataset.n,q))? 'flex':'none' })
  }
  else if(t.dataset.nk) {
    (V.dr=V.dr||{})[t.dataset.nk]=t.value;
    const L=document.querySelector('[data-nl="'+t.dataset.nk+'"]');
    if(L) L.innerHTML=linksHtml(t.value)
  }
  else if(t.id==='g') t.onkeydown=e => { if(e.key==='Enter') H.gg() }
});
document.addEventListener('change',ev => {
  const t=ev.target;
  if(t.id==='cf') {
    V.cat=t.value;
    render()
  }
  else if(t.id==='f_ty') {
    grab();
    if(V.edit) {
      V.edit.type=t.value;
      render()
    }
  }
  else if(t.dataset.atype!==undefined) {
    const v=t.dataset.atype;
    V.aq.types=t.checked? [...new Set([...V.aq.types,v])]:V.aq.types.filter(x => x!==v)
  }
  else if(t.dataset.mcheck!==undefined) {
    const k=t.dataset.mcheck;
    V.mselected=t.checked? [...new Set([...V.mselected,k])]:V.mselected.filter(x => x!==k);
    render()
  }
  else if(t.dataset.mdc!==undefined) {
    const k=t.dataset.mdc;
    V.msdel=t.checked? [...new Set([...V.msdel,k])]:V.msdel.filter(x => x!==k);
    render()
  }
  else if(t.dataset.mpall!==undefined) { document.querySelectorAll('#modal [data-mpc]').forEach(x => { x.checked=t.checked }) }
  else if(t.dataset.mpc!==undefined) {
    const a=document.querySelector('#modal [data-mpall]');
    if(a) a.checked=[...document.querySelectorAll('#modal [data-mpc]')].every(x => x.checked)
  }
  else if(t.name==='dateKind') {
    V.aq.dateKind=t.value;
    render()
  }
  else if(t.dataset.aqpart) {
    V.aq[t.dataset.aqpart]=nrm(t.value).replace(/\D/g,'').slice(0,t.dataset.aqpart.endsWith('Month')? 2:4)
  }
  else if(t.id==='wn')
    V.wn=t.checked;
  else if(t.id==='fontsel') {
    S.font=t.value;
    applyFont();
    save(true)
  }
  else if(t.id==='au_t') {
    S.auto.time=t.value;
    save(true)
  }
  else if(t.id==='au_h') {
    S.auto.hours=Math.max(1,+t.value||24);
    save(true)
  }
  else if(t.id==='f_att') {
    const fs=[...t.files];
    grab();
    for(const f of fs) {
      const id='f'+Date.now()+Math.random().toString(36).slice(2,6);
      V.pf[id]=f;
      V.edit.atts=[...(V.edit.atts||[]),{ id,name: f.name,size: f.size }]
    }
    render()
  }
  else if(t.id==='just') {
    S.justify=t.checked;
    theme();
    save(true)
  }
  else if(t.id==='rem') {
    S.rem=t.checked;
    save(true);
    /* switching the reminder on also asks for permission to notify */
    if(t.checked&&typeof Notification!=='undefined'&&Notification.permission!=='granted') H.notif()
  }
  else if(t.id==='warnf') {
    S.warnFull=t.checked;
    save(true);
    _spaceWarned=false;
    checkSpace()
  }
  else if(t.id==='rl_d') {
    V.rd=t.value;
    showRel()
  }
  else if(t.classList.contains('tlsel')) {
    S.tl=t.value;
    save(true);
    const b=t.closest('[data-tr]');
    if(b) doTr(b.dataset.tr,V.ts[b.dataset.tr])
  }
  else if(t.id==='rf'&&t.files[0])
    restoreAny(t.files);
  else if(t.id==='f_af') {
    grab();
    const fs=[...t.files];
    t.value='';
    /* several files follow one another from the cursor; cancelling stops the rest */
    let at=caretOf($('#f_x'));
    (async () => {
      for(const f of fs) {
        at=await addFile(f,at);
        if(at===false) break
      }
    })()
  }
});
$('#seltb').addEventListener('pointerdown',e => e.preventDefault());
document.addEventListener('selectionchange',() => {
  const s=getSelection(),tb=$('#seltb');
  if(!s||!s.rangeCount||s.isCollapsed) {
    V.fr=null;
    clearTimeout(V.hid);
    V.hid=setTimeout(() => tb.style.display='none',350);
    return
  }
  const r=s.getRangeAt(0),f=n => (n.nodeType===1? n:n.parentElement)?.closest('.art-t');
  V.fr=null;
  const a=f(r.startContainer),b=f(r.endContainer);
  if(!a) {
    tb.style.display='none';
    return
  }
  clearTimeout(V.hid);
  V.selTxt=s.toString();
  V.selKey=(b&&b!==a)? '':a.dataset.k;
  tb.style.display='flex'
});
/* accessibility: make clickable divs/spans keyboard- and screen-reader-friendly */
const A11Y_SEL='[data-a]:not(button):not(a):not(input):not(select):not(textarea):not([role]):not(#menu):not(.pn)';
let _a11yQ=0;
function a11y() {
  document.querySelectorAll(A11Y_SEL).forEach(e => {
    e.setAttribute('role','button');
    e.tabIndex=0
  });
  document.querySelectorAll('.chip,.pickopt').forEach(e => e.setAttribute('aria-pressed',e.classList.contains('on')? 'true':'false'));
  document.querySelectorAll('.art-t:not([role])').forEach(e => {
    e.setAttribute('role','button');
    e.tabIndex=0
  })
}
new MutationObserver(() => {
  if(_a11yQ) return;
  _a11yQ=1;
  requestAnimationFrame(() => {
    _a11yQ=0;
    a11y()
  })
}).observe(document.body,{ childList: true,subtree: true });
document.addEventListener('keydown',ev => {
  const t=ev.target;
  if((ev.key==='Enter'||ev.key===' ')&&t&&t.getAttribute&&t.getAttribute('role')==='button'&&t.tagName!=='BUTTON') {
    if(ev.key===' '&&t.classList.contains('art-t')) return;
    ev.preventDefault();
    t.click()
  }
});
/* ---------- reading focus: the first finger scroll closes the card tools, then the blue line follows the zoom buttons ---------- */
let _rfStart=null,_rfUser=false,_rfT=0;
const rfDirty=() => !!document.querySelector('[data-ae]')||[...document.querySelectorAll('textarea[data-nk]')].some(t => t.value.trim()!==(S.notes[t.dataset.nk]||'').trim());
function rfRelease(x,y) {
  /* never hide unsaved typing, and do not disturb a text selection */
  const sl=getSelection();
  if(rfDirty()||(sl&&!sl.isCollapsed)) return false;
  const open=Object.keys(V.on).filter(k => V.on[k]);
  if(!V.act&&!open.length) return true;
  /* the text under the finger must not move while the tools are removed */
  const ref=document.elementFromPoint(x,y)?.closest('.art-t'),top=ref?ref.getBoundingClientRect().top:0,r=document.documentElement;
  r.style.overflowAnchor='none';
  const f=document.activeElement;
  if(f&&f.closest&&f.closest('.art')) f.blur();
  for(const k of open) {
    const e=document.querySelector('[data-np="'+k+'"]');
    if(e) e.innerHTML='';
    V.on[k]=0;
    if(V.dr) delete V.dr[k]
  }
  document.querySelectorAll('.art.act').forEach(e => {
    e.classList.remove('act');
    const t=e.querySelector('.tb');
    if(t) t.style.display='none'
  });
  V.act=null;
  syncNv();
  syncZfab();
  if(ref) {
    const d=ref.getBoundingClientRect().top-top;
    if(Math.abs(d)>1) scrollBy(0,d)
  }
  requestAnimationFrame(() => r.style.overflowAnchor='');
  return true
}
function rfFollow() {
  _rfT=0;
  if(!_rfUser||V.page!=='doc'||V.act||rfDirty()) return;
  const k=centerCard();
  if(!k) return;
  markLR(k);
  S.lastDoc=Object.assign({},S.lastDoc,{
    id: V.doc,k,at: Date.now()
  })
}
const rfOutside='#modal,#menu,#zfab,#bnav,#seltb,#feat,.dochead,textarea,input';
document.addEventListener('touchstart',ev => {
  _rfStart=V.page==='doc'&&ev.touches.length===1&&!ev.target.closest(rfOutside)? {
    x: ev.touches[0].clientX,y: ev.touches[0].clientY
  }:null
},{
  passive: true
});
document.addEventListener('touchmove',ev => {
  if(!_rfStart||ev.touches.length!==1) return;
  /* a small wobble of the finger is still a tap */
  if(Math.abs(ev.touches[0].clientY-_rfStart.y)<8) return;
  if(rfRelease(_rfStart.x,_rfStart.y)) _rfUser=true;
  _rfStart=null
},{
  passive: true
});
document.addEventListener('wheel',ev => {
  if(V.page==='doc'&&!ev.target.closest(rfOutside)&&rfRelease(ev.clientX,ev.clientY)) _rfUser=true
},{
  passive: true
});
/* a tap or a button ends the "user is scrolling" state */
document.addEventListener('click',() => _rfUser=false,true);
addEventListener('scroll',() => {
  if(_rfUser&&!_rfT) _rfT=setTimeout(rfFollow,100)
},{
  passive: true
});
/* follow once more when everything has come to rest, and when the browser bar shows or hides */
let _rfRest=0;
function rfSettled() {
  clearTimeout(_rfRest);
  _rfRest=setTimeout(rfFollow,350)
}
addEventListener('scroll',() => { if(_rfUser) rfSettled() },{ passive: true });
addEventListener('resize',() => { if(_rfUser) rfSettled() });
window.visualViewport?.addEventListener('resize',() => { if(_rfUser) rfSettled() });
