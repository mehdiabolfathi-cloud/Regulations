"""Branches: open/close level by level, remembered, jumps reveal, big documents."""
exec(open(__file__.replace('test_tree','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block',viewport={'width':390,'height':800},has_touch=True)).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto(U);await w(2500)
    await a.evaluate("""S.docs=[{id:'a',title:'T',type:'قانون',cat:'',links:[],atts:[],_mig:1,text:'مقدمه\\n'+'متن مقدمه. '.repeat(40)+'\\n\\nکتاب اول\\n\\nباب اول\\nماده ۱ - یک.\\nماده ۲ - دو.\\nباب دوم\\n\\nماده ۳ - سه.\\n\\nکتاب دوم\\n\\nفصل اول\\n\\nماده ۴ - چهار.'}];S.notes={a_1:'x'};render();save();go('doc',{doc:'a'})""");await w(900)
    vis=lambda:a.evaluate("[...document.querySelectorAll('#arts .art')].filter(e=>e.offsetHeight&&!e.classList.contains('intro')).map(e=>(e.querySelector('.art-t,.vt').textContent.split(' - ')[0]).split('\\n')[0].trim())")
    async def tap(text):
        await a.locator('#arts .art.tn:visible, #arts .art.intro',has_text=text).first.click(position={'x':250,'y':12});await w(400)
    r=await vis();ok(r==['کتاب اول','کتاب دوم'],'only the top level at first %r'%r)
    h=await a.evaluate("document.querySelector('.art.intro').offsetHeight");await tap('متن مقدمه');h2=await a.evaluate("document.querySelector('.art.intro').offsetHeight");ok(h2>h*2,'introduction opens fully %d>%d'%(h2,h))
    await tap('کتاب اول');r=await vis();ok(r==['کتاب اول','باب اول','باب دوم','کتاب دوم'],'next level (glued heading too) %r'%r)
    await tap('باب اول');r=await vis();ok('ماده ۱' in r and 'ماده ۲' in r and 'ماده ۳' not in r,'its articles only %r'%r)
    await tap('باب دوم');r=await vis();ok('ماده ۱' in r and 'ماده ۳' in r,'others stay open %r'%r);await a.screenshot(path='/tmp/tr.png')
    await tap('کتاب اول');await tap('کتاب اول');r=await vis();ok(r==['کتاب اول','باب اول','باب دوم','کتاب دوم'],'closing a branch closes what is under it %r'%r)
    await tap('کتاب دوم');await tap('فصل اول');ok('ماده ۴' in await vis(),'level skipping')
    await a.evaluate("go('home')");await w(400);await a.evaluate("go('doc',{doc:'a'})");await w(1200);ok('ماده ۴' in await vis(),'open branches remembered')
    await a.evaluate("S.tree={};render();H.mkopen('a_3')");await w(1500);k=await a.evaluate("(()=>{const e=cardOf('a_3');return e.offsetHeight>0})()");ok(k,'a jump opens the way to the article')
    await a.locator('#arts .art.tn:visible .tmore').first.click();await w(400);ok(await a.locator('.art.tn.act .tb').is_visible(),'heading tools from the three dots')
    ok(await a.evaluate("artsOf(S.docs[0].text).length")==8 and await a.evaluate("S.notes.a_1")=='x','text and numbering untouched')
    await a.evaluate("go('settings');H.dedit('a')");await w(800)
    if await a.locator('#mok').is_visible(): await a.click('#mok');await w(500)
    bx=await a.evaluate("[...document.querySelectorAll('.fbtns>*')].map(e=>{const r=e.getBoundingClientRect();return [e.getAttribute('aria-label'),Math.round(r.x),Math.round(r.width),Math.round(r.height)]})")
    ok([x[0] for x in sorted(bx,key=lambda x:-x[1])]==['باز کردن متن','فایل به متن','گفتار','دوربین','افزودن لینک','افزودن پیوست','برگرداندن'] and len({(x[2],x[3]) for x in bx})==1,'form buttons order and size %r'%bx)
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
