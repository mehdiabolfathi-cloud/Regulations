
const BLK=/^[\s\u200b-\u200f\u202a-\u202e\u2060\ufeff\u00a0]*$/,
  KWD=/^[\s\u200b-\u200f\u202a-\u202e\u2060\ufeff]*(?:ماده[\s\u200c]*واحده|ماده|اصل)(?=$|[\s\d۰-۹٠-٩\-–—:.)(\/«»])/;
const PFX=/^([\s\u200b-\u200f\ufeff]*ماده(?=$|[\s\d۰-۹٠-٩\-_–—:.)(\/«»])(?:[\s\u200c]*واحده|[\s\u200c]*[\d۰-۹٠-٩]+(?:[\s\u200c]*(?:مکرر|الحاقی|اصلاحی|الحاقیه))?)?[\s\u200c]*[\-_:–—]?)/;
const BOOK=/^[\s\u200b-\u200f\u202a-\u202e\ufeff]*[کك]تاب(?=$|[\s\d۰-۹٠-٩\-–—:.)(\/«»])/;
/* display only: the text and the article numbering stay exactly as they are */
const bookLines=(html,a) => {
  const src=a.split('\n'),out=html.split('\n');
  if(src.length<2||src.length!==out.length) return html;
  return out.map((l,i) => i&&src[i].trim().length<60&&!/[.؛;]$/.test(src[i].trim())&&(BOOK.test(src[i])||headKind(src[i]))? '<span class="hl'+(BOOK.test(src[i])? ' bkl':'')+'">'+l+'</span>':l).join('\n')
};
function cardHtml(a,q) {
  return tableHtml(bookLines(cardHtml0(a,q),a))
}
function cardHtml0(a,q) {
  const m=PFX.exec(a);
  if(!m) return hq(a,q);
  const n=m[1].length;
  if(q&&q.length>=3) {
    const re=qre(q);
    if(re) {
      let x;
      while((x=re.exec(a))&&x[0]) if(x.index<n&&x.index+x[0].length>n) return hq(a,q)
    }
  }
  return '<b>'+hq(a.slice(0,n),q)+'</b>'+hq(a.slice(n),q)
}
function markLR(k) {
  document.querySelectorAll('.art.lr').forEach(e => e.classList.remove('lr'));
  const t=k&&document.querySelector('.art-t[data-k="'+k+'"]');
  if(t) t.closest('.art').classList.add('lr')
}
function topCard() {
  const d=document.querySelector('.dochead'),hh=Math.max(0,d? d.getBoundingClientRect().bottom:0)+2,els=cardsFrom(hh);
  if(!els.length) return '';
  let lo=0,hi=els.length-1,r=els.length-1;
  while(lo<=hi) {
    const m=(lo+hi)>>1;
    if(els[m].getBoundingClientRect().bottom>hh) {
      r=m;
      hi=m-1
    } else lo=m+1
  }
  return els[r].dataset.k||''
}
const HD=/^[\s\u200b-\u200f\ufeff]*(?:جلد|کتاب|باب|مبحث|فصل|گفتار|قسمت)(?=$|[\s\d۰-۹٠-٩\-–—:.)(\/«»])/;
function splitDoc0(t) {
  const bl=[];
  let cur=[];
  const fl=() => {    
if(cur.length) {
      bl.push(cur.join('\n'));
      cur=[]
    }  
};
  for(const l of String(t||'').replace(/\r\n?/g,'\n').split('\n')) {
    if(BLK.test(l)) {
      fl();
      continue
    }
    if(cur.length&&KWD.test(l)) fl();
    cur.push(l)
  }
  fl();
  const f=bl.findIndex(b => KWD.test(b)||HD.test(b));
  return f>0? { intro: bl.slice(0,f).join('\n\n'),arts: bl.slice(f),all: bl }:{ intro: '',arts: bl,all: bl }
}
const _sd=new Map();
let _sz=0;
const splitDoc=t => {
  t=String(t??'');
  let r=_sd.get(t);
  if(!r) {
    r=splitDoc0(t);
    _sz+=t.length;
    if(_sz>12e6) {
      _sd.clear();
      _sz=t.length
    }
    _sd.set(t,r)
  }
  return r
};
const artsOf=t => splitDoc(t).arts,
  introOf=d => splitDoc(d.text).intro,
  artAt=(d,i) => i<0? introOf(d):artsOf(d.text)[i];
const HD2=/^[\s\u200b-\u200f\ufeff]*(?:جلد|کتاب|باب|مبحث|فصل|گفتار|قسمت|فهرست|بخش|کلیات)(?=$|[\s\d۰-۹٠-٩\-–—:.)(\/«»])/;
const introHtml=d => {
  const t=introOf(d);
  return t? `<div class="art intro"><div style="white-space:pre-wrap;line-height:1.85">${esc(t)}</div></div>`:''
};
const introPrint=d => {
  const t=introOf(d);
  return t? `<div style="padding:8px 0;border-bottom:1.5px solid #888;white-space:pre-wrap;text-align:justify;page-break-inside:avoid">${fmtTable(t,d.id+'_i',true)}</div>`:''
};
