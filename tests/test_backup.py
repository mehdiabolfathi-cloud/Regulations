"""Stage 7: chunked ZIP backup round trip, real download, missing part."""
exec(open(__file__.replace('test_backup','test_boot')).read().split('async def main')[0])
import zipfile
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();c=await b.new_context(service_workers='block',accept_downloads=True);a=await c.new_page()
    await a.add_init_script("delete window.showSaveFilePicker");await a.goto(U);await a.wait_for_timeout(1800)
    await a.evaluate("""(async()=>{S.docs=[{id:'d',title:'t',type:'قانون',cat:'',text:'ماده ۱- الف',links:[],atts:[{id:'f1',name:'a'},{id:'f2',name:'b'}],_mig:1}];S.notes={d_0:'n'};
     await idb('put','f1',new Blob([new Uint8Array(3e6).fill(7)],{type:'image/png'}));await idb('put','f2',new Blob([new Uint8Array(2e6).fill(9)],{type:'application/pdf'}));save();render()})()""")
    async with a.expect_download() as dl: await a.evaluate("saveBackup(true)")
    z=zipfile.ZipFile(await (await dl.value).path());ok(z.testzip() is None and {'state.json','files/f1','files/f2'}<=set(z.namelist()),'download is a valid ZIP with attachments')
    n=await a.evaluate("buildBackup(true,2.5e6).then(x=>(window.P2=x.map(p=>new File([p.blob],p.name)),x.length))");ok(n>1,'split into %d parts'%n)
    await a.evaluate("restoreAny([P2[0]])");ok(await a.evaluate("!$('#mb0')||!$('#mb0').offsetParent"),'missing part: refused')
    await a.evaluate("(async()=>{S.docs=[];S.notes={};S.bm={};await idb('delete','f1');await idb('delete','f2');await restoreAny(P2)})()");await a.wait_for_timeout(1500)
    r=await a.evaluate("Promise.all(['f1','f2'].map(k=>idb('get',k))).then(x=>[S.docs.length,S.notes.d_0,x[0]&&x[0].size,x[0]&&x[0].type,x[1]&&x[1].size])")
    ok(r==[1,'n',3000000,'image/png',2000000],'restored from parts %r'%r)
    ok(await a.evaluate("buildBackup(false).then(x=>x[0].blob.size<20000)"),'backup without attachments is small')
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
