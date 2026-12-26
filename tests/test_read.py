"""Stage 8.2: every reading path works when texts are not in memory."""
exec(open(__file__.replace('test_read','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block')).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)))
    await a.goto(U);await a.wait_for_timeout(1800)
    await a.evaluate("""S.docs=['a','b'].map(i=>({id:i,title:'T'+i,type:'قانون',cat:'',text:'ماده ۱- واژه'+i+' خاص',links:[],atts:[],_mig:1}));S.notes={a_0:'note'};S.bm={b_0:1};persistNow()""")
    async def fresh(page='home'):
        await a.evaluate("p=>{V.page='home';V.doc=null;V.q='';render();return persistNow().then(()=>unloadText())}",page)
    await fresh();ok(await a.evaluate("S.docs.every(d=>!hasText(d))"),'texts unloaded, home renders without them')
    await a.click('.card.dc[data-v=a]');await a.wait_for_timeout(600)
    ok('واژهa' in await a.inner_text('#app'),'open a document');ok(await a.evaluate("!hasText(S.docs[1])"),'other document stays unloaded')
    for pg,want in [('doc','واژهb'),('notes','note'),('marks',''),('advsearch',''),('backup','')]:
        await fresh();await a.evaluate("p=>{V.page=p;V.doc=p==='doc'?'b':null;render()}",pg);await a.wait_for_timeout(500)
        ok(want in await a.inner_text('#app'),'page '+pg)
    await fresh();await a.evaluate("SX.sent.clear()");await a.evaluate("go('advsearch')");await a.fill('#aq_t','واژهb');await a.click('[data-a=aqsearch]');await a.wait_for_timeout(1500)
    ok(await a.locator('.card.dc').count()==1 and await a.evaluate("!hasText(S.docs[0])&&!SX.dead"),'worker searches unloaded texts by itself')
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
