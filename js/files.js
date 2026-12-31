/* ---------- file to text ---------- */
async function docxText(f) {
  const b=new Uint8Array(await f.arrayBuffer()),dv=new DataView(b.buffer);
  let e=b.length-22;
  while(e>=0&&dv.getUint32(e,true)!==0x06054b50) e--;
  if(e<0) throw 0;
  const n=dv.getUint16(e+10,true);
  let p=dv.getUint32(e+16,true),xml=null;
  for(let i=0;i<n;i++) {
    const mt=dv.getUint16(p+10,true),
      cs2=dv.getUint32(p+20,true),
      nl=dv.getUint16(p+28,true),
      el=dv.getUint16(p+30,true),
      cl=dv.getUint16(p+32,true),
      lo=dv.getUint32(p+42,true),
      name=new TextDecoder().decode(b.slice(p+46,p+46+nl));
    if(name==='word/document.xml') {
      const st=lo+30+dv.getUint16(lo+26,true)+dv.getUint16(lo+28,true),data=b.slice(st,st+cs2);
      xml=mt===0? new TextDecoder().decode(data):new TextDecoder().decode(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      break
    }
    p+=46+nl+el+cl
  }
  if(xml==null) throw 0;
  /* tracked deletions, moved-away text and field codes are not part of the document */
  xml=xml.replace(/<w:(del|moveFrom)\b[^>]*(?<!\/)>[\s\S]*?<\/w:\1>/g,'')
    .replace(/<w:(delText|instrText|delInstrText)\b[^>]*(?<!\/)>[\s\S]*?<\/w:\1>/g,'');
  /* Word tables become «| a | b |» lines */
  const plain=s => s.replace(/<\/w:p>/g,' ').replace(/<[^>]+>/g,'').replace(/\|/g,'/').replace(/\s+/g,' ').trim();
  xml=xml.replace(/<w:tbl>[\s\S]*?<\/w:tbl>/g,t => (t.match(/<w:tr[\s>][\s\S]*?<\/w:tr>/g)||[])
    .map(r => '<w:p><w:t>| '+(r.match(/<w:tc>[\s\S]*?<\/w:tc>/g)||[]).map(plain).join(' | ')+' |</w:t></w:p>').join(''));
  return xml.replace(/<\/w:p>/g,'\n').replace(/<w:br\/>/g,'\n').replace(/<w:tab\/>/g,' ').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&').replace(/\n{3,}/g,'\n\n').trim()
}
/* PDF: rebuild lines from item positions (pdf.js gives fragments, not lines) */
function pdfLines(items) {
  const rows=[];
  for(const it of items) {
    if(!it.str||!it.str.trim()) continue;
    const x=it.transform[4],y=it.transform[5],h=it.height||Math.abs(it.transform[3])||10;
    let r=rows.find(r => Math.abs(r.y-y)<Math.max(r.h,h)*0.5);
    if(!r) rows.push(r={ y,h,p: [] });
    r.p.push({ x,w: it.width||0,s: it.str.replace(/[\uFB50-\uFDFF\uFE70-\uFEFF]+/g,m => m.normalize('NFKC')) })
  }
  return rows.sort((a,b) => b.y-a.y).map(r => {
    const all=r.p.map(q => q.s).join(''),
      rtl=(all.match(/[\u0600-\u06FF]/g)||[]).length>=(all.match(/[A-Za-z]/g)||[]).length;
    let p=r.p.sort((a,b) => rtl? b.x-a.x:a.x-b.x);
    if(rtl) {
      const o=[];
      let run=[];
      const fl=() => {
        o.push(...run.reverse());
        run=[]
      };
      for(const q of p) {        
if(/[A-Za-z]/.test(q.s)&&!/[\u0600-\u06FF]/.test(q.s)) run.push(q); else {
          fl();
          o.push(q)
        }      
}
      fl();
      p=o
    }
    let out='',prev=null;
    for(const q of p) {
      if(prev) {
        const gap=Math.max(q.x-(prev.x+prev.w),prev.x-(q.x+q.w));
        if(gap>r.h*0.15&&!/\s$/.test(out)&&!/^\s/.test(q.s)) out+=' '
      }
      out+=q.s;
      prev=q
    }
    return out.replace(/[ \t]+/g,' ').trim()
  })
}
/* keep the lines, but do not let a wrapped sentence that happens to start with «ماده» open a new article */
function pdfText(pages) {
  const L=[];
  for(const pg of pages) {
    const p=pg.filter(Boolean),num=/^[\-–—\s]*[\d۰-۹]+[\-–—\s]*$/;
    if(p.length&&num.test(p[0])) p.shift();
    if(p.length&&num.test(p[p.length-1])) p.pop();
    L.push(...p)
  }
  const head=/^ماده\s*(واحده|[\d۰-۹٠-٩]+)(\s*مکرر)?\s*([\-–—ـ:.)]|$)/,out=[];
  for(const l of L) {
    if(out.length&&/^(ماده|اصل)[\s\d۰-۹]/.test(l)&&!head.test(l)&&!/^اصل\s*[\d۰-۹]*\s*[\-–—:]/.test(l)&&!/[.:؛؟!»]$/.test(out[out.length-1]))
      out[out.length-1]+=' '+l; else
      out.push(l)
  }
  return out.join('\n')
}
async function ocrBlob(blob) {
  let txt='';
  if(blob.type==='application/pdf') {
    const psrc=await loadLib('pdf','pdfjs/pdf.min.js','https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',() => typeof pdfjsLib!=='undefined');
    pdfjsLib.GlobalWorkerOptions.workerSrc=psrc==='local'? vurl('pdfjs/pdf.worker.min.js'):'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
    const pdf=await pdfjsLib.getDocument({ data: await blob.arrayBuffer() }).promise,pages=[];
    for(let i=1;i<=pdf.numPages;i++) {
      const pg=await pdf.getPage(i);
      let lines=pdfLines((await pg.getTextContent()).items);
      /* scanned page: OCR it in place, so page order is kept */
      if(lines.join('').length<30) {
        const vp=pg.getViewport({ scale: 2 }),c=document.createElement('canvas');
        c.width=vp.width;
        c.height=vp.height;
        await pg.render({ canvasContext: c.getContext('2d'),viewport: vp }).promise;
        lines=(await ocrRecognize(c)).text.split('\n').map(x => x.trim())
      }
      pages.push(lines);
      if(_ocr) ocrBar('صفحه '+fa(i)+' از '+fa(pdf.numPages))
    }
    txt=pdfText(pages);
  } else { txt=await ocrImage(blob) }
  return txt.trim()
}
/* A sentence wrapped onto a new line that begins with «ماده ۵ این…» or «اصل برائت» is not a new article.
   Applied only to text that is being brought in (file or paste); stored documents are never changed. */
const WR_ORD='اول|یکم|دوم|سوم|چهارم|پنجم|ششم|هفتم|هشتم|نهم|دهم|یازدهم|دوازدهم|سیزدهم|چهاردهم|پانزدهم|شانزدهم|هفدهم|هجدهم|هیجدهم|نوزدهم|بیستم|سی|چهلم|پنجاه|شصت|هفتاد|هشتاد|نود|صد|یکصد';
function joinWrapped(t) {
  const out=[];
  for(const l of String(t||'').replace(/\r\n?/g,'\n').split('\n')) {
    const prev=(out[out.length-1]||'').trim(),cur=l.trim();
    let join=false;
    if(prev&&!/[.:؛;!؟?…»\-–—]$/.test(prev)&&!HD.test(prev)) {
      const open=/(^|\s)(طبق|مطابق|موضوع|مفاد|در|به|از|با|و|یا|تا|رعایت|مذکور در|مندرج در)$|[،,(]$/.test(prev);
      if(/^اصل(\s|$)/.test(cur)) join=!new RegExp('^اصل\\s*([0-9۰-۹٠-٩]|('+WR_ORD+'))').test(cur);
      else if(/^ماده(\s|$)/.test(cur)) join=/^ماده\s*[0-9۰-۹٠-٩]+\s*(این|فوق|مذکور|همین|الذکر|قانون فوق)(\s|$)/.test(cur)||(open&&/^ماده\s*[0-9۰-۹٠-٩]+(\s+[^\s\-–—:]|[،)])/.test(cur))
    }
    if(join) out[out.length-1]+=' '+cur; else out.push(l)
  }
  return out.join('\n')
}
/* only for texts that have no «ماده» / «اصل»: there «۱-», «۱-۱» and «الف)» are the units themselves */
const ITEM=/^\s*(?:[0-9۰-۹]+(?:[\-.–][0-9۰-۹]+)*\s*[\-–—.)ـ:]|[0-9۰-۹]+(?:[\-.–][0-9۰-۹]+)+\s|(?:الف|[بپتثجچحخدذرزس])\s*[\-–—)ـ])/;
function splitItems(t) {
  if(/^\s*(ماده|اصل)(\s|$)/m.test(t)) return t;
  const out=[];
  for(const l of String(t).split('\n')) {
    if(ITEM.test(l)&&out.length&&out[out.length-1].trim()) out.push('');
    out.push(l)
  }
  return out.join('\n')
}
document.addEventListener('paste',ev => {
  const x=ev.target;
  if(!x||x.id!=='f_x'||!ev.clipboardData) return;
  const raw=ev.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n'),txt=splitItems(joinWrapped(raw));
  if(txt===raw) return;
  ev.preventDefault();
  x.setRangeText(txt,x.selectionStart,x.selectionEnd,'end');
  x.dispatchEvent(new Event('input',{ bubbles: true }));
  toast('سطرهای شکسته‌ی وسط جمله به هم پیوند داده شد')
});
async function f2t(f) {
  const n=f.name.toLowerCase();
  if(n.endsWith('.txt')||f.type==='text/plain') return joinWrapped((await f.text()).trim());
  if(n.endsWith('.docx')||/wordprocessingml/.test(f.type)) return joinWrapped(await docxText(f));
  if(n.endsWith('.doc')) throw new Error('doc');
  return await ocrBlob(f)
}
async function addFile(f,at) {
  const edit=V.edit;
  if(!edit) return false;
  try {
    const raw=await ocrRun(() => V.page==='settings'&&V.edit===edit,() => f2t(f));
    if(raw===null) return false;
    const txt=splitItems(faClean(raw));
    if(!txt.trim()) { toast('متنی پیدا نشد'); return false }
    grab();
    formRemember();
    const r=textAt(V.edit.text||'',txt,at!==undefined? at:caretOf($('#f_x')));
    V.edit.text=r.text;
    render();
    const box=$('#f_x');
    if(box) {
      box.dataset.caret=r.end;
      box.setSelectionRange(r.end,r.end)
    }
    toast('متن به فرم اضافه شد');
    return r.end
  }
  catch(e) {
    toast(e.message==='doc'? 'فرمت doc قدیمی پشتیبانی نمی‌شود؛ فایل را به docx تبدیل کنید':e&&e.message==='load'? 'دریافت کتابخانه‌ی تبدیل از اینترنت ممکن نشد؛ اتصال اینترنت را بررسی کنید (فقط برای PDF و عکس لازم است).':'تبدیل فایل انجام نشد؛ PDF و عکس به دریافت کتابخانه OCR از اینترنت نیاز دارند. اگر فایل در نمایشگر RAR باز است، آن را استخراج و در Chrome یا نسخه نصب‌شده برنامه اجرا کنید.')
  }
    return false
}
/* ---------- camera: photograph a page and read its text ---------- */
function takePhoto(k) {
  /* remember the cursor before the camera covers the app */
  const at=caretOf(k==='bigx'? bxBox():k? document.querySelector('[data-ae="'+k+'"] textarea'):$('#f_x'));
  const i=document.createElement('input');
  i.type='file';
  i.accept='image/*';
  i.setAttribute('capture','environment');
  i.onchange=() => { if(i.files[0]) readPhoto(i.files[0],k,at) };
  i.click()
}
async function readPhoto(f,k,at) {
  /* in the add / edit form the photo is treated like any other imported file */
  if(!k) return addFile(f,at);
  const bx=BX,box=k==='bigx'? bxBox():document.querySelector('[data-ae="'+k+'"] textarea');
  if(!box) return;
  try {
    const raw=await ocrRun(() => k==='bigx'? BX===bx&&!!bx:box.isConnected,() => f2t(f));
    if(raw===null) return;
    const txt=faClean(joinWrapped(raw)).trim();
    if(!txt) return toast('متنی در عکس پیدا نشد');
    const r=textAt(box.value,txt,at);
    if(k==='bigx') {
      bxRemember();
      box.value=r.text;
      bxSet(r.text)
    } else box.value=r.text;
    box.dataset.caret=r.end;
    box.setSelectionRange(r.end,r.end);
    toast('متن عکس اضافه شد؛ پیش از ذخیره آن را بازبینی کنید')
  } catch(e) {
    toast('خواندن متن عکس انجام نشد؛ بار اول به اینترنت نیاز دارد')
  }
}
/* ---------- files attached to one card: kept in the document's own list (so backup, restore and delete
   cover them), with k = the card's number ---------- */
const cardOfKey=k => { const n=k.lastIndexOf('_'); return { d: find(k.slice(0,n)),k: k.slice(n+1) } };
const cardAtts=key => { const { d,k }=cardOfKey(key); return d? (d.atts||[]).filter(a => a.k!==undefined&&String(a.k)===k):[] };
const sizeText=n => n? (n<1048576? fa(Math.max(1,Math.round(n/1024)))+' کیلوبایت':fa((n/1048576).toFixed(1))+' مگابایت'):'';
const cardAttHtml=key => `<div class="catts" data-ca="${key}">${cardAtts(key).map(a => `<div class="row nw lr"><a href="#" data-a="att" data-v="${a.id}" style="flex:1;color:var(--pr)">${ic('clip',14)} ${esc(a.name)}</a><span class="mu">${sizeText(a.size)}</span>${IB('cattdel',key+'|'+a.id,'x','حذف پیوست')}</div>`).join('')}</div>`;
/* after article numbers change; a file whose article is gone moves to the document's own list, never deleted */
function moveAtts(atts,fn) {
  for(const a of atts||[]) if(a.k!==undefined&&a.k!=='i') {
    const n=fn(+a.k);
    if(n===undefined||n===null||n<0) delete a.k; else a.k=n
  }
}
function refCardAtts(key) {
  const t=document.querySelector('.art-t[data-k="'+key+'"]');
  if(!t) return;
  t.closest('.art').querySelector('[data-ca]')?.remove();
  if(cardAtts(key).length) t.insertAdjacentHTML('afterend',cardAttHtml(key));
  refMk(key)
}
/* photos are reduced to at most 2000 px; the original is kept when that would not be smaller */
async function smallImage(f) {
  const bmp=await createImageBitmap(f),r=Math.min(1,2000/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
  c.width=Math.round(bmp.width*r);
  c.height=Math.round(bmp.height*r);
  const x=c.getContext('2d');
  x.fillStyle='#fff';
  x.fillRect(0,0,c.width,c.height);
  x.drawImage(bmp,0,0,c.width,c.height);
  const b=await new Promise(ok => c.toBlob(ok,'image/jpeg',.82));
  return b&&b.size<f.size? new File([b],f.name.replace(/\.[^.]*$/,'')+'.jpg',{ type: 'image/jpeg' }):f
}
async function storeCardAtt(key,f) {
  const { d,k }=cardOfKey(key);
  if(!d) return;
  const id='f'+Date.now()+Math.random().toString(36).slice(2,6);
  try { await idb('put',id,f) } catch(e) {
    storeFull(e);
    return toast('ذخیره‌ی پیوست ناموفق بود')
  }
  d.atts=d.atts||[];
  d.atts.push({ id,name: f.name,size: f.size,k: k==='i'? 'i':+k });
  save();
  refCardAtts(key);
  toast('پیوست اضافه شد '+sizeText(f.size))
}
function pickCardAtt(key) {
  if(!useIdb) return toast('این مرورگر امکان ذخیره‌ی پیوست را ندارد');
  const i=document.createElement('input');
  i.type='file';
  i.accept='image/*,application/pdf';
  i.onchange=async () => {
    const f=i.files[0];
    if(!f) return;
    if(!/^image\/(jpeg|png|webp)/.test(f.type)) return storeCardAtt(key,f);
    let small=f;
    try { small=await smallImage(f) } catch(e) { }
    if(small===f) return storeCardAtt(key,f);
    askN('عکس با چه حجمی پیوست شود؟',[['فشرده ('+sizeText(small.size)+')',() => storeCardAtt(key,small),'g'],['اصلی ('+sizeText(f.size)+')',() => storeCardAtt(key,f),'s'],['انصراف',null,'s']])
  };
  i.click()
}
function delCardAtt(v) {
  const [key,id]=v.split('|'),{ d }=cardOfKey(key);
  if(!d) return;
  askN('این پیوست حذف شود؟',[['حذف',() => {
    d.atts=(d.atts||[]).filter(a => a.id!==id);
    save();
    refCardAtts(key);
    idb('delete',id).catch(() => { })
  },'r'],['انصراف',null,'s']])
}
