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
        lines=(await tess(c)).data.text.split('\n').map(x => x.trim())
      }
      pages.push(lines);
      toast('صفحه '+fa(i)+' از '+fa(pdf.numPages))
    }
    txt=pdfText(pages);
  } else { txt=(await tess(blob)).data.text }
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
document.addEventListener('paste',ev => {
  const x=ev.target;
  if(!x||x.id!=='f_x'||!ev.clipboardData) return;
  const raw=ev.clipboardData.getData('text/plain').replace(/\r\n?/g,'\n'),txt=joinWrapped(raw);
  if(txt===raw) return;
  ev.preventDefault();
  x.setRangeText(txt,x.selectionStart,x.selectionEnd,'end');
  x.dispatchEvent(new Event('input',{ bubbles: true }));
  toast('سطرهای شکسته‌ی وسط جمله به هم پیوند داده شد')
});
async function f2t(f) {
  const n=f.name.toLowerCase();
  if(n.endsWith('.txt')||f.type==='text/plain') return joinWrapped((await f.text()).trim());
  if(n.endsWith('.docx')) return joinWrapped(await docxText(f));
  if(n.endsWith('.doc')) throw new Error('doc');
  return await ocrBlob(f)
}
async function addFile(f) {
  toast('در حال تبدیل... ممکن است کمی طول بکشد');
  try {
    const txt=await f2t(f),n=f.name.toLowerCase();
    grab();
    V.edit.text=(V.edit.text? V.edit.text+'\n':'')+txt;
    render();
    toast('متن به فرم اضافه شد')
  }
  catch(e) {
    toast(e.message==='doc'? 'فرمت doc قدیمی پشتیبانی نمی‌شود؛ فایل را به docx تبدیل کنید':e&&e.message==='load'? 'دریافت کتابخانه‌ی تبدیل از اینترنت ممکن نشد؛ اتصال اینترنت را بررسی کنید (فقط برای PDF و عکس لازم است).':'تبدیل فایل انجام نشد؛ PDF و عکس به دریافت کتابخانه OCR از اینترنت نیاز دارند. اگر فایل در نمایشگر RAR باز است، آن را استخراج و در Chrome یا نسخه نصب‌شده برنامه اجرا کنید.')
  }
}
