/* ---------- export ---------- */
const WM='data:image/png;base64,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',
  WMW=300,
  WMH=402;
const WMCSS='*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body::before{content:"";position:fixed;left:0;right:0;top:0;bottom:0;background:url('+WM+') center no-repeat;background-size:min(62%,380px) auto;z-index:-1}';
const WMB=() => Uint8Array.from(atob(WM.split(',')[1]),c => c.charCodeAt(0));
const docText=d => { d=faDoc(d); return d.title+'\n'+meta(d)+'\n\n'+d.text };
function fullHtml(d) {
  d=faDoc(d);
  const body=artsOf(d.text).map((a,i) => {
    const n=V.wn&&S.notes[d.id+'_'+i];
    return `<div style="padding:8px 0;border-bottom:1.5px solid #888;white-space:pre-wrap;text-align:justify;page-break-inside:avoid">${fmtTable(a,d.id+'_'+i)}${n? `<div style="font-size:11px;color:#555;margin-top:5px;border-right:3px solid #1e63c6;padding-right:7px">یادداشت: ${esc(n)}</div>`:''}</div>`
  }).join('');
  return `<html dir="rtl" lang="fa"><head><meta charset="utf-8"><title>${esc(d.title)}</title><style>.tbl{border-collapse:collapse;width:100%}.tbl td{border:1px solid #666;padding:3px 6px}.fm-b{font-weight:800}.fm-i{font-style:italic}.fm-u{text-decoration:underline}.fm-h{background:#ffe866}${WMCSS}body{font-family:Tahoma,Vazirmatn,sans-serif;font-size:14px;line-height:2;margin:14px;text-align:justify}</style></head><body><h2>${esc(d.title)}</h2><p>${esc(d.type+' | '+meta(d))}</p><hr>${introPrint(d)}${body}</body></html>`
}
function marksData(ids) {
  const all=markItems(),out=[];
  for(const c of S.mcats) if(ids.includes(c.id))
    out.push({ name: c.name,items: markSort(all.filter(x => catsOf(x.k).includes(c.id)),c.sort||'new') });
  return out
}
function marksHtml(g) {
  return `<html dir="rtl" lang="fa"><head><meta charset="utf-8"><title>نشانه‌ها</title><style>.tbl{border-collapse:collapse;width:100%}.tbl td{border:1px solid #666;padding:3px 6px}.fm-b{font-weight:800}.fm-i{font-style:italic}.fm-u{text-decoration:underline}.fm-h{background:#ffe866}${WMCSS}body{font-family:Tahoma,Vazirmatn,sans-serif;font-size:14px;line-height:2;margin:14px;text-align:justify}h3{margin:18px 0 4px;border-bottom:2px solid #1e63c6;padding-bottom:4px}</style></head><body><h2>نشانه‌های ذخیره‌شده</h2>${g.map(c => `<h3>${esc(c.name)} <small style="font-weight:400;color:#666">(${fa(c.items.length)} نشانه)</small></h3>`+(c.items.map(x => `<div style="padding:8px 0;border-bottom:1.5px solid #888;white-space:pre-wrap;page-break-inside:avoid"><div style="font-size:11px;color:#555">${esc(x.d.title)}</div>${esc(x.a)}</div>`).join('')||'<p style="color:#666">این دسته‌بندی خالی است.</p>')).join('')}</body></html>`
}
function marksDocx(g) {
  const P=[wp('نشانه‌های ذخیره‌شده',34,{ bold: 1,a: 120 })];
  for(const c of g) {
    P.push(wp(c.name+' ('+fa(c.items.length)+' نشانه)',28,{ bold: 1,b: 200,a: 100,bd: 1 }));
    if(!c.items.length) P.push(wp('این دسته‌بندی خالی است.',22,{ col: '666666' }));
    for(const x of c.items) {
      P.push(wp(x.d.title,19,{ col: '666666',b: 100,a: 20 }));
      P.push(wruns(x.a.trim(),x.k,26,{ a: 160,bd: 1 }))
    }
  }
  return docxPack(P,'نشانه‌ها')
}
async function deliverFile(f) {
  if(navigator.share&&navigator.canShare&&navigator.canShare({ files: [f] })) {
    try {
      await navigator.share({ files: [f],title: f.name });
      return
    } catch(e) { if(e&&e.name==='AbortError') return }
  }
  try {
    const u=URL.createObjectURL(f),a=document.createElement('a');
    a.href=u;
    a.download=f.name;
    a.style.display='none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u),60000);
    toast('فایل Word دانلود شد')
  } catch(e) { toast('مرورگر اجازه ساخت یا دریافت فایل Word را نداد') }
}
function showPvH(html) {
  const p=$('#pv');
  p.innerHTML=`<div class="pvh"><button class="b" data-a="pvclose">${ic('x',16)} بستن</button><button class="b s" data-a="pvprint">چاپ / PDF</button><button class="b s" data-a="mpword">ذخیره Word</button></div><iframe id="pvf" style="flex:1;border:0;background:#fff;margin:0 8px 8px;border-radius:8px"></iframe>`;
  p.style.display='flex';
  $('#pvf').srcdoc=html
}
function printHtml(h) {
  const f=document.createElement('iframe');
  f.style.cssText='position:fixed;width:0;height:0;border:0';
  document.body.appendChild(f);
  f.onload=() => {
    namedPrint(f.contentWindow);
    setTimeout(() => f.remove(),90000)
  };
  f.srcdoc=h
}
const crcT=(() => {
  const t=[];
  for(let n=0;n<256;n++) {
    let c=n;
    for(let k=0;k<8;k++)c=c&1? 0xEDB88320^(c>>>1):c>>>1;
    t[n]=c>>>0
  }
  return t
})();
const crc=b => {
  let c=~0;
  for(let i=0;i<b.length;i++)c=crcT[(c^b[i])&255]^(c>>>8);
  return (~c)>>>0
};
function zip(files) {
  const te=new TextEncoder(),parts=[],cd=[];
  let off=0;
  for(const [n,t] of files) {
    const nm=te.encode(n),d=typeof t==='string'? te.encode(t):t,c=crc(d);
    const h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true);
    h.setUint16(4,20,true);
    h.setUint16(6,0x0800,true);
    h.setUint16(12,0x21,true);
    h.setUint32(14,c,true);
    h.setUint32(18,d.length,true);
    h.setUint32(22,d.length,true);
    h.setUint16(26,nm.length,true);
    parts.push(new Uint8Array(h.buffer),nm,d);
    const e=new DataView(new ArrayBuffer(46));
    e.setUint32(0,0x02014b50,true);
    e.setUint16(4,20,true);
    e.setUint16(6,20,true);
    e.setUint16(8,0x0800,true);
    e.setUint16(14,0x21,true);
    e.setUint32(16,c,true);
    e.setUint32(20,d.length,true);
    e.setUint32(24,d.length,true);
    e.setUint16(28,nm.length,true);
    e.setUint32(42,off,true);
    cd.push(new Uint8Array(e.buffer),nm);
    off+=30+nm.length+d.length
  }
  const cs=cd.reduce((a,x) => a+x.length,0),en=new DataView(new ArrayBuffer(22));
  en.setUint32(0,0x06054b50,true);
  en.setUint16(8,files.length,true);
  en.setUint16(10,files.length,true);
  en.setUint32(12,cs,true);
  en.setUint32(16,off,true);
  return new Blob([...parts,...cd,new Uint8Array(en.buffer)])
}
const X=s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>]/g,c => ({ '&': '&amp;','<': '&lt;','>': '&gt;' }[c]));
const wr=(sz,o) => `<w:rPr><w:rFonts w:ascii="Tahoma" w:hAnsi="Tahoma" w:cs="Tahoma"/>${o.bold? '<w:b/><w:bCs/>':''}${o.i? '<w:i/><w:iCs/>':''}${o.col? `<w:color w:val="${o.col}"/>`:''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>${o.h? '<w:highlight w:val="yellow"/>':''}${o.u? '<w:u w:val="single"/>':''}<w:rtl/></w:rPr>`;
const wp=(txt,sz,o={}) => `<w:p><w:pPr>${o.bd? '<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="6" w:color="999999"/></w:pBdr>':''}<w:bidi/>${o.j? '<w:jc w:val="both"/>':''}<w:spacing w:before="${o.b||0}" w:after="${o.a||120}" w:line="360" w:lineRule="auto"/></w:pPr>${String(txt).split('\n').map((l,i) => `${i? '<w:r><w:br/></w:r>':''}<w:r>${wr(sz,o)}<w:t xml:space="preserve">${X(l)}</w:t></w:r>`).join('')}</w:p>`;
/* one paragraph per line, made of runs with their own style */
const wruns=(txt,k,sz,o={},plain) => {
  const lines=[[]];
  for(const g of segs(txt,k,plain)) g.t.split('\n').forEach((t,i) => {
    if(i) lines.push([]);
    if(t) lines[lines.length-1].push({ t,s: g.s })
  });
  const row=l => isRow(l.map(g => g.t).join(''));
  const table=rows => '<w:tbl><w:tblPr><w:bidiVisual/><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>'+['top','left','bottom','right','insideH','insideV'].map(n => `<w:${n} w:val="single" w:sz="6" w:color="666666"/>`).join('')+'</w:tblBorders></w:tblPr>'+rows.map((l,y) => {
    const g=rows.map(r => rowCells(r.map(q => q.t).join(''))),tc=(t,w,v) => '<w:tc><w:tcPr>'+(w>1? '<w:gridSpan w:val="'+w+'"/>':'')+v+'</w:tcPr>'+wp(t,sz,{ a: 40 })+'</w:tc>';
    let out='';
    for(let i=0;i<g[y].length;) {
      let top=y;
      while(top>0&&g[top][i]==='^^') top--;
      let w=1;
      while(g[top][i+w]==='<<') w++;
      const down=g[y+1]&&g[y+1][i]==='^^';
      out+=top<y? tc('',w,'<w:vMerge/>'):tc(g[y][i]==='<<'? '':g[y][i],w,down? '<w:vMerge w:val="restart"/>':'');
      i+=w
    }
    return '<w:tr>'+out+'</w:tr>'
  }).join('')+'</w:tbl>';
  let held=[];
  return lines.map((l,i) => {
    if(row(l)) {
      held.push(l);
      if(i<lines.length-1&&row(lines[i+1])) return '';
      const t=table(held);
      held=[];
      /* Word needs a paragraph after a table */
      return t+(i===lines.length-1? wp('',sz,{ a: 60,bd: o.bd }):'')
    }
    const end=i===lines.length-1,head=wp('',sz,Object.assign({},o,{ j: 1,b: i? 0:o.b,a: end? o.a:1,bd: end&&o.bd })).split('<w:r>')[0];
    return head+l.map(g => `<w:r>${wr(sz,Object.assign({},o,{ bold: g.s.includes('b'),i: g.s.includes('i'),u: g.s.includes('u'),h: g.s.includes('h') }))}<w:t xml:space="preserve">${X(g.t)}</w:t></w:r>`).join('')+'</w:p>'
  }).join('')
};
const wpj=(txt,sz,o={}) => String(txt).split('\n').map((l,i,all) => {
  const end=i===all.length-1;
  return wp(l,sz,Object.assign({},o,{ j: 1,b: i? 0:o.b,a: end? o.a:1,bd: end&&o.bd }))
}).join('');
function docxFile(d) {
  d=faDoc(d);
  const P=[wp(d.title,34,{ bold: 1,a: 60 }),wp(d.type+' | '+meta(d),20,{ col: '666666',a: 200,bd: 1 })];
  {
    const it=introOf(d);
    if(it) P.push(wruns(it.trim(),d.id+'_i',26,{ b: 80,a: 160,bd: 1 },true))
  }
  artsOf(d.text).forEach((a,i) => {
    const n=V.wn&&S.notes[d.id+'_'+i];
    P.push(wruns(a.trim(),d.id+'_'+i,26,{ b: 160,a: n? 60:160,bd: !n }));
    if(n) P.push(wp('یادداشت: '+n,19,{ col: '555555',a: 160,bd: 1 }))
  });
  return docxPack(P,d.title)
}
function docxPack(P,title) {
  const doc='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>'+P.join('')+'<w:sectPr><w:headerReference w:type="default" r:id="rId1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/><w:bidi/></w:sectPr></w:body></w:document>';
  const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    CX=4320000,
    CY=Math.round(4320000*WMH/WMW);
  const z=zip([['[Content_Types].xml',H+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>'],['_rels/.rels',H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'],['word/document.xml',doc],['word/_rels/document.xml.rels',H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/></Relationships>'],['word/header1.xml',H+'<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:p><w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="0" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:align>center</wp:align></wp:positionH><wp:positionV relativeFrom="page"><wp:align>center</wp:align></wp:positionV><wp:extent cx="'+CX+'" cy="'+CY+'"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="1" name="logo"/><wp:cNvGraphicFramePr/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="wm.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="'+CX+'" cy="'+CY+'"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r></w:p></w:hdr>'],['word/_rels/header1.xml.rels',H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/wm.png"/></Relationships>'],['word/media/wm.png',WMB()]]);
  return new File([z],title.replace(/[\\/:*?"<>|]/g,'-')+'.docx',{ type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })
}
function showPv(d) {
  const p=$('#pv');
  p.innerHTML=`<div class="pvh"><button class="b" data-a="pvclose">${ic('x',16)} بستن</button><button class="b s" data-a="pvprint">چاپ / PDF</button><button class="b s" data-a="pvword">اشتراک‌گذاری Word</button></div><iframe id="pvf" style="flex:1;border:0;background:#fff;margin:0 8px 8px;border-radius:8px"></iframe>`;
  p.style.display='flex';
  $('#pvf').srcdoc=fullHtml(d)
}
