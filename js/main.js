
if('serviceWorker' in navigator) {
  const had=!!navigator.serviceWorker.controller;
  let shown=false;
  navigator.serviceWorker.addEventListener('controllerchange',() => {
    if(!had||shown) return;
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
  try {
    const hn=history.state&&history.state.n;
    if(hn>0) {
      V.rewind=true;
      setTimeout(() => { V.rewind=false },800);
      history.go(-hn)
    }
  } catch(e) { }
  autoTick();
  startIndex();
  resumeAtStart();
  setTimeout(hideSplash,Math.max(0,1700-performance.now()))
});
