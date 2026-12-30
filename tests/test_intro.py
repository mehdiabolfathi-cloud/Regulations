"""Introduction card: two lines, «مقدمه» bold, tools back; blue line follows when the screen height changes."""
exec(open(__file__.replace('test_intro','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();c=await b.new_context(service_workers='block',viewport={'width':390,'height':740},has_touch=True);a=await c.new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto(U);await w(2500)
    for name,body in (('plain law','\\n'.join('ماده %d - متن متن متن.'%i for i in range(1,80))),('with headings','فصل اول\\n\\nماده ۱ - متن.')):
      await a.evaluate("t=>{S.tree={};S.docs=[{id:'a',title:'T',type:'قانون',cat:'',links:[],atts:[],_mig:1,text:t}];render();save();go('doc',{doc:'a'})}",('مقدمه\\n'+'متن بلند مقدمه. '*50+'\\n\\n'+body).replace('\\n','\n'));await w(1000)
      m=lambda:a.evaluate("(()=>{const t=document.querySelector('.art.intro .art-t'),lh=parseFloat(getComputedStyle(t.firstElementChild).lineHeight);return [Math.round(t.offsetHeight/lh*10)/10,t.querySelector('b')?.textContent]})()")
      r=await m();ok(abs(r[0]-2)<=.2 and r[1]=='مقدمه',f'{name}: two lines and bold word {r}');await a.screenshot(path='/tmp/in.png')
      await a.click('.art.intro .art-t',position={'x':200,'y':10});await w(400);ok((await m())[0]>5,f'{name}: tap shows all')
      await a.click('.art.intro .art-t',position={'x':200,'y':10});await w(400);ok((await m())[0]<2.3,f'{name}: tap closes')
      await a.click('.art.intro .tmore');await w(400);ok(await a.locator('.art.intro .tb [data-a]').count()>4 and await a.locator('.art.intro .tb').is_visible(),f'{name}: tools are back')
      await a.click('.art.intro .tmore');await w(300);ok(not await a.locator('.art.intro .tb').is_visible(),f'{name}: tools close')
      ok('<span class="fm-b">مقدمه</span>' in await a.evaluate("fullHtml(S.docs[0])"),f'{name}: bold in print')
    await a.evaluate("t=>{S.docs[0].text=t;render()}",'\n'.join('ماده %d - متن متن متن متن.'%i for i in range(1,120)));await w(600)
    await a.mouse.move(200,400);await a.mouse.wheel(0,3000);await w(900);await a.mouse.wheel(0,-600);await w(900)
    for h in (800,740):
      await a.set_viewport_size({'width':390,'height':h});await w(900)
      r=await a.evaluate("[document.querySelector('.art.lr .art-t')?.dataset.k,centerCard()]");ok(r[0]==r[1],'blue line stays at the zoom buttons at height %d %r'%(h,r))
    long_title='فصل اول - '+'در بیان احکام و مقررات مربوط به اموال و مالکیت اشخاص '
    async def load(intro,rest):
        await a.evaluate("t=>{go('home');S.tree={};S.pos={};S.docs=[{id:'a',title:'T',type:'قانون',cat:'',links:[],atts:[],_mig:1,text:t}];render();go('doc',{doc:'a'})}",intro+'\n\n'+rest);await w(900)
    shown=lambda:a.evaluate("[...document.querySelectorAll('#arts .art:not(.intro) .art-t[data-k]')].filter(e=>e.offsetHeight).length")
    await load('مقدمه\nمتن کوتاه.','ماده ۱ - یک.\nماده ۲ - دو.\n\n'+long_title+'\n\nماده ۳ - سه.')
    ok(await shown()==1,'short introduction hides its articles %d'%await shown())
    ov=await a.evaluate("(()=>{const c=[...document.querySelectorAll('.art.tn:not(.intro)')][0],t=c.querySelector('.art-t,.vt'),r=document.createRange();r.selectNodeContents(t);const m=c.querySelector('.tmore').getBoundingClientRect();return [...r.getClientRects()].filter(q=>q.width&&q.left<m.right).length})()")
    ok(ov==0,'long heading clear of the three dots');await a.screenshot(path='/tmp/in.png')
    await a.click('.art.intro .art-t',position={'x':200,'y':10});await w(400);ok(await shown()==3,'tap shows articles up to the first heading %d'%await shown())
    await a.click('.art.intro .art-t',position={'x':200,'y':10});await w(400);ok(await shown()==1,'tap closes them')
    await a.evaluate("H.mkopen('a_1')");await w(1200);ok(await a.evaluate("cardOf('a_1').offsetHeight>0"),'a jump opens the introduction branch')
    await load('مقدمه\n'+'متن بلند مقدمه. '*50,'ماده ۱ - یک.\nماده ۲ - دو.');ok(await shown()==2,'long introduction keeps the articles visible')
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
