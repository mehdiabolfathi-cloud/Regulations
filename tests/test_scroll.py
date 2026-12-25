"""Touch scrolling on the reading page: toolbar closes, blue line follows the zoom buttons, no jump back."""
import asyncio,functools,http.server,threading,os
from playwright.async_api import async_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''):print('PASS' if c else 'FAIL',n,x)
STATE="""()=>({y:Math.round(scrollY),act:V.act,tb:[...document.querySelectorAll('.art .tb')].filter(e=>e.style.display!=='none').length,lr:document.querySelector('.art.lr .art-t')?.dataset.k,c:centerCard(),note:!!document.querySelector('textarea[data-nk]'),edit:!!document.querySelector('#ae_t')})"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for n in (80,1200):
      c=await b.new_context(viewport={'width':390,'height':800},has_touch=True,is_mobile=True)
      a=await c.new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)))
      await a.goto('http://127.0.0.1:%d/index.html'%srv.server_port);await a.wait_for_timeout(2500)
      await a.evaluate("""n=>{S.docs=[{id:'t1',title:'آزمایش',type:'قانون',cat:'مدنی',text:Array.from({length:n},(_,i)=>'ماده '+(i+1)+' - '+'متن آزمایشی قانون. '.repeat(1+(i*7)%23)).join('\\n'),links:[],atts:[],_mig:1}];go('doc',{doc:'t1'})}""",n)
      await a.wait_for_timeout(800);cdp=await c.new_cdp_session(a)
      async def swipe(d,speed):
        step=20 if speed<2000 else 100
        for _ in range(max(1,round(d/400))):
          T=lambda t,y:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[] if y is None else [{'x':195,'y':y}]})
          await T('touchStart',650)
          for y in range(650-step,249,-step):
            await T('touchMove',y);await a.wait_for_timeout(16)
          await T('touchEnd',None);await a.wait_for_timeout(60)
      async def tap(i):
        await a.evaluate("i=>document.querySelector('.art-t[data-k=t1_'+i+']').scrollIntoView({block:'center'})",i);await a.wait_for_timeout(500)
        await a.locator('.art-t[data-k=t1_%d]'%i).click(position={'x':50,'y':8});await a.wait_for_timeout(300)
      for speed,name in ((800,'slow'),(9000,'fast')):
        await tap(20);s0=await a.evaluate(STATE);ok(f'{n} {name}: tap opens tools',s0['act']=='t1_20' and s0['tb']==1)
        await a.evaluate("window.T=[];window.H=()=>T.push(scrollY);addEventListener('scroll',H)")
        await swipe(1500,speed);await a.wait_for_timeout(1500);s=await a.evaluate(STATE)
        back=await a.evaluate("(()=>{removeEventListener('scroll',H);let m=0,w=0;for(const y of T){m=Math.max(m,y);w=Math.max(w,m-y)}return Math.round(w)})()")
        ok(f'{n} {name}: tools closed',s['act'] is None and s['tb']==0)
        ok(f'{n} {name}: blue line at zoom buttons',s['lr']==s['c'],(s['lr'],s['c']))
        ok(f'{n} {name}: no jump back',back<60 and s['y']>s0['y']+700,(back,s['y']-s0['y']))
      await tap(30);await a.locator('[data-tb=t1_30] [data-a=nt]').click();await a.wait_for_timeout(300)
      await swipe(600,800);await a.wait_for_timeout(600);ok(f'{n}: empty note closes',not (await a.evaluate(STATE))['note'])
      await tap(30);await a.locator('[data-tb=t1_30] [data-a=nt]').click();await a.locator('textarea[data-nk=t1_30]').fill('پیش‌نویس')
      await swipe(600,800);await a.wait_for_timeout(600);s=await a.evaluate(STATE);ok(f'{n}: unsaved note stays open',s['note'] and s['act']=='t1_30')
      await a.evaluate("H.ntclose2('t1_30')");await tap(40);await a.locator('[data-tb=t1_40] [data-a=aedit]').click();await a.locator('#mb0').click();await a.wait_for_timeout(300)
      await swipe(600,800);await a.wait_for_timeout(600);ok(f'{n}: edit box stays open',(await a.evaluate(STATE))['edit'])
      ok(f'{n}: no page errors',not errs,errs);await c.close()
    await b.close()
asyncio.run(main())
