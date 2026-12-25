"""Opening and scrolling one very long document (3000 articles), phone-sized window, 4x slower CPU."""
exec(open(__file__.replace('test_long','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block',viewport={'width':390,'height':800})).new_page();await a.goto(U);await a.wait_for_timeout(1800)
    await a.evaluate("""S.docs=[{id:'a',title:'T',type:'قانون',cat:'',links:[],atts:[],_mig:1,text:Array.from({length:3000},(_,i)=>'ماده '+(i+1)+'- '+'متن آزمایشی '.repeat(5+(i*7)%50)).join('\\n')}];render();persistNow()""")
    s=await a.context.new_cdp_session(a);await s.send('Emulation.setCPUThrottlingRate',{'rate':4})
    await s.send('Emulation.setCPUThrottlingRate',{'rate':1})
    await a.evaluate("go('doc',{doc:'a'})");await a.wait_for_timeout(800)
    for _ in range(3):
        await a.evaluate("scrollBy(0,document.querySelectorAll('.art-t[data-k]')[2000].closest('.art').getBoundingClientRect().top+30)");await a.wait_for_timeout(250)
    await a.wait_for_timeout(900);await a.evaluate("go('home')");await a.wait_for_timeout(600)
    await s.send('Emulation.setCPUThrottlingRate',{'rate':4})
    r=(await a.evaluate("""(async()=>{const fr=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));let t=performance.now();go('doc',{doc:'a'});await fr();const first=performance.now()-t;
      let worst=0;for(let i=0;i<14;i++){const u=performance.now();await fr();worst=Math.max(worst,performance.now()-u)}
      const c=[...document.querySelectorAll('.art-t[data-k]')].find(x=>x.closest('.art').getBoundingClientRect().bottom>80);return {reopen_ms:Math.round(first),worst_frame:Math.round(worst),art:c.dataset.k,off:Math.round(c.closest('.art').getBoundingClientRect().top),saved:S.pos.a.k+' '+S.pos.a.off}})()"""))
    print(r)
    ok(r['art']+' '+str(r['off'])==r['saved'],'3000-article document reopens at the saved article and offset')
    await a.wait_for_timeout(1500)
    y=await a.evaluate("document.querySelector('.art-t[data-k=a_2001]').closest('.art').getBoundingClientRect().top")
    ok(abs(y-r['off'])<=4,'no layout shift afterwards')
    ok(await a.evaluate("getComputedStyle(document.querySelector('#arts.cv .art-t')).contentVisibility")=='auto','off-screen articles are not laid out')
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
