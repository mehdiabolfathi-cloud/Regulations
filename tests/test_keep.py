"""The card stays where it is after saving, editing, noting and zooming."""
import asyncio,functools,http.server,threading,os
from playwright.async_api import async_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''):print('PASS' if c else 'FAIL',n,x)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for n in (80,1200):
      c=await b.new_context(viewport={'width':390,'height':800},has_touch=True,is_mobile=True)
      a=await c.new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)))
      await a.goto('http://127.0.0.1:%d/index.html'%srv.server_port);await a.wait_for_timeout(2500)
      await a.evaluate("""n=>{S.docs=[{id:'t1',title:'آزمایش',type:'قانون',cat:'مدنی',numA:'',numB:'',other:'',source:'',dd:'',mm:'',yy:'',dd2:'',mm2:'',yy2:'',text:Array.from({length:n},(_,i)=>'ماده '+(i+1)+' - '+'متن آزمایشی قانون. '.repeat(1+(i*7)%23)).join('\\n'),links:[],atts:[],_mig:1}];go('doc',{doc:'t1'})}""",n)
      await a.wait_for_timeout(800)
      pos=lambda k:a.evaluate("k=>Math.round(cardOf(k).getBoundingClientRect().top)",k)
      btn=lambda k,x:a.locator('[data-tb=%s] [data-a=%s]'%(k,x)).click()
      async def tap(i):
        await a.evaluate("i=>{V.act=null;render();document.querySelector('.art-t[data-k=t1_'+i+']').scrollIntoView({block:'center'})}",i);await a.wait_for_timeout(600)
        await a.locator('.art-t[data-k=t1_%d]'%i).click(position={'x':50,'y':8});await a.wait_for_timeout(500);return 't1_%d'%i
      async def check(name,k,t0):
        await a.wait_for_timeout(1000);t=await pos(k);ok(f'{n}: {name}',abs(t-t0)<=3,(t0,t))
      k=await tap(40);t=await pos(k);await btn(k,'bm');await check('bookmark',k,t)
      await btn(k,'aedit');t=await pos(k);await a.locator('#mb0').click();await check('open edit box',k,t)
      t=await pos(k);await a.locator('[data-a=aecancel]').click();await check('cancel edit',k,t)
      await btn(k,'aedit');await a.locator('#mb0').click();await a.locator('#ae_t').fill('ماده 41 - متن ویرایش‌شده.\nسطر دوم.');t=await pos(k);await a.locator('[data-a=aesave]').click();await check('save article',k,t)
      k=await tap(50);await btn(k,'nt');await a.locator('textarea[data-nk=%s]'%k).fill('یادداشت من');t=await pos(k);await a.locator('[data-a=ntsave]').click();await check('save note',k,t)
      t=await pos(k);await a.locator('#zfab [data-a=zi]').evaluate("e=>e.click()");await check('zoom',k,t)
      async def fulledit(save):
        k=await tap(60);t=await pos(k)
        await a.evaluate("H.dedit('t1')");await a.locator('#mok').click();await a.wait_for_timeout(300)
        if save:
          v=await a.locator('#f_x').input_value();await a.locator('#f_x').fill('ماده 0 - ماده تازه.\n'+v)
          await a.evaluate("H.savef()");await a.locator('#mok').click();k2='t1_61'
        else:
          await a.evaluate("H.sback()");await a.locator('#mb1').click();k2=k
        await a.wait_for_timeout(1200);ok(f'{n}: full edit {"save" if save else "leave"} returns to reading',await a.evaluate("V.page")=='doc')
        await check(f'full edit {"save" if save else "leave"} same place',k2,t)
      await fulledit(False);await fulledit(True)
      ok(f'{n}: no page errors',not errs,errs);await c.close()
    await b.close()
asyncio.run(main())
