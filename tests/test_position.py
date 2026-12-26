"""Stage 10: each document reopens at the same article and offset, also after restarting the app."""
exec(open(__file__.replace('test_position','test_boot')).read().split('\nasync def main')[0])
WHERE="()=>{const t=[...document.querySelectorAll('.art-t[data-k]')].find(t=>t.closest('.art').getBoundingClientRect().bottom>80);return [V.page,t&&t.dataset.k,t&&Math.round(t.closest('.art').getBoundingClientRect().top)]}"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block',viewport={'width':390,'height':800})).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)))
    await a.goto(U);await a.wait_for_timeout(1800)
    await a.evaluate("""S.docs=['a','b'].map(d=>({id:d,title:'T'+d,type:'قانون',cat:'',links:[],atts:[],_mig:1,text:Array.from({length:200},(_,i)=>'ماده '+(i+1)+'- '+d+' '+'متن '.repeat(5+(i*7)%60)).join('\\n')}));render();persistNow()""")
    async def openDoc(d):
        await a.click('.card.dc[data-v=%s]'%d);await a.wait_for_timeout(1200)
    async def read(n):
        for _ in range(3):
            await a.evaluate("n=>{const e=document.querySelectorAll('.art-t[data-k]')[n].closest('.art');scrollBy(0,e.getBoundingClientRect().top+30)}",n);await a.wait_for_timeout(200)
        await a.wait_for_timeout(800);return await a.evaluate(WHERE)
    async def home():
        await a.evaluate("go('home')");await a.wait_for_timeout(500)
    same=lambda x,y:x[0]==y[0]=='doc' and x[1]==y[1] and abs(x[2]-y[2])<=4
    await openDoc('a');A=await read(120);await home();await openDoc('b');B=await read(60);await home()
    await openDoc('a');r=await a.evaluate(WHERE);ok(same(r,A),'A kept its place after reading B %r %r'%(A,r))
    await home();await openDoc('b');r=await a.evaluate(WHERE);ok(same(r,B),'B kept its place %r %r'%(B,r))
    await a.wait_for_timeout(800);await a.reload();await a.wait_for_timeout(3500);ok(await a.evaluate('V.page')=='home','the app opens on the home page');await a.click('#bnav [data-v=lastread]');await a.wait_for_timeout(1500);r=await a.evaluate(WHERE);ok(same(r,B),'last read opens at the same place %r'%r)
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
