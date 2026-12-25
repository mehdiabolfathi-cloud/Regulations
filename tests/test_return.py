"""Back from translate / share (also after a restart) and back to the reading page."""
import asyncio,functools,http.server,threading,os
from playwright.async_api import async_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''):print('PASS' if c else 'FAIL',n,x)
VIS="s=>{Object.defineProperty(document,'visibilityState',{value:s,configurable:true});Object.defineProperty(document,'hidden',{value:s==='hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))}"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for n in (80,1200):
      c=await b.new_context(viewport={'width':390,'height':800},has_touch=True,is_mobile=True)
      await c.add_init_script("window.open=()=>null;navigator.share=async()=>{}")
      a=await c.new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)))
      await a.goto('http://127.0.0.1:%d/index.html'%srv.server_port);await a.wait_for_timeout(2500)
      await a.evaluate("""n=>{S.docs=[{id:'t1',title:'آزمایش',type:'قانون',cat:'مدنی',numA:'',numB:'',other:'',source:'',dd:'',mm:'',yy:'',dd2:'',mm2:'',yy2:'',text:Array.from({length:n},(_,i)=>'ماده '+(i+1)+' - '+'متن آزمایشی قانون. '.repeat(1+(i*7)%23)).join('\\n'),links:[],atts:[],_mig:1}];save();go('doc',{doc:'t1'})}""",n)
      await a.wait_for_timeout(800)
      pos=lambda k:a.evaluate("k=>Math.round(cardOf(k).getBoundingClientRect().top)",k)
      state=lambda:a.evaluate("({page:V.page,act:V.act,lr:document.querySelector('.art.lr .art-t')?.dataset.k,c:centerCard(),y:Math.round(scrollY)})")
      async def tap(i):
        await a.evaluate("i=>{V.act=null;render();document.querySelector('.art-t[data-k=t1_'+i+']').scrollIntoView({block:'center'})}",i);await a.wait_for_timeout(600)
        await a.locator('.art-t[data-k=t1_%d]'%i).click(position={'x':50,'y':8});await a.wait_for_timeout(600);return 't1_%d'%i
      btn=lambda k,x:a.locator('[data-tb=%s] [data-a=%s]'%(k,x)).click()
      k=await tap(40);t=await pos(k);await btn(k,'shr');await a.wait_for_timeout(1000);ok(f'{n}: share keeps article',abs(await pos(k)-t)<=3)
      async def translate(i):
        k=await tap(i);t=await pos(k);await btn(k,'trn')
        if await a.locator('#mb0').is_visible(): await a.locator('#mb0').click()
        await a.wait_for_timeout(600);return k,t
      k,t=await translate(50)
      await a.evaluate(VIS,'hidden');await a.evaluate("scrollTo(0,0)");await a.wait_for_timeout(700);await a.evaluate(VIS,'visible');await a.wait_for_timeout(1000)
      s=await state();t2=await pos(k);ok(f'{n}: back from translate',abs(t2-t)<=3 and s['act']==k and s['lr']==k,(t,t2,s['act']))
      k,t=await translate(60);await a.wait_for_timeout(500);await a.reload();await a.wait_for_timeout(4500)
      s=await state();t2=await pos(k) if s['page']=='doc' else None;ok(f'{n}: restart during translate',s['act']==k and abs(t2-t)<=3,(t,t2,s['page']))
      # leave the reading page and return
      await a.evaluate("V.act=null;render();scrollTo(0,0)");await a.wait_for_timeout(300);await a.mouse.wheel(0,2600);await a.wait_for_timeout(1500)
      t0=await state();line=t0['lr'];tl=await pos(line)
      for name,leave,ret in (('page back',"go('marks')","goBack()"),('home then last read',"go('home')","H.lastread()")):
        await a.evaluate(leave);await a.wait_for_timeout(600);await a.evaluate(ret);await a.wait_for_timeout(1500);s=await state()
        ok(f'{n}: {name}: same place',abs(await pos(line)-tl)<=3,(tl,await pos(line)))
        ok(f'{n}: {name}: line at zoom buttons',s['lr']==s['c'],(s['lr'],s['c']))
      await a.evaluate("H.mkopen('t1_70')");await a.wait_for_timeout(1500)
      mid=await a.evaluate("(()=>{const r=cardOf('t1_70').getBoundingClientRect();return r.top<600&&r.bottom>200})()");ok(f'{n}: jump to a chosen article still works',mid)
      ok(f'{n}: no page errors',not errs,errs);await c.close()
    await b.close()
asyncio.run(main())
