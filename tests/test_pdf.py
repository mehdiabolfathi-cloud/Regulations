"""Bug 4: line reconstruction, with simulated pdf.js items (no real PDF)."""
exec(open(__file__.replace('test_pdf','test_boot')).read().split('async def main')[0])
T="""(()=>{const it=(str,x,y,w)=>({str,width:w,height:12,transform:[12,0,0,12,x,y]});
const p1=[it('متن اول که بر اساس',100,680,200),it('ماده ۱- ',420,700,60),it('عنوان.',350,700,60),it('ماده ۵ این قانون است.',120,660,180),it('ماده ۲- متن دوم.',300,640,180),it('۳',250,40,8)];
const t=pdfText([pdfLines(p1),pdfLines([it('ماده ۳- متن سوم.',300,700,180)])]);return{t,n:splitDoc(t).arts.length}})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block')).new_page();await a.goto(U);await a.wait_for_timeout(1800)
    r=await a.evaluate(T)
    ok(r['n']==3,'three articles (%d)'%r['n']);ok(r['t'].startswith('ماده ۱- عنوان.\n'),'line order right-to-left')
    ok('اساس ماده ۵' in r['t'],'wrapped reference stays inside its article');ok('\n۳\n' not in r['t'],'page number removed')
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
