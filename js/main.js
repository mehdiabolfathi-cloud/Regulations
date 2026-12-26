
if('serviceWorker' in navigator) {
  const had=!!navigator.serviceWorker.controller;
  let shown=false;
  navigator.serviceWorker.addEventListener('controllerchange',() => {
    /* the update button reloads by itself */
    if(!had||shown||V.updating) return;
    shown=true;
    if(V.edit)
      toast('نسخه‌ی جدید نصب شد؛ پس از ذخیره‌ی تغییرات، برنامه را دوباره باز کنید'); else
      askN('نسخه‌ی جدید برنامه نصب شد. اکنون دوباره بارگذاری شود؟',[['بارگذاری مجدد',() => location.reload(),'g'],['بعداً',null,'s']])
  });
  addEventListener('load',() => {
    navigator.serviceWorker.register('sw.js').then(reg => {
      document.addEventListener('visibilitychange',() => { if(!document.hidden) reg.update().catch(() => { }) });
      return navigator.serviceWorker.ready
    }).then(r => r.periodicSync&&r.periodicSync.register('qv-check',{ minInterval: 864e5 }).catch(() => { })).catch(() => { })
  })
}
setInterval(autoTick,60000);
document.addEventListener('visibilitychange',() => { if(!document.hidden) autoTick() });
$('#app').innerHTML='<p class="mu" style="text-align:center;padding:40px">در حال بارگذاری…</p>';
bootStore().then(() => {
  migrateDocs();
  theme();
  applyFont();
  render();
  if(S.font) checkFont(S.font);
  if(V.migFail) {
    V.migFail=false;
    setTimeout(() => showStoreWarn('mig'),600)
  }
  watchBack();
  autoTick();
  startIndex();
  resumeAtStart();
  setTimeout(hideSplash,Math.max(0,1700-performance.now()))
});
/* ---------- «به روز رسانی» on the information page ---------- */
const newer=(a,b) => {
  const x=String(a).split('.'),y=String(b).split('.');
  for(let i=0;i<Math.max(x.length,y.length);i++) if((+x[i]||0)!==(+y[i]||0)) return (+x[i]||0)>(+y[i]||0);
  return false
};
async function checkUpdate() {
  let latest='';
  try {
    const r=await fetch('version.json?t='+Date.now(),{ cache: 'no-store' });
    if(r.ok) latest=(await r.json()).version
  } catch(e) { }
  if(!latest) return askN('بررسی نسخه ممکن نشد. اتصال اینترنت را بررسی کنید و دوباره امتحان کنید.',[['باشه',null,'s']]);
  if(!newer(latest,APP_VERSION)) return askN('نسخه شما به روز است',[['باشه',null,'s']]);
  askN('هشدار: نسخه‌ی تازه‌ی '+fa(latest)+' موجود است. برنامه به‌روز و دوباره باز می‌شود. اطلاعات شما پاک نمی‌شود.',[['به روز رسانی',() => applyUpdate(latest),'g'],['بعداً',null,'s']])
}
/* true once the new files are stored on the device; the old cache may still exist for a moment, so look in all */
async function hasVersion(v) {
  for(const k of await caches.keys()) {
    const r=await (await caches.open(k)).match('./js/core.js');
    if(r&&(await r.text()).includes("APP_VERSION='"+v+"'")) return true
  }
  return false
}
async function applyUpdate(latest) {
  const fail=() => {
    V.updating=false;
    askN('به‌روزرسانی کامل نشد. چند دقیقه‌ی دیگر دوباره امتحان کنید.',[['باشه',null,'s']])
  };
  V.updating=true;
  toast('در حال دریافت نسخه‌ی تازه…');
  try {
    const reg=await navigator.serviceWorker.getRegistration();
    /* no service worker: a plain reload brings the new files */
    if(!reg) return location.reload();
    await reg.update();
    /* wait until the new worker has finished installing and taken over */
    const busy=() => reg.installing||reg.waiting||(reg.active&&reg.active.state!=='activated');
    let found=false;
    for(let i=0;i<120;i++) {
      found=!busy()&&await hasVersion(latest);
      if(found||(i>10&&!busy())) break;
      await new Promise(r => setTimeout(r,500))
    }
    if(!found) return fail();
    save(true);
    if(useIdb) await persistNow();
    location.reload()
  } catch(e) { fail() }
}
