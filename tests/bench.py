"""Speed with synthetic data: 3000 documents x 50 articles (150k articles)."""
exec(open(__file__.replace('bench','test_boot')).read().split('async def main')[0])
SEED="""(async()=>{const w=['هیأت','مدیره','قرارداد','اجاره','مالک','دادگاه','حکم','وزارت','مهلت','تعهد','خسارت','ثبت'];
S.docs=Array.from({length:3000},(_,i)=>({id:'d'+i,title:'مقرره '+i,type:'قانون',cat:'مدنی',links:[],atts:[],_mig:1,intro:'',
 text:Array.from({length:50},(_,j)=>'ماده '+(j+1)+'- '+Array.from({length:30},(_,k)=>w[(i+j*7+k*3)%12]).join(' ')+'.').join('\\n')}));
await persistNow();return Math.round(S.docs.reduce((a,d)=>a+d.text.length,0)/1e6)})()"""
LAG="window.maxLag=0;let t=performance.now();setInterval(()=>{const n=performance.now();window.maxLag=Math.max(window.maxLag,n-t-50);t=n},50)"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block')).new_page();await a.goto(U);await a.wait_for_timeout(1500)
    print('text, million chars:',await a.evaluate(SEED))
    await a.add_init_script(LAG);await a.reload();await a.wait_for_function("booted&&S.docs.length===3000",timeout=90000)
    print('boot ms:',await a.evaluate("Math.round(performance.now())"))
    await a.wait_for_timeout(15000);print('longest UI freeze ms:',await a.evaluate("Math.round(maxLag)"),'heap MB:',await a.evaluate("Math.round((performance.memory||{}).usedJSHeapSize/1e6)"))
    for q in ['خسارت ثبت','نیست‌درمتن']:
      print('search',q,'ms:',await a.evaluate("q=>{const t=performance.now();let n=0;for(const d of S.docs)n+=artsOf(d.text).filter(x=>searchHas(x,q)).length;return [Math.round(performance.now()-t),n]}",q))
  srv.shutdown()
asyncio.run(main())
