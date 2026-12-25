"""Bug 5: success must mean the transaction really committed."""
exec(open(__file__.replace('test_idb','test_boot')).read().split('async def main')[0])
ABORT="""(()=>{const o=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...a){const q=o.apply(this,a),t=this.transaction;q.addEventListener('success',()=>t.abort());return q}})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block')).new_page();await a.goto(U);await a.wait_for_timeout(1800)
    ok(await a.evaluate("idb('put','x',1).then(()=>idb('get','x'))")==1,'normal write')
    await a.evaluate(ABORT)
    ok(await a.evaluate("idb('put','y',1).then(()=>'resolved',()=>'rejected')")=='rejected','abort after request success is an error')
    ok(await a.evaluate("S.notes.n='1';Promise.all([persistNow(),persistNow()]).then(r=>r.join())")=='false,false','concurrent callers both get the failure')
    ok(await a.evaluate("getComputedStyle($('#modal')).display!=='none'"),'warning shown')
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
