"""Notes grouped by document; fonts; no rotation or pull to refresh."""
exec(open(__file__.replace('test_notes','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block',viewport={'width':390,'height':800})).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto(U);await w(2500)
    await a.evaluate("""const m=(id,title)=>({id,title,type:'قانون',cat:'',links:[],atts:[],_mig:1,text:'ماده ۱ - یک.\\nماده ۲ - دو.'});S.docs=[m('a','قانون الف'),m('b','قانون ب')];S.notes={a_0:'x',a_1:'y',b_0:'z'};render();save();go('notes')""");await w(900)
    ok(await a.locator('[data-a=ndoc]').count()==2 and await a.locator('[data-a=ntdel]').count()==0,'documents first')
    await a.click('[data-a=ndoc][data-v=a]');await w(600);ok(await a.locator('[data-a=ntdel]').count()==2,'only that document')
    await a.click('[data-a=ndoc][data-v=""]');await w(600);ok(await a.locator('.card.dc[data-a=ndoc]').count()==2,'back to all')
    f=await a.evaluate("Object.values(FONTS).map(x=>x[0])");ok(f==['پیش‌فرض','وزیرمتن','ساحل','نوتو سنس'],'fonts %r'%f)
    ok(await a.evaluate("getComputedStyle(document.documentElement).overscrollBehaviorY+getComputedStyle(document.body).overscrollBehaviorY")=='nonenone','no pull to refresh')
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
