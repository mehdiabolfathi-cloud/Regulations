"""Stage 8.1: unloaded texts can never be lost or left out of a backup."""
exec(open(__file__.replace('test_text','test_boot')).read().split('\nasync def main')[0])
T="ماده ۱- متن اصلی"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();c=await b.new_context(service_workers='block');a=await c.new_page();await a.goto(U);await a.wait_for_timeout(1800)
    await a.evaluate("t=>{S.docs=[{id:'d',title:'old',type:'قانون',cat:'',text:t,links:[],atts:[],_mig:1}];return persistNow()}",T)
    ok(await a.evaluate("unloadText()===1&&!('text' in S.docs[0])"),'text unloaded')
    ok(await a.evaluate("S.docs[0].title='new';persistNow()"),'metadata saved while unloaded')
    ok(await a.evaluate("idb('get','doc:d').then(r=>[r.title,r.text])")==['new',T],'stored text kept')
    ok(await a.evaluate("mkBackup().then(f=>f.text()).then(s=>JSON.parse(s).S.docs[0].text)")==T,'backup contains text')
    ok(await a.evaluate("unloadText();ensureText().then(()=>S.docs[0].text)")==T,'reload of text')
    ok(await a.evaluate("S.docs[0].text='edited';unloadText()===0"),'unsaved edit is never unloaded')
    await a.evaluate("persistNow()")
    ok(await a.evaluate("unloadText();idb('delete','doc:d').then(()=>{S.docs[0].title='x';return persistNow()})") is False,'missing record: save refused')
    ok(await a.evaluate("ensureText().then(()=>'ok',()=>'error')")=='error','missing record: load reports error')
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
