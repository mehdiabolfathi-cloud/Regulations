"""Acceptance test for bug 1: two windows must not erase each other's data."""
exec(open(__file__.replace('test_windows','test_boot')).read().split('async def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for name,init in [('normal',None),('frozen old window',"delete window.BroadcastChannel;addEventListener('storage',e=>e.stopImmediatePropagation(),true)")]:
      c=await b.new_context(service_workers='block')
      async def page(i=None):
          a=await c.new_page()
          if i:await a.add_init_script(i)
          await a.goto(U);await a.wait_for_timeout(2000);return a
      a=await page(init);await a.evaluate("S.notes.a='from A';save()")
      if init:await a.wait_for_timeout(700)
      d=await page(init)  # for the normal case A's note is still pending here
      await d.evaluate("S.notes.b='from B';save()");await d.wait_for_timeout(700)
      await a.evaluate("S.notes.stale='late';save()");await a.wait_for_timeout(700)
      n=await d.evaluate("idb('get','__state').then(s=>Object.keys(s.notes).sort().join())")
      ok(n=='a,b',name+': notes of both windows kept, stale write refused (%s)'%n)
      ok(await a.evaluate("!!document.querySelector('#standby')"),name+': old window shows notice')
      await a.close();await d.close();await c.close()
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
