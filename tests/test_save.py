exec(open(__file__.replace('test_save','test_boot')).read().split('async def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block')).new_page();await a.goto(U);await a.wait_for_timeout(1800)
    fill="V.edit={id:'',title:'T',type:'قانون',cat:'',text:'ماده ۱- x',links:[],atts:[],numA:'',numB:'',other:'',source:'',dd:'',mm:'',yy:'',dd2:'',mm2:'',yy2:''};V.pf={};V.rm=[];"
    ok(await a.evaluate(fill+"doSave()") is True,'document saved and committed')
    await a.evaluate("IDBObjectStore.prototype.put=function(){throw new DOMException('q','QuotaExceededError')};0")
    ok(await a.evaluate(fill+"V.edit.atts=[{id:'f1'}];V.pf={f1:new Blob(['a'])};doSave()") is False and await a.evaluate("!!V.edit"),'attachment failure: not reported as saved, form kept')
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
