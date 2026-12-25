"""Acceptance test for bug 3: restoring must never silently replace newer data."""
exec(open(__file__.replace('test_restore','test_boot')).read().split('async def main')[0])
SET="""(async()=>{S.docs=[{id:'d',title:'t',type:'قانون',cat:'',text:'ماده ۱- الف\\nماده ۲- ب',links:[],atts:[],_mig:1}];S.notes={d_1:'new note'};S.lc=Date.now();render();
const old={app:'qavanin',S:{lc:1,docs:[{id:'d',title:'t',type:'قانون',text:'ماده ۲- ب'}],notes:{d_0:'old note',d_i:'intro'}},files:{}};
await restore(new File([JSON.stringify(old)],'b.json'))})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for name,clicks,want in [('cancel',['#mb3'],'new note'),('add only',['#mb0'],'new note'),('merge',['#mb1'],'new note\n— از پشتیبان —\nold note'),('replace',['#mb2','#mb0'],'old note')]:
      c=await b.new_context(service_workers='block');a=await c.new_page();await a.goto(U);await a.wait_for_timeout(1800)
      await a.evaluate(SET);await a.wait_for_timeout(300)
      ok(await a.evaluate("S.notes.d_1")=='new note' and await a.locator('#mb3').is_visible(),name+': asks first, nothing changed yet')
      for x in clicks:await a.click(x);await a.wait_for_timeout(700)
      k='d_0' if name=='replace' else 'd_1'
      got=await a.evaluate("k=>S.notes[k]",k);ok(got==want,name+': note result %r'%got)
      if name!='cancel':ok(await a.evaluate("(S.autoList||[]).length===1"),name+': safety copy made')
      await c.close()
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
