/* ---------- turning files and photos into text: one job at a time, visible, and cancellable ---------- */
let _ocr=null,_ocrWorker=null;
function ocrBar(text) {
  let d=document.getElementById('ocrbar');
  if(!d) {
    d=document.createElement('div');
    d.id='ocrbar';
    d.innerHTML='<span></span><button class="b s">لغو</button>';
    d.querySelector('button').onclick=() => ocrCancel(true);
    document.body.appendChild(d)
  }
  d.firstChild.textContent=text
}
function ocrEnd() {
  if(_ocr) clearInterval(_ocr.watch);
  _ocr=null;
  document.getElementById('ocrbar')?.remove()
}
function ocrCancel(tell) {
  if(!_ocr) return;
  const j=_ocr;
  ocrEnd();
  /* stopping the engine also stops the work, not only its result */
  if(_ocrWorker) {
    const w=_ocrWorker;
    _ocrWorker=null;
    w.then(x => x.terminate()).catch(() => { })
  }
  j.stop();
  if(tell) toast('تبدیل لغو شد')
}
/* runs «work» while «wanted» stays true; leaving the page or box that asked for it cancels the work.
   Resolves to null when cancelled. */
function ocrRun(wanted,work) {
  ocrCancel();
  let stop;
  const cancelled=new Promise(ok => stop=() => ok(null)),job={ stop };
  _ocr=job;
  ocrBar('در حال تبدیل به متن…');
  job.watch=setInterval(() => { if(!wanted()) ocrCancel() },300);
  return Promise.race([work(() => _ocr===job),cancelled]).finally(() => { if(_ocr===job) ocrEnd() })
}
async function ocrRecognize(input) {
  const src=await loadLib('tess','tesseract/tesseract.min.js',TESS_CDN,() => typeof Tesseract!=='undefined');
  if(!Tesseract.createWorker) return (await Tesseract.recognize(input,'fas')).data;
  if(!_ocrWorker) {
    const log=m => { if(_ocr&&m.status==='recognizing text') ocrBar('در حال خواندن متن… '+fa(Math.round(m.progress*100))+'٪') };
    const local=src==='local'? { workerPath: vurl('tesseract/worker.min.js'),corePath: vurl('tesseract/'),langPath: vurl('tesseract/lang/') }:{};
    /* kept ready after the first use, so the next photo is read much sooner */
    _ocrWorker=Tesseract.createWorker('fas',1,Object.assign({ logger: log },local)).catch(e => (src==='local'? Tesseract.createWorker('fas',1,{ logger: log }):Promise.reject(e)));
    _ocrWorker.catch(() => _ocrWorker=null)
  }
  return (await (await _ocrWorker).recognize(input)).data
}
/* upright (camera orientation), not larger than needed, grey with more contrast */
function drawPrepared(img,turn,max) {
  const long=Math.max(img.width,img.height),r=long>max? max/long:long<1200&&long>200? 1200/long:1,
    w=Math.round(img.width*r),h=Math.round(img.height*r),c=document.createElement('canvas');
  c.width=turn%180? h:w;
  c.height=turn%180? w:h;
  const x=c.getContext('2d',{ willReadFrequently: true });
  x.fillStyle='#fff';
  x.fillRect(0,0,c.width,c.height);
  x.translate(c.width/2,c.height/2);
  x.rotate(turn*Math.PI/180);
  x.drawImage(img,-w/2,-h/2,w,h);
  const d=x.getImageData(0,0,c.width,c.height),p=d.data,hist=new Array(256).fill(0);
  for(let i=0;i<p.length;i+=4) {
    const g=(p[i]*77+p[i+1]*150+p[i+2]*29)>>8;
    p[i]=g;
    hist[g]++
  }
  const total=p.length/4;
  let lo=0,hi=255,n=0;
  while(lo<255&&(n+=hist[lo])<total*.02) lo++;
  n=0;
  while(hi>0&&(n+=hist[hi])<total*.02) hi--;
  const span=Math.max(60,hi-lo);
  for(let i=0;i<p.length;i+=4) p[i]=p[i+1]=p[i+2]=(p[i]-lo)*255/span;
  x.putImageData(d,0,0);
  return c
}
async function ocrImage(blob) {
  let img;
  try { img=await createImageBitmap(blob,{ imageOrientation: 'from-image' }) } catch(e) { return (await ocrRecognize(blob)).text }
  const first=await ocrRecognize(drawPrepared(img,0,2000));
  if(!(first.confidence<60)) return first.text;
  /* poor reading: the page may be lying sideways or upside down */
  let best={ turn: 0,score: first.confidence };
  for(const turn of [90,270,180]) {
    if(!_ocr) break;
    ocrBar('بررسی جهت عکس…');
    const s=(await ocrRecognize(drawPrepared(img,turn,900))).confidence;
    if(s>best.score+8) best={ turn,score: s };
    if(best.turn&&best.score>=70) break
  }
  return best.turn? (await ocrRecognize(drawPrepared(img,best.turn,2000))).text:first.text
}
/* where the cursor was, so new text goes there and not to the end */
document.addEventListener('focusout',ev => {
  const x=ev.target;
  if(x.tagName==='TEXTAREA') x.dataset.caret=x.selectionStart
});
const caretOf=el => !el? null:document.activeElement===el? el.selectionStart:el.dataset.caret!==undefined? +el.dataset.caret:null;
function textAt(old,add,at) {
  const i=at===null||at===undefined? old.length:Math.min(at,old.length),a=old.slice(0,i),b=old.slice(i),
    x=(a&&!a.endsWith('\n')? '\n':'')+add,y=b&&!b.startsWith('\n')? '\n':'';
  return { text: a+x+y+b,end: i+x.length }
}
/* ---------- Google Lens: a web app cannot open it directly, so the photo is handed over by «share» ---------- */
function lensPhoto() {
  const i=document.createElement('input');
  i.type='file';
  i.accept='image/*';
  i.setAttribute('capture','environment');
  i.onchange=() => {
    const f=i.files[0];
    if(!f) return;
    if(!navigator.canShare||!navigator.canShare({ files: [f] })) return toast('این مرورگر ارسال عکس را پشتیبانی نمی‌کند؛ Google Lens را از گوشی باز کنید');
    /* sharing needs a fresh tap after the camera */
    askN('عکس آماده است. در فهرست اشتراک‌گذاری، Google Lens یا Google را انتخاب کنید.',[['ارسال به Google Lens',() => navigator.share({ files: [f] }).catch(() => { }),'g'],['انصراف',null,'s']])
  };
  i.click()
}
