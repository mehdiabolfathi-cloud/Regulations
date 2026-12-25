/* ---------- reading position per document: article + distance from the top of the screen ---------- */
const posCards=()=>document.querySelectorAll('#app .art-t[data-k]');
const posSnip=t=>t.textContent.slice(0,60);
function capturePos(){if(V.page!=='doc'||!V.doc||V.ds)return;const c=posCards();if(!c.length)return;
 let lo=0,hi=c.length-1;while(lo<hi){const m=(lo+hi)>>1;if(c[m].closest('.art').getBoundingClientRect().bottom>80)hi=m;else lo=m+1}
 S.pos=S.pos||{};S.pos[V.doc]={k:c[lo].dataset.k,off:Math.round(c[lo].closest('.art').getBoundingClientRect().top),s:posSnip(c[lo])}}
/* finds the saved article even if articles were added or removed before it */
function posTarget(p){const c=[...posCards()],same=c.find(t=>t.dataset.k===p.k);if(same&&posSnip(same)===p.s)return same;return c.find(t=>posSnip(t)===p.s)||same}
function restorePos(id){const p=S.pos&&S.pos[id];if(!p)return false;const root=document.documentElement;let n=0,last=null;
 const done=()=>root.classList.remove('rs');
 const step=()=>{if(V.page!=='doc'||V.doc!==id||(last!==null&&Math.abs(scrollY-last)>2))return done(); /* someone else scrolled */
  const t=posTarget(p);if(t){const d=t.closest('.art').getBoundingClientRect().top-p.off;if(Math.abs(d)>1)scrollBy(0,d);last=scrollY}
  if(++n<12)requestAnimationFrame(step);else done()};
 root.classList.add('rs');step();return true}
/* opens the last document where the reader left it */
function resumeAtStart(){const l=S.lastDoc;if(!l||!S.pos||!S.pos[l.id])return;
 setTimeout(async()=>{const d=find(l.id);if(!d||V.page!=='home'||V.q||getComputedStyle($('#modal')).display!=='none')return;
  try{await ensureText(docsOfKeys([d.id,...relKeys()]))}catch(e){return}V.ds='';V.feat=false;go('doc',{doc:d.id})},V.rewind?900:100)}
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&booted&&V.page==='doc')saveLastRead()});
