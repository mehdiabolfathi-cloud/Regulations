"""Relate any card (اصل, introduction, 1-1, letters); numbered texts are split on import."""
exec(open(__file__.replace('test_rel','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block',viewport={'width':390,'height':800})).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto(U);await w(2500)
    n=await a.evaluate("splitDoc0(splitItems('۱- تعریف\\n۱-۱ هدف\\nالف) اول\\nب) دوم')).arts.length");ok(n==4,'numbered and lettered items split %d'%n)
    ok(await a.evaluate("splitItems('ماده ۱ - متن:\\nالف) اول')")=='ماده ۱ - متن:\nالف) اول','clauses inside an article stay')
    await a.evaluate("""const m=(id,title,text)=>({id,title,text,type:'قانون',cat:'',links:[],atts:[],_mig:1});S.docs=[m('a','مبدا','ماده ۱ - متن'),m('b','قانون اساسی','مقدمه کوتاه\\n\\nاصل اول\\nحکومت\\n\\nاصل دوم\\nپایه ها')];render();save();go('doc',{doc:'a'})""");await w(900)
    async def relate(q,i):
        await a.evaluate("V.rk='a_0';V.rq='اساسی';V.rPick='';V.rn='';showRel()");await a.click('[data-a=rlpick][data-v=b]')
        if q: await a.fill('#rl_n',q);await w(200)
        await a.click('[data-a=rlvar][data-v="%s"]'%i);await a.screenshot(path='/tmp/r.png');await a.click('[data-a=rladd]');await w(400)
    await relate('دوم',1);await relate('', 'i')
    r=await a.evaluate("[S.rel.a_0,S.rel.a_0.map(k=>rlabel(k).t)]");ok(r[0]==['b_1','b_i'] and 'اصل دوم' in r[1][0],'principle and introduction related %r'%r)
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
