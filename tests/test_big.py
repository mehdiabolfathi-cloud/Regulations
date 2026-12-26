"""5000 articles: grouped cards keep every feature working and the page stays responsive."""
import asyncio,functools,http.server,threading,os
from playwright.async_api import async_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''):print('PASS' if c else 'FAIL',n,x,flush=True)
INVIEW="k=>{const r=cardOf(k).getBoundingClientRect();return r.top<innerHeight-80&&r.bottom>80}"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();c=await b.new_context(viewport={'width':390,'height':800},has_touch=True,is_mobile=True);a=await c.new_page()
    errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto('http://127.0.0.1:%d/index.html'%srv.server_port);await w(2500)
    await a.evaluate("""S.docs=[{id:'t1',title:'آزمایش',type:'قانون',cat:'مدنی',numA:'',numB:'',other:'',source:'',dd:'',mm:'',yy:'',dd2:'',mm2:'',yy2:'',text:Array.from({length:5000},(_,i)=>(i%500==0?'کتاب '+(i/500+1)+'\\n\\n':'')+'ماده '+(i+1)+' - '+'متن آزمایشی قانون. '.repeat(1+(i*7)%23)+(i==4321?'واژه‌یکتا':'')).join('\\n'),links:[],atts:[],_mig:1}];save();go('doc',{doc:'t1'})""");await w(1500)
    n=await a.evaluate("[document.querySelectorAll('.art-t[data-k]').length,artsOf(find('t1').text).length,document.querySelectorAll('.ag').length]")
    ok('every card is present',n[0]>=n[1] and n[2]>100,n)
    keys=await a.evaluate("[...document.querySelectorAll('.art-t[data-k]')].map(e=>e.dataset.k)")
    for i in (3000,4999,40):
      k=keys[i];await a.evaluate("k=>H.mkopen(k)",k);await w(1500);ok(f'jump to article {i}',await a.evaluate(INVIEW,k))
    # reopen at the saved place
    for i in (2500,4800):
      k=keys[i];await a.evaluate("k=>cardOf(k).scrollIntoView()",k);await w(1200);await a.mouse.wheel(0,-60);await w(1200)
      y=await a.evaluate("k=>Math.round(cardOf(k).getBoundingClientRect().top)",k)
      await a.evaluate("go('home')");await w(700);await a.evaluate("go('doc',{doc:'t1'})");await w(1600)
      y2=await a.evaluate("k=>Math.round(cardOf(k).getBoundingClientRect().top)",k);ok(f'reopen at article {i}',abs(y2-y)<=3,(y,y2))
    # scrolling up through parts that were never drawn must not jump
    await a.evaluate("k=>H.mkopen(k)",keys[3500]);await w(1500);worst=0
    for _ in range(40):
      await a.evaluate("window.R=cardOf(centerCard());window.T=R.getBoundingClientRect().top");await a.mouse.wheel(0,-500);await w(150)
      d=await a.evaluate("R.getBoundingClientRect().top-T");worst=max(worst,abs(d-500))
    ok('no jumping while scrolling up',worst<=40,round(worst))
    s=await a.evaluate("({c:centerCard(),t:topCard()})");ok('cards under the buttons found',bool(s['c']) and bool(s['t']) and await a.evaluate(INVIEW,s['t']),s)
    await a.locator('#dq').fill('واژه‌یکتا');await w(1200);m=await a.evaluate("document.querySelectorAll('#arts .art-t[data-k]').length");ok('search inside the text',m==1,m)
    await a.locator('#dq').fill('');await w(1200);ok('search cleared',await a.evaluate("document.querySelectorAll('#arts .art-t[data-k]').length")==n[0])
    await a.evaluate("k=>H.mkopen(k)",keys[1000]);await w(1500);await a.screenshot(path='/tmp/big.png')
    ok('no page errors',not errs,errs);await b.close()
asyncio.run(main())
