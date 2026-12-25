/* learn the real height/estimate ratio from the cards that are on screen, so far-away cards are estimated well */
let _calT=0;
function calibrate() {
  const box=$('#arts');
  if(!box||!box.classList.contains('cv')) return;
  let a=0,h=0,n=0;
  for(const t of box.querySelectorAll('.art-t')) {
    const r=t.getBoundingClientRect();
    if(r.bottom<0) continue;
    if(r.top>innerHeight) break;
    const e=parseFloat(t.style.getPropertyValue('--h'));
    if(e>0) {
      a+=r.height;
      h+=e;
      n++
    }
  }
  if(n<4||!h) return;
  const v=Math.min(1.6,Math.max(.6,a/h)),c=parseFloat(box.style.getPropertyValue('--cr'))||1;
  if(Math.abs(v-c)>.03) box.style.setProperty('--cr',v.toFixed(3))
}
addEventListener('scroll',() => {
  clearTimeout(_calT);
  _calT=setTimeout(calibrate,350)
},{ passive: true });
function syncZfab() {
  const z=$('#zfab');
  let hide=false;
  if(z&&V.act) {
    const a=document.querySelector('.art.act');
    if(a) {
      const r=a.getBoundingClientRect(),m=innerHeight/2;
      hide=r.top<m+60&&r.bottom>m-60
    }
  }
  document.body.classList.toggle('act-on',hide)
}
let _zT=0;
addEventListener('scroll',() => {  
if(V.act&&!_zT) _zT=setTimeout(() => {
    _zT=0;
    syncZfab()
  },60)
},{ passive: true });
function renderBnav() {
  const items=[['menu','menu','فهرست'],['lastread','history','آخرین مطالعه'],['advsearch','search','جستجوی پیشرفته'],['home','home','خانه'],['marks','bm','نشانه‌ها'],['links','link','پیوندها'],['exit','exit','خروج']];
  $('#bnav').innerHTML=items.map(([p,i,t]) => `<button class="bni ${V.page===p? 'on':''}" data-a="bn" data-v="${p}" aria-label="${t}" data-tip="${t}">${ic(i,22)}</button>`).join('');
  const qa=$('#quickadd');
  if(qa) qa.style.display=V.page==='home'? 'flex':'none';
  const vf=$('#version-footer');
  if(vf) vf.textContent='';
}
function scrollRestore(y) {
  const r=document.documentElement,f=V.page==='doc'&&y>1500;
  if(f) r.classList.add('rs');
  scrollTo(0,y||0);
  if(f) setTimeout(() => r.classList.remove('rs'),400)
}
function syncNv() {
  const keys=new Set([...(V._nv||[]),V.act].filter(Boolean));
  V._nv=[];
  keys.forEach(k => {
    const e=document.querySelector('.nv[data-nv="'+k+'"]');
    if(!e) return;
    const t=(S.notes[k]||'').trim(),show=V.act===k&&t&&!V.on[k];
    e.style.display=show? 'block':'none';
    if(show) {
      e.innerHTML=`<div class="np" style="white-space:pre-wrap">${ic('note',13)} ${esc(t)}</div>`;
      V._nv.push(k)
    } else
      e.innerHTML=''
  })
}
document.addEventListener('click',() => setTimeout(syncNv,0));
function render() {
  if(deferRender()) return;
  scheduleFree();
  hideTip();
  const pk=V.page+'|'+V.doc;
  if(V._pk!==pk) {
    V.on={};
    V._pk=pk
  }
  const v={
    home: homeView,
    doc: docView,
    marks: marksView,
    notes: notesView,
    links: linksView,
    settings: setView,
    backup: backupView,
    advsearch: advView
  }[V.page];
  $('#app').innerHTML=v? v():homeView();
  renderBnav();
  applyFont();
  if(V.page==='backup') fillStg();
  V._nv=[];
  syncZfab();
  syncNv();
  if(V.page==='doc') setTimeout(calibrate,300)
}
function grab() {
  const e=V.edit;
  if(!e||!$('#f_t')) return;
  const val=id => $('#'+id)?.value;
  Object.assign(e,{
    title: val('f_t'),
    type: val('f_ty'),
    cat: val('f_c'),
    text: val('f_x'),
    links: [...document.querySelectorAll('[data-lr]')].map(r => ({ t: r.querySelector('.lt').value,u: r.querySelector('.lu').value }))
  });
  for(const k of ['numA','numB','other','source','dd','mm','yy','dd2','mm2','yy2']) {
    const id={
      numA: 'f_a',
      numB: 'f_b',
      other: 'f_o',
      source: 'f_src',
      dd: 'f_dd',
      mm: 'f_mm',
      yy: 'f_yy',
      dd2: 'f_dd2',
      mm2: 'f_mm2',
      yy2: 'f_yy2'
    }[k],
      v=val(id);
    if(v!==undefined) e[k]=v
  }
}
