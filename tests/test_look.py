"""Heading colours, justify switch (remembered), smaller titles."""
exec(open(__file__.replace('test_look','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block',viewport={'width':390,'height':800})).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto(U);await w(2500)
    await a.evaluate("""S.docs=[{id:'a',title:'قانون نمونه',type:'قانون',cat:'',links:[],atts:[],_mig:1,text:'مقدمه‌ای کوتاه.\\n\\n'+['جلد اول','کتاب اول','باب اول','فصل اول','مبحث اول','قسمت اول','بخش اول','ماده ۱ - '+'متن نمونه قانون برای آزمایش تراز. '.repeat(5)].join('\\n\\n')}];render();save()""")
    await a.evaluate("go('doc',{doc:'a'})");await w(800)
    cols=await a.evaluate("[...document.querySelectorAll('.art.hk')].map(e=>getComputedStyle(e).backgroundColor)");ok(len(cols)==8 and len(set(cols))==8,'intro and seven headings, all different %d'%len(set(cols)))
    await a.evaluate("go('settings');V.sa='view';render()");await w(500);await a.click('#just');await w(900);await a.screenshot(path='/tmp/l1.png')
    await a.reload();await w(3000);ok(await a.evaluate("S.justify===true&&document.documentElement.classList.contains('jst')"),'justify remembered')
    await a.evaluate("S.theme='dark';theme();go('doc',{doc:'a'})");await w(900);ok(await a.evaluate("getComputedStyle(document.querySelector('.art-t')).textAlign")=='justify','text justified');await a.screenshot(path='/tmp/l2.png')
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
