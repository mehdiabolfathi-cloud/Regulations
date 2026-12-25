exec(open('tests/bench.py').read().split('\nasync def main')[0].replace('__file__',"'tests/bench.py'"))
SEED=SEED.replace("w[(i+j*7+k*3)%12]).join(' ')+'.'","w[(i+j*7+k*3)%12]).join(' ')+' '+i+' '+j+'.'")
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(args=['--enable-precise-memory-info']);a=await (await b.new_context(service_workers='block')).new_page();await a.goto(U);await a.wait_for_timeout(1500)
    await a.evaluate(SEED);await a.add_init_script(LAG);s=await a.context.new_cdp_session(a)
    async def heap():
        await s.send('HeapProfiler.collectGarbage');return (await s.send('Runtime.getHeapUsage'))['usedSize']//10**6
    await a.reload();await a.wait_for_function("booted&&S.docs.length===3000",timeout=90000);print('boot ms',await a.evaluate("Math.round(performance.now())"))
    await a.wait_for_timeout(20000)
    print('lazy: unloaded',await a.evaluate("S.docs.filter(d=>!hasText(d)).length"),'main heap MB',await heap(),'worst freeze ms',await a.evaluate("Math.round(maxLag)"))
    await a.evaluate("ensureText().then(()=>0)");print('all loaded: heap MB',await heap())
  srv.shutdown()
asyncio.run(main())
