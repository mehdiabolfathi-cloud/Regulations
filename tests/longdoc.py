"""Opening and scrolling one very long document (3000 articles), phone-sized window, 4x slower CPU."""
exec(open(__file__.replace('longdoc','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block',viewport={'width':390,'height':800})).new_page();await a.goto(U);await a.wait_for_timeout(1800)
    await a.evaluate("""S.docs=[{id:'a',title:'T',type:'قانون',cat:'',links:[],atts:[],_mig:1,text:Array.from({length:3000},(_,i)=>'ماده '+(i+1)+'- '+'متن آزمایشی '.repeat(5+(i*7)%50)).join('\\n')}];render();persistNow()""")
    s=await a.context.new_cdp_session(a);await s.send('Emulation.setCPUThrottlingRate',{'rate':4})
    r=await a.evaluate("""(async()=>{const fr=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));let t=performance.now();go('doc',{doc:'a'});await fr();const open=performance.now()-t;
      let worst=0;for(let i=0;i<30;i++){t=performance.now();scrollBy(0,700);await fr();worst=Math.max(worst,performance.now()-t)}
      t=performance.now();scrollTo(0,document.body.scrollHeight/2);await fr();const jump=performance.now()-t;
      const card=()=>document.elementFromPoint(195,400).closest('.art');await fr();const c=card(),y=c.getBoundingClientRect().top;await new Promise(r=>setTimeout(r,1200));
      return {open:Math.round(open),worstScroll:Math.round(worst),jump:Math.round(jump),shiftPx:Math.round(c.getBoundingClientRect().top-y),nodes:document.querySelectorAll('#app *').length,cv:getComputedStyle(c).contentVisibility}})()""")
    print(r)
  srv.shutdown()
asyncio.run(main())
