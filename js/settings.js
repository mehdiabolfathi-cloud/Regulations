/* ---------- settings save flow ---------- */
const jLeap=y => [1,5,9,13,17,22,26,30].includes(y%33);
function dateErr(dd,mm,yy,label) {
  if(!dd&&!mm&&!yy) return '';
  const d=+dd,m=+mm,y=+yy;
  if(!yy||String(yy).length!==4) return label+': سال ۴ رقمی را وارد کنید';
  if(!(m>=1&&m<=12)) return label+': ماه باید ۱ تا ۱۲ باشد';
  const mx=m<=6? 31:(m<=11? 30:(jLeap(y)? 30:29));
  if(!(d>=1&&d<=mx)) return label+': روز باید ۱ تا '+fa(mx)+' باشد';
  return ''
}
function validate() {
  grab();
  const e=V.edit;
  if(!e.title.trim()||!e.text.trim()) {
    toast('عنوان و متن را وارد کنید');
    return false
  }
  const er=dateErr(e.dd,e.mm,e.yy,'تاریخ سند')||dateErr(e.dd2,e.mm2,e.yy2,'تاریخ تصویب');
  if(er) {
    toast(er);
    return false
  }
  return true
}
async function doSave() {
  const e=V.edit;
  delete e._tp;
  delete e._cp;
  delete e._undo;
  e.id=e.id||'d'+Date.now();
  e.atts=e.atts||[];
  e._mig=1;
  e.text=faClean(e.text);
  e.title=faClean(e.title);
  if(e.source) e.source=faClean(e.source);
  e.intro=splitDoc(e.text).intro;
  e.links=(e.links||[]).map(x => ({ t: asStr(x&&x.t),u: normUrl(x&&x.u) })).filter(x => x.u);
  try { for(const at of e.atts) if(V.pf[at.id]) await idb('put',at.id,V.pf[at.id]) } catch(x) {
    storeFull(x);
    toast('ذخیره‌ی پیوست ناموفق بود؛ فرم باز ماند');
    return false
  }
  /* the old text is needed to move notes and bookmarks to the right articles */
  const prev=S.docs.find(x => x.id===e.id);
  if(prev) {    
try { await ensureText([prev]) } catch(x) {
      toast('متن قبلی خوانده نشد؛ ذخیره نشد');
      return false
    }  
}
  const i=S.docs.findIndex(x => x.id===e.id);
  if(i>=0) {
    if(S.docs[i].text!==e.text) {
      const m=artMap(S.docs[i].text,e.text);
      remapKeys(e.id,m);
      moveAtts(e.atts,n => m[n]);
      if(V.ret&&V.ret.id===e.id&&V.ret.k&&!V.ret.k.endsWith('_i')) {
        const n=m[idxOf(V.ret.k)];
        if(n>=0) V.ret.k=e.id+'_'+n
      }
    }
    S.docs[i]=e
  } else
    S.docs.unshift(e);
  V.edit=null;
  /* formatting chosen in the full-screen editor */
  if(V.pfmt&&V.pfmt.edit===e) applyMarks(e.id,e.text,V.pfmt);
  V.pfmt=null;
  const r=save();
  render();
  if(r===false||!(await persistNow())) return false;
  for(const x of V.rm) await idb('delete',x).catch(() => { });
  toast('ذخیره شد');
  return true
}
function leave() {
  askN('آیا پیش از خروج می‌خواهید تغییرات را ذخیره کنید؟',[['ذخیره',() => { if(validate()) doSave().then(ok => { if((ok||!V.edit)&&!returnToReading()) go('home') }) },'g'],['خروج بدون ذخیره',() => {
    V.edit=null;
    if(!returnToReading()) go('home')
  },'r'],['ماندن',null,'s']])
}

doSave=holdText(doSave);
