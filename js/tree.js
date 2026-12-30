/* ---------- headings as branches ----------
   Display only: every card stays in the page, closed branches are just hidden, so numbering, notes and
   bookmarks never change. A heading line glued inside a card gets its own branch row (no number). */
const treeSet=() => new Set((S.tree||{})[V.doc]||[]);
function treeStore(set) {
  S.tree=S.tree||{};
  S.tree[V.doc]=[...set];
  save()
}
const kindOf=text => { const m=headKind(text).match(/hk(\d)/); return m? +m[1]:-1 };
const gluedLine=l => l.trim().length<60&&!/[.؛;:،]$/.test(l.trim())&&kindOf(l)>=0;
let _treeDone=null;
/* builds the branch rows once for a freshly drawn page */
function treeBuild() {
  const box=$('#arts'),d=V.page==='doc'&&find(V.doc);
  if(!box||!d||V.ds) return null;
  const first=box.firstElementChild;
  if(first&&first===_treeDone) return box;
  const nodes=[];
  for(const card of box.querySelectorAll('.art:not(.vh)')) {
    const t=card.querySelector('.art-t[data-k]');
    if(!t) continue;
    const k=t.dataset.k,i=k.slice(k.lastIndexOf('_')+1),text=i==='i'? introOf(d):artsOf(d.text)[+i];
    if(text===undefined) continue;
    const own=i==='i'? -1:kindOf(text),lines=i==='i'? []:text.split('\n');
    nodes.push({ card,k,id: k,kind: own,intro: i==='i' });
    let after=card,n=0;
    for(const l of lines.slice(1)) if(gluedLine(l)) {
      const row=document.createElement('div');
      row.className='art vh hd hk hk'+kindOf(l);
      row.innerHTML='<div class="vt"></div>';
      row.firstChild.textContent=l.trim();
      after.after(row);
      after=row;
      nodes.push({ card: row,id: k+'#'+(++n),kind: kindOf(l) })
    }
    /* that line is now shown by its own row */
    if(n) t.querySelectorAll('.hl').forEach(x => x.style.display='none')
  }
  if(!nodes.some(x => x.kind>=0||x.intro)) return null;
  /* «بخش» is the lowest level, unless this law uses it above «باب» / «فصل» */
  const at=w => nodes.findIndex(x => x.kind===HEAD_KINDS.indexOf(w)),b=at('بخش'),low=[at('باب'),at('فصل')].filter(x => x>=0);
  const high=b>=0&&low.length&&b<Math.min(...low);
  for(const x of nodes) x.rank=x.kind<0? 99:(high&&x.kind===HEAD_KINDS.indexOf('بخش'))? 1.5:x.kind;
  box._nodes=nodes;
  /* a «مقدمه» of one or two lines is a branch itself: the articles up to the first heading sit under it */
  box._lead=null;
  const intro=nodes.find(x => x.intro),body=intro&&intro.card.querySelector('.art-t>div');
  if(body&&/^\s*مقدمه(?![آ-ی\u200c])/.test(introOf(d))&&body.scrollHeight<=2.4*parseFloat(getComputedStyle(body).lineHeight)) {
    const under=[];
    for(const x of nodes.slice(nodes.indexOf(intro)+1)) {
      if(x.kind>=0) break;
      under.push(x)
    }
    if(under.length) {
      box._lead=intro;
      under.forEach(x => x.lead=true)
    }
  }
  for(const x of nodes) {
    x.card.dataset.node=x.id;
    /* the introduction keeps its tools behind «⋮» too, as a tap opens and closes its text */
    if(x.kind>=0||x.intro) {
      x.card.classList.add('tn');
      if(x.k&&!x.card.querySelector('.tmore')) x.card.insertAdjacentHTML('beforeend',`<button class="tmore" data-a="tmore" data-v="${x.k}" aria-label="امکانات سرفصل">${ic('more',16)}</button>`)
    }
  }
  _treeDone=box.firstElementChild;
  treeShow(box);
  return box
}
/* hides what is inside closed branches */
function treeShow(box) {
  const open=treeSet(),stack=[];
  for(const x of box._nodes) {
    if(x.intro) {
      x.card.classList.toggle('cl',!open.has(x.id));
      x.card.classList.toggle('topen',open.has(x.id));
      continue
    }
    if(x.kind>=0) while(stack.length&&stack[stack.length-1].rank>=x.rank) stack.pop();
    x.card.classList.toggle('tz',x.lead? !open.has(box._lead.id):stack.some(p => !p.open));
    if(x.kind>=0) {
      const on=open.has(x.id);
      x.card.classList.toggle('topen',on);
      stack.push({ rank: x.rank,open: on,id: x.id })
    }
  }
  for(const g of box.querySelectorAll('.ag')) {
    const all=g.children.length,seen=g.querySelectorAll(':scope>.art:not(.tz)').length;
    g.classList.toggle('tz',!seen);
    /* the height guess of a group must count only the cards that show */
    g.dataset.h=g.dataset.h||(g.style.containIntrinsicSize.match(/[\d.]+px/)||['0px'])[0].slice(0,-2);
    if(seen&&seen<all) g.style.containIntrinsicSize='auto '+Math.round(g.dataset.h*seen/all)+'px'
  }
}
/* the branches a card sits in, outermost first */
function treePath(box,id) {
  const stack=[];
  for(const x of box._nodes) {
    if(x.kind>=0) while(stack.length&&stack[stack.length-1].rank>=x.rank) stack.pop();
    if(x.id===id) return x.lead? [box._lead]:stack;
    if(x.kind>=0) stack.push(x)
  }
  return []
}
function treeToggle(id) {
  const box=treeBuild();
  if(!box) return;
  const set=treeSet();
  if(set.has(id)) {
    /* closing a branch also closes everything under it */
    set.delete(id);
    for(const x of box._nodes) if(treePath(box,x.id).some(p => p.id===id)) set.delete(x.id)
  } else set.add(id);
  treeStore(set);
  treeShow(box)
}
/* opens the branches around a card before jumping to it */
function reveal(k) {
  const box=treeBuild();
  if(!box||!k) return;
  const set=treeSet(),need=treePath(box,k).map(p => p.id);
  if(k.endsWith('_i')) need.push(k);
  if(need.every(x => set.has(x))) return;
  need.forEach(x => set.add(x));
  treeStore(set);
  treeShow(box)
}
document.addEventListener('click',ev => {
  if(V.page!=='doc'||ev.target.closest('button,a,input,textarea,[data-a]')) return;
  const sl=getSelection();
  if(sl&&!sl.isCollapsed) return;
  const node=ev.target.closest('#arts .art.tn, #arts .art.intro.cl, #arts .art.intro[data-node]');
  if(!node) return;
  ev.stopPropagation();
  treeToggle(node.dataset.node)
},true);
new MutationObserver(() => { if(V.page==='doc') treeBuild() }).observe(document.getElementById('app'),{ childList: true,subtree: true });
