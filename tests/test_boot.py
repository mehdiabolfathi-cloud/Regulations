"""Acceptance tests for bug 2: a storage failure must never lose or replace saved data."""
import asyncio,functools,http.server,json,threading,os,sys
from playwright.async_api import async_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
U='http://127.0.0.1:%d/index.html'%srv.server_port
NOIDB="IDBFactory.prototype.open=()=>{throw new Error('temp')}"
OLD=json.dumps({'docs':[{'id':'o1','title':'t','type':'قانون','cat':'مدنی','text':'ماده ۱- الف'}],'notes':{'o1_0':'n'}})
SEEDOLD="if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('qv2',%s)}"%json.dumps(OLD)
fails=[]
def ok(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c:fails.append(m)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    ctx=lambda:b.new_context(service_workers='block')
    async def page(c,init=None):
        a=await c.new_page()
        if init:await a.add_init_script(init)
        await a.goto(U);await a.wait_for_timeout(1800);return a
    locked=lambda a:a.evaluate("!!document.querySelector('#lockbox')")
    notes=lambda a:a.evaluate("JSON.stringify(S.notes)")
    c=await ctx();a=await page(c);ok(not await locked(a),'fresh start is not locked')
    await a.evaluate("S.notes.k='keep';save()");await a.wait_for_timeout(700);await a.close()
    a=await page(c,NOIDB);ok(await locked(a),'IndexedDB error after use: locked warning')
    await a.evaluate("S.notes.z='x';save()");ok(await a.evaluate("localStorage.getItem('qv2')===null"),'locked: nothing written');await a.close()
    a=await page(c);ok('keep' in await notes(a),'data intact after recovery')
    await a.wait_for_timeout(900);await a.evaluate("idb('put','__state',{notes:S.notes,order:['missing']})");await a.close()
    a=await page(c);ok(await locked(a),'incomplete data: locked');await c.close()
    c=await ctx();a=await page(c,SEEDOLD+';'+NOIDB)
    ok(not await locked(a) and await a.evaluate("S.docs.length===1&&!useIdb"),'old data + IndexedDB error: works from localStorage')
    await a.evaluate("S.notes.n2='b';save()");ok(await a.evaluate("localStorage.getItem('qv2').includes('n2')"),'saved to localStorage');await c.close()
    c=await ctx();a=await page(c,SEEDOLD+";IDBObjectStore.prototype.put=()=>{throw new Error('full')}")
    ok(await a.evaluate("!useIdb&&S.docs.length===1&&!!localStorage.getItem('qv2')"),'failed migration keeps localStorage');await c.close()
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
