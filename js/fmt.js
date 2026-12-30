/* ---------- bold / italic / underline / highlight ----------
   Kept apart from the law text (S.fmt[card] = [{t: words, n: which occurrence, s: style}]), so search and
   article numbers never change. A mark whose words were edited away simply stops showing. */
const FMT=['b','i','u','h'];
function fmtRanges(text,list) {
  const out=[];
  for(const f of list||[]) {
    let at=-1;
    for(let n=0;n<=f.n;n++) {
      at=text.indexOf(f.t,at+1);
      if(at<0) break
    }
    if(at>=0) out.push({ a: at,b: at+f.t.length,s: f.s })
  }
  return out
}
/* wraps the marked words inside one element; its plain text stays the same */
function fmtPaint(el,list) {
  const rs=fmtRanges(el.textContent,list);
  if(!rs.length) return;
  const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[];
  while(w.nextNode()) nodes.push(w.currentNode);
  let pos=0;
  for(const node of nodes) {
    const t=node.data,a=pos,b=pos+t.length;
    pos=b;
    const cuts=[...new Set([0,t.length,...rs.flatMap(r => [r.a-a,r.b-a]).filter(x => x>0&&x<t.length)])].sort((x,y) => x-y);
    if(!rs.some(r => r.a<b&&r.b>a)) continue;
    const frag=document.createDocumentFragment();
    for(let i=0;i<cuts.length-1;i++) {
      const part=t.slice(cuts[i],cuts[i+1]),on=rs.filter(r => r.a<=a+cuts[i]&&r.b>=a+cuts[i+1]).map(r => 'fm-'+r.s);
      if(!on.length) frag.append(part); else {
        const s=document.createElement('span');
        s.className=on.join(' ');
        s.textContent=part;
        frag.append(s)
      }
    }
    node.replaceWith(frag)
  }
}
function fmtCard(el) {
  el.querySelectorAll('span[class^="fm-"]').forEach(s => s.replaceWith(s.textContent));
  el.normalize();
  el.dataset.fm='1';
  fmtPaint(el,(S.fmt||{})[el.dataset.k])
}
/* cards are redrawn in many places (render, search, edit), so new ones are painted as they appear */
new MutationObserver(() => {
  if(V.page!=='doc') return;
  for(const k of Object.keys(S.fmt||{})) {
    const el=document.querySelector('#app .art-t[data-k="'+k+'"]:not([data-fm])');
    if(el) fmtCard(el)
  }
}).observe(document.getElementById('app'),{ childList: true,subtree: true });
/* ---------- printed / Word text: headings and «ماده ۱» bold as on screen, plus the reader's marks ---------- */
function segs(text,k,plain) {
  const rs=fmtRanges(text,((S.fmt||{})[k]||[]).map(f => Object.assign({},f,{ t: faClean(f.t) })));
  const m=plain&&text.match(/^(\s*)مقدمه(?![آ-ی\u200c])/);
  if(m) rs.push({ a: m[1].length,b: m[0].length,s: 'b' });
  if(!plain) {
    const d=document.createElement('div');
    d.innerHTML=cardHtml(text,'');
    if(HD2.test(text)||BOOK.test(text)||headKind(text)) rs.push({ a: 0,b: text.length,s: 'b' });
    else if(d.firstChild&&d.firstChild.nodeName==='B') rs.push({ a: 0,b: d.firstChild.textContent.length,s: 'b' })
  }
  const cuts=[...new Set([0,text.length,...rs.flatMap(r => [r.a,r.b]).filter(x => x>0&&x<text.length)])].sort((a,b) => a-b);
  return cuts.slice(0,-1).map((a,i) => ({ t: text.slice(a,cuts[i+1]),s: [...new Set(rs.filter(r => r.a<=a&&r.b>=cuts[i+1]).map(r => r.s))] }))
}
function fmtHtml(text,k,plain) {
  return segs(text,k,plain).map(x => x.s.length? `<span class="${x.s.map(s => 'fm-'+s).join(' ')}">${esc(x.t)}</span>`:esc(x.t)).join('')
}
const fmtTable=(text,k,plain) => tableHtml(fmtHtml(text,k,plain));
/* the PDF takes its file name from the page title */
function namedPrint(win) {
  const old=document.title,name=win.document.title;
  if(name) document.title=name;
  const back=() => document.title=old;
  addEventListener('afterprint',back,{ once: true });
  setTimeout(back,60000);
  win.focus();
  win.print()
}
/* ---------- tables: consecutive lines like «| الف | ب |» are drawn as a table (the text stays text) ---------- */
const isRow=s => /^\s*\|.*\|\s*$/.test(s);
/* a cell «<<» joins the cell before it, «^^» the cell above it */
const rowCells=l => l.trim().slice(1,-1).split('|').map(c => c.trim());
const isJoin=c => c==='<<'||c==='&lt;&lt;'||c==='^^';
function tableGrid(rows) {
  const g=rows.map(rowCells);
  return g.map((r,y) => r.map((c,x) => {
    if(isJoin(c)) return null;
    let w=1,h=1;
    while(r[x+w]==='<<'||r[x+w]==='&lt;&lt;') w++;
    while(g[y+h]&&g[y+h][x]==='^^') h++;
    return { c,w,h }
  }))
}
function tableHtml(html) {
  if(html.indexOf('|')<0) return html;
  let out='',rows=[],prevText=false;
  const flush=() => {
    if(!rows.length) return;
    out+='<table class="tbl">'+tableGrid(rows).map(r => '<tr>'+r.map(c => c? `<td colspan="${c.w}" rowspan="${c.h}">${c.c}</td>`:'').join('')+'</tr>').join('')+'</table>';
    rows=[];
    prevText=false
  };
  for(const l of html.split('\n')) {
    if(isRow(l.replace(/<[^>]*>/g,''))) { rows.push(l); continue }
    flush();
    out+=(prevText? '\n':'')+l;
    prevText=true
  }
  flush();
  return out
}
