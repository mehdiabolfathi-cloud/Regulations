"""Blue line stays inside its card, heading tools fit in one row, bold size, place kept."""
exec(open(__file__.replace('test_line','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block',viewport={'width':360,'height':740},has_touch=True)).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto(U);await w(2500)
    T='\n'.join('ماده %d- متن مقررات عهودی که بر طبق قانون منعقد شده باشد.'%i for i in range(1,11))
    T+='\n\nجلد اول - در اموال\n\nکتاب اول - در بیان اموال و مالکیت بطور کلی\n\n'+'\n\n'.join('باب %d- در حقوق مختلفه\nماده %d- متن.'%(i,i+10) for i in range(1,9))
    await a.evaluate("t=>{S.docs=[{id:'a',title:'قانون مدنی',type:'قانون',cat:'',links:[],atts:[],_mig:1,text:t}];S.fmt={a_0:[{t:'متن',n:0,s:'b'}]};render();save();go('doc',{doc:'a'})}",T);await w(1000)
    await a.evaluate("treeToggle('a_10');treeToggle('a_11')")
    k=await a.evaluate("document.querySelector('.art.tn[data-node=a_10] .art-t').dataset.k")
    await a.evaluate("cardOf('a_10').scrollIntoView({block:'center'});openCard('a_10');markLR('a_10')");await w(500)
    r=await a.evaluate("(()=>{const c=cardOf('a_10'),s=getComputedStyle(c,'::after'),bs=getComputedStyle(c,'::before'),y=[...c.querySelectorAll('.tb>*')].map(e=>e.offsetTop);return [parseFloat(s.height)<=c.offsetHeight,bs.content,new Set(y).size]})()")
    ok(r[2]==1,'heading tools in one row %r'%r[2]);await a.screenshot(path='/tmp/ln.png')
    sz=await a.evaluate("[getComputedStyle(document.querySelector('.art-t .fm-b')).fontSize,getComputedStyle(document.querySelector('.art-t b')).fontSize]");ok(sz[0]==sz[1],'bold size %r'%sz)
    await a.evaluate("document.querySelectorAll('.art.act').forEach(x=>x.classList.remove('act'));V.act=null;syncZfab();render()");await w(400)
    for y in (300,520,700,900):
      await a.evaluate("y=>scrollTo(0,y)",y);await w(300)
      r=await a.evaluate("(()=>{const z=document.querySelector('#zfab').getBoundingClientRect(),k=centerCard(),c=cardOf(k).getBoundingClientRect(),o=Math.min(c.bottom,z.bottom)-Math.max(c.top,z.top);return [k,Math.round(o),Math.round(z.height)]})()")
      ok(r[1]>=r[2]*0.4,'line card is the one at the buttons %r'%r)
      await a.mouse.wheel(0,3);await w(900)
      p0=await a.evaluate("(()=>{const k=centerCard();return [k,Math.round(cardOf(k).getBoundingClientRect().top)]})()")
      await a.evaluate("go('home')");await w(400);await a.click('#bnav [data-v=lastread]');await w(1800)
      p1=await a.evaluate("k=>[document.querySelector('.art.lr .art-t')?.dataset.k,Math.round(cardOf(k).getBoundingClientRect().top)]",p0[0])
      ok(p1[0]==p0[0] and abs(p1[1]-p0[1])<=3,'same card and place after returning %r %r'%(p0,p1))
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
