"""Home search with 3000 documents / 150k unique articles: results and UI freeze, through the real search box."""
__file__=__file__.replace('test_search','bench');exec(open(__file__).read().split('\nasync def main')[0])
SEED=SEED.replace("w[(i+j*7+k*3)%12]).join(' ')+'.'","w[(i+j*7+k*3)%12]).join(' ')+' '+i+' '+j+(i===7&&j===3?' کلیدواژه‌یکتا':'')+'.'")
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block')).new_page();await a.goto(U);await a.wait_for_timeout(1500)
    await a.evaluate(SEED);await a.add_init_script(LAG);await a.reload();await a.wait_for_function("booted&&S.docs.length===3000",timeout=90000);await a.wait_for_timeout(12000)
    for q,want in [('کلیدواژه یکتا','۱ نتیجه'),('خسارت','')]:
      await a.evaluate("window.maxLag=0");t=await a.evaluate("performance.now()");await a.evaluate("q=>{go('advsearch');V.aqApplied=null}",q);await a.fill('#aq_t',q);await a.click('[data-a=aqsearch]')
      await a.wait_for_function("q=>SX.res.has(q)&&/نتیجه/.test(document.querySelector('#app').innerText)",arg=q,timeout=90000)
      await a.wait_for_timeout(300)
      r=await a.evaluate("t=>[Math.round(performance.now()-t),Math.round(maxLag),(document.querySelector('#app').innerText.match(/[۰-۹]+ نتیجه/)||[''])[0],document.querySelectorAll('.card.dc').length]",t)
      print(q,'total ms, freeze ms, count, cards:',r)
      if want:ok(r[2]==want and r[3]==1,'finds the single matching document')
      else:ok(r[3]<=60,'results are paged')
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
