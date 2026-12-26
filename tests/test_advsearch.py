"""Home searches titles only; advanced search covers article text, loose titles and the issuing body."""
exec(open(__file__.replace('test_advsearch','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block')).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto(U);await w(2500)
    await a.evaluate("""const m=(id,title,source,text)=>({id,title,source,text,type:'آیین‌نامه',cat:'',numA:'',numB:'',other:'',dd:'',mm:'',yy:'',dd2:'',mm2:'',yy2:'',links:[],atts:[],_mig:1});
      S.docs=[m('a','آئین دادرسی مدنی','هیأت وزیران','ماده ۱ - خواهان باید دادخواست بدهد.'),m('b','قانون تجارت','مجلس','ماده ۱ - تاجر.\\nماده ۲ - دادخواست ورشکستگی.')];render();save()""")
    await a.fill('#q','دادخواست');await w(900);ok(await a.locator('.card.dc').count()==0,'home ignores article text')
    await a.fill('#q','تجارت');await w(900);ok(await a.locator('.card.dc').count()==1,'home finds a title')
    await a.click('#bnav [data-v=advsearch]');await w(500)
    labels=await a.evaluate("[...document.querySelectorAll('#app .card .mu')].map(e=>e.textContent).slice(0,3)");ok(labels==['عنوان یا متن:','شماره:','مرجع صدور:'],'field order %r'%labels)
    async def q(t='',src=''):
        await a.fill('#aq_t',t);await a.fill('#aq_src',src);await a.click('[data-a=aqsearch]');await w(1500)
        return await a.evaluate("[...document.querySelectorAll('.card.dc')].map(e=>e.dataset.v).join()")
    r=await q('دادخواست');ok(r=='a,b','article text %r'%r)
    r=await q('مدنی آیین');ok(r=='a','title words in any order and spelling %r'%r)
    r=await q(src='وزیران');ok(r=='a','issuing body %r'%r)
    r=await q('دادخواست','مجلس');ok(r=='b','text and issuing body together %r'%r)
    await a.click('.card.dc[data-v=b]');await w(900);s=await a.evaluate("[V.page,V.ds]");ok(s==['doc','دادخواست'],'a result opens with the search %r'%s)
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
