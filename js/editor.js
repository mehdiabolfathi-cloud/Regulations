/* ---------- the full-screen editor: the only place for formatting and tables ---------- */
let BX=null;
/* position of every non-blank character, so a card can be found in the text whatever its spacing */
const solid=s => { const at=[]; let t=''; for(let i=0;i<s.length;i++) if(!/\s/.test(s[i])) { at.push(i); t+=s[i] } return { t,at } };
function cardSpans(text) {
  const all=solid(text),out=[],p=splitDoc(text);
  let from=0;
  for(const [k,card] of [['i',p.intro],...artsOf(text).map((a,i) => [i,a])]) {
    if(!card) continue;
    const c=solid(card),i=all.t.indexOf(c.t,from);
    if(i<0||!c.t) continue;
    from=i+c.t.length;
    out.push({ k,card,c,all,i })
  }
  return out
}
const lower=(list,x) => { let n=0; while(n<list.length&&list[n]<x) n++; return n };
function marksFromCards(id,text) {
  const out=[];
  for(const { k,card,c,all,i } of cardSpans(text)) for(const r of fmtRanges(card,(S.fmt||{})[id+'_'+k])) {
    const a=lower(c.at,r.a),b=lower(c.at,r.b);
    if(b>a) out.push({ a: all.at[i+a],b: all.at[i+b-1]+1,s: r.s })
  }
  return out
}
/* moves marks through a change from text «was» to text «now» */
function shiftMarks(marks,was,now) {
  let p=0,q=0;
  const max=Math.min(was.length,now.length);
  while(p<max&&was[p]===now[p]) p++;
  while(q<max-p&&was[was.length-1-q]===now[now.length-1-q]) q++;
  const end=was.length-q,d=now.length-was.length;
  return marks.map(m => ({ s: m.s,a: m.a<p? m.a:m.a>=end? m.a+d:now.length-q,b: m.b<=p? m.b:m.b>=end? m.b+d:p })).filter(m => m.b>m.a)
}
/* stores the editor's marks card by card, after the document has been saved */
function applyMarks(id,text,p) {
  const marks=shiftMarks(p.marks,p.text,text);
  S.fmt=S.fmt||{};
  for(const k of Object.keys(S.fmt)) if(k.slice(0,k.lastIndexOf('_'))===id) delete S.fmt[k];
  for(const { k,card,c,all,i } of cardSpans(text)) {
    const list=[];
    for(const m of marks) {
      const a=lower(all.at,m.a)-i,b=lower(all.at,m.b)-i,x=Math.max(a,0),y=Math.min(b,c.t.length);
      if(y<=x) continue;
      const from=c.at[x],words=card.slice(from,c.at[y-1]+1);
      let n=0;
      for(let j=card.indexOf(words);j>=0&&j<from;j=card.indexOf(words,j+1)) n++;
      list.push({ t: words,n,s: m.s })
    }
    if(list.length) S.fmt[id+'_'+k]=list
  }
}
const bxBox=() => $('#bigx textarea');
const bxState=() => ({ text: BX.text,marks: BX.marks.map(m => ({ ...m })) });
const bxSame=(a,b) => a.text===b.text&&JSON.stringify(a.marks)===JSON.stringify(b.marks);
function bxRemember() {
  const s=bxState();
  if(!BX.undo.length||!bxSame(BX.undo[BX.undo.length-1],s)) BX.undo.push(s)
}
/* the styles are painted in a layer exactly behind the see-through text of the box, so words look
   formatted in place and can still be selected and changed. Bold is a thicker stroke and italic a
   slant, neither of which changes letter widths, so the two layers never drift apart. */
function bxPreview() {
  const layer=$('#bx_pv'),box=bxBox();
  if(!layer||!box) return;
  const text=BX.text,cuts=[...new Set([0,text.length,...BX.marks.flatMap(m => [m.a,m.b]).filter(x => x>0&&x<text.length)])].sort((a,b) => a-b);
  let html='';
  for(let i=0;i<cuts.length-1;i++) {
    const on=BX.marks.filter(m => m.a<=cuts[i]&&m.b>=cuts[i+1]).map(m => 'fm-'+m.s),part=esc(text.slice(cuts[i],cuts[i+1]));
    html+=on.length? `<span class="${on.join(' ')}">${part}</span>`:part
  }
  layer.innerHTML=html+'\n ';
  layer.scrollTop=box.scrollTop
}
/* every change to the text goes through here */
function bxSet(text) {
  BX.marks=shiftMarks(BX.marks,BX.text,text);
  BX.text=text;
  bxPreview()
}
function bxInsert(t,a,b) {
  const box=bxBox();
  if(!box) return;
  bxRemember();
  const from=a!==undefined? a:box.selectionEnd||box.value.length;
  box.setRangeText(t,from,b!==undefined? b:from,'end');
  bxSet(box.value)
}
function bigEdit() {
  if(!$('#f_x')) return;
  grab();
  const e=V.edit,text=e.text||'';
  let marks=[];
  if(V.pfmt&&V.pfmt.edit===e) marks=shiftMarks(V.pfmt.marks,V.pfmt.text,text);
  else {
    const old=e.id&&S.docs.find(x => x.id===e.id);
    if(old) marks=shiftMarks(marksFromCards(e.id,old.text),old.text,text)
  }
  BX={ text,marks,undo: [],at: 0 };
  BX.saved=bxState();
  const b=(a,i,t,v='') => IB(a,v,i,t);
  const d=document.createElement('div');
  d.id='bigx';
  d.innerHTML=`<div class="bxbar">${b('bxclose','x','بستن')}${b('camera','camera','دوربین','bigx')}${b('emic','mic','گفتار','bigx')}<span class="bxgap"></span>${b('bxfmt','fbold','بولد','b')}${b('bxfmt','fitalic','ایتالیک','i')}${b('bxfmt','funder','آندرلاین','u')}${b('bxfmt','fmark','هایلایت','h')}${b('bxtable','table','جدول')}<span class="bxgap"></span>${b('bxundo','undo','برگرداندن')}${b('bxsave','disk','ذخیره')}</div><div class="bxwrap"><div id="bx_pv" aria-hidden="true"></div><textarea placeholder="متن را وارد کنید؛ هر ماده یا بخش را با یک خط خالی جدا کنید"></textarea></div>`;
  const box=d.querySelector('textarea');
  box.value=text;
  /* typing is remembered in small steps: a new step after a pause or a new word */
  box.addEventListener('beforeinput',ev => {
    const now=Date.now();
    if(now-BX.at>900||ev.data===' '||ev.inputType!=='insertText') bxRemember();
    BX.at=now
  });
  box.addEventListener('input',() => bxSet(box.value));
  box.addEventListener('scroll',() => d.querySelector('#bx_pv').scrollTop=box.scrollTop);
  document.body.appendChild(d);
  bxPreview()
}
function bxFormat(s) {
  const box=bxBox();
  let a=box.selectionStart,b=box.selectionEnd;
  while(a<b&&/\s/.test(box.value[a])) a++;
  while(b>a&&/\s/.test(box.value[b-1])) b--;
  if(a===b) return toast('اول بخشی از متن را انتخاب کنید');
  bxRemember();
  const mine=BX.marks.filter(m => m.s===s).sort((x,y) => x.a-y.a);
  let reach=a;
  for(const m of mine) if(m.a<=reach&&m.b>reach) reach=m.b;
  const had=reach>=b,rest=BX.marks.filter(m => m.s!==s||m.b<=a||m.a>=b);
  /* pressing the same button again takes the style off the chosen words only */
  for(const m of mine) if(m.b>a&&m.a<b) {
    if(m.a<a) rest.push({ a: m.a,b: a,s });
    if(m.b>b) rest.push({ a: b,b: m.b,s })
  }
  if(!had) rest.push({ a,b,s });
  BX.marks=rest;
  bxPreview();
  box.focus();
  box.setSelectionRange(a,b)
}
async function bxSave() {
  const box=bxBox();
  bxSet(faClean(box.value));
  if(box.value!==BX.text) box.value=BX.text;
  grab();
  const undo=[...(V.edit._undo||[]),V.edit.text||''];
  V.edit._undo=undo;
  V.edit.text=BX.text;
  const x=$('#f_x');
  if(x) x.value=BX.text;
  V.pfmt={ edit: V.edit,text: BX.text,marks: bxState().marks };
  BX.saved=bxState();
  if(!validate()) {
    toast('متن در فرم نگه داشته شد؛ برای ذخیره‌ی مقرره، مشخصات فرم را کامل کنید');
    return false
  }
  const id=V.edit.id;
  const ok=await doSave();
  /* stay in the editor, on a fresh copy of what was just saved */
  const d=ok&&S.docs.find(y => id? y.id===id:y.text===BX.text);
  if(d) {
    V.edit=JSON.parse(JSON.stringify(d));
    V.edit._undo=undo;
    V.rm=[];
    V.pf={};
    render()
  }
  return ok
}
function bxUndo() {
  const s=BX.undo.pop();
  if(!s) return toast('تغییر دیگری برای برگرداندن نیست');
  const wasSaved=bxSame(bxState(),BX.saved);
  BX.text=s.text;
  BX.marks=s.marks;
  BX.at=0;
  bxBox().value=s.text;
  bxPreview();
  /* what had already been saved is taken back in the stored copy too */
  if(wasSaved) bxSave()
}
function bxRemove() {
  document.getElementById('tblbox')?.remove();
  document.getElementById('bigx')?.remove();
  BX=null
}
/* the close button and the phone's back button */
function bigClose() {
  if(!document.getElementById('bigx')) return false;
  const tb=document.getElementById('tblbox');
  if(tb) { tb.remove(); return true }
  askN('صفحه‌ی متن بسته شود؟ تغییرات ذخیره‌نشده با «بستن» از بین می‌روند.',[['بستن',bxRemove,'r'],['ذخیره و بستن',async () => {
    /* never close over text that could not be saved */
    if(await bxSave()) bxRemove()
  },'g'],['انصراف',null,'s']]);
  return true
}
/* ---------- tables ---------- */
function tableAt(text,pos) {
  const lines=text.split('\n');
  let start=0,n=0;
  while(n<lines.length-1&&start+lines[n].length<pos) start+=lines[n++].length+1;
  if(!isRow(lines[n]||'')) return null;
  let a=n,b=n;
  while(a>0&&isRow(lines[a-1])) a--;
  while(isRow(lines[b+1]||'')) b++;
  const from=lines.slice(0,a).join('\n').length+(a? 1:0),block=lines.slice(a,b+1).join('\n');
  return { from,to: from+block.length,g: lines.slice(a,b+1).map(rowCells) }
}
const tableText=g => g.map(r => '| '+r.join(' | ')+' |').join('\n');
function tableSize(g,rows,cols) {
  const out=[];
  for(let y=0;y<rows;y++) {
    const r=[];
    for(let x=0;x<cols;x++) r.push(g[y]&&g[y][x]!==undefined? g[y][x]:'');
    out.push(r)
  }
  return out
}
function tableMerge(g,y1,x1,y2,x2) {
  const words=[];
  for(let y=y1;y<=y2;y++) for(let x=x1;x<=x2;x++) {
    if(g[y][x]&&!isJoin(g[y][x])) words.push(g[y][x]);
    g[y][x]=y>y1? '^^':'<<'
  }
  g[y1][x1]=words.join(' ');
  return g
}
function tableBox() {
  const box=bxBox(),pos=box.selectionStart,t=tableAt(box.value,pos);
  const d=document.createElement('div');
  d.id='tblbox';
  const num=(id,l) => `<label class="tnum">${l}<input id="${id}" type="number" min="1" max="50"></label>`;
  d.innerHTML=`<div class="card"><b>${t? 'ویرایش جدول':'جدول تازه'}</b><div class="row nw">${num('tb_r','تعداد سطر')}${num('tb_c','تعداد ستون')}</div>${t? `<div class="mu">ادغام خانه‌ها: شماره‌ی اولین و آخرین خانه</div><div class="row nw">${num('tm_y1','از سطر')}${num('tm_x1','از ستون')}</div><div class="row nw">${num('tm_y2','تا سطر')}${num('tm_x2','تا ستون')}</div>`:''}<div class="dact">${t? '<button class="b s" id="tb_m">ادغام</button>':''}<button class="b g" id="tb_ok">تأیید</button>${t? '<button class="b r" id="tb_del">حذف جدول</button>':''}<button class="b s" id="tb_no">انصراف</button></div></div>`;
  document.body.appendChild(d);
  /* an empty field is 0 */
  const val=id => Math.min(50,Math.max(0,parseInt(nrm($('#'+id).value),10)||0));
  /* for an existing table an empty size keeps the present one */
  const size=() => [val('tb_r')||(t? t.g.length:0),val('tb_c')||(t? Math.max(...t.g.map(r => r.length)):0)];
  const put=text => {
    if(t) bxInsert(text,t.from,t.to); else {
      const at=pos||box.value.length;
      bxInsert((at&&box.value[at-1]!=='\n'? '\n':'')+text+'\n',at,at)
    }
    d.remove()
  };
  $('#tb_ok').onclick=() => {
    const [r,c]=size();
    if(!r||!c) return toast('تعداد سطر و ستون را بنویسید');
    put(tableText(tableSize(t? t.g:[],r,c)))
  };
  $('#tb_no').onclick=() => d.remove();
  if(!t) return;
  $('#tb_del').onclick=() => put('');
  $('#tb_m').onclick=() => {
    const g=tableSize(t.g,...size()),y1=val('tm_y1')-1,x1=val('tm_x1')-1,y2=val('tm_y2')-1,x2=val('tm_x2')-1;
    if(y1<0||x1<0||y2<y1||x2<x1||y2>=g.length||x2>=g[0].length||(y1===y2&&x1===x2)) return toast('محدوده‌ی ادغام درست نیست');
    put(tableText(tableMerge(g,y1,x1,y2,x2)))
  }
}
/* speech and camera write into the editor that asked for them */
function speakInto(v) {
  listenFa(t => {
    if(v==='bigx') return bxInsert((bxBox().value? ' ':'')+t);
    const b=$('#ae_t');
    if(b) b.value+=(b.value? ' ':'')+t
  },v==='bigx'? bxBox():$('#ae_t'))
}
/* ---------- «برگرداندن» for the text box of the add / edit form ---------- */
let _fuAt=0;
function formRemember() {
  const box=$('#f_x'),e=V.edit;
  if(!box||!e) return;
  e._undo=e._undo||[];
  if(e._undo[e._undo.length-1]!==box.value) e._undo.push(box.value)
}
function formUndo() {
  const box=$('#f_x'),list=V.edit&&V.edit._undo;
  if(!box||!list) return toast('تغییری برای برگرداندن نیست');
  let v;
  do v=list.pop(); while(v===box.value);
  if(v===undefined) return toast('تغییری برای برگرداندن نیست');
  box.value=v;
  V.edit.text=v;
  _fuAt=0
}
document.addEventListener('beforeinput',ev => {
  if(ev.target.id!=='f_x') return;
  const now=Date.now();
  if(now-_fuAt>900||ev.data===' '||ev.inputType!=='insertText') formRemember();
  _fuAt=now
});
