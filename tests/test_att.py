"""Files on a card: add, show, follow the article when text is edited, backup and restore, delete."""
exec(open(__file__.replace('test_att','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();c=await b.new_context(service_workers='block',viewport={'width':390,'height':800},accept_downloads=True);await c.add_init_script('delete window.showSaveFilePicker')
    a=await c.new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto(U);await w(2500)
    await a.evaluate("""S.docs=[{id:'a',title:'T',type:'قانون',cat:'',numA:'',numB:'',other:'',source:'',dd:'',mm:'',yy:'',dd2:'',mm2:'',yy2:'',links:[],atts:[],_mig:1,text:'ماده ۱ - یک.\\nماده ۲ - دو.'}];render();save();go('doc',{doc:'a'})""");await w(900)
    await a.click('.art-t[data-k=a_1]',position={'x':50,'y':8});await w(400)
    async with a.expect_file_chooser() as fc: await a.click('[data-tb=a_1] [data-a=catt]')
    await (await fc.value).set_files({'name':'x.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.4 '+b'a'*3000});await w(900)
    ok(await a.locator('[data-ca=a_1] [data-a=att]').count()==1,'attached and listed on the card');await a.screenshot(path='/tmp/a.png')
    await a.evaluate("go('settings');V.edit=JSON.parse(JSON.stringify(S.docs[0]));V.edit.text='ماده ۰ - تازه.\\n'+V.edit.text;doSave()");await w(1200)
    ok(await a.evaluate("S.docs[0].atts[0].k")==2,'follows its article after editing')
    async with a.expect_download() as d: await a.evaluate("go('settings');V.sa='backup';render()") or await a.click('[data-a=bk]')
    z=open(await (await d.value).path(),'rb').read()
    await a.evaluate("async()=>{await idb('delete',S.docs[0].atts[0].id);S.docs=[];save();render()}");await w(600)
    await a.set_input_files('#rf',files=[{'name':'b.zip','mimeType':'application/zip','buffer':z}]);await w(1500)
    for i in range(2):
        if await a.locator('#mb0').is_visible(): await a.click('#mb0');await w(1200)
    r=await a.evaluate("async()=>[S.docs[0].atts[0].k,(await idb('get',S.docs[0].atts[0].id))?.size]");ok(r==[2,3009],'backup and restore keep the file %r'%r)
    await a.evaluate("document.getElementById('modal').style.display='none';go('doc',{doc:'a'})");await w(900)
    await a.click('[data-ca=a_2] [data-a=cattdel]');await a.click('#mb0');await w(500);ok(await a.evaluate("S.docs[0].atts.length")==0,'deleted')
    r=await a.evaluate("async()=>{const c=document.createElement('canvas');c.width=c.height=3000;const x=c.getContext('2d'),d=x.createImageData(3000,3000);for(let i=0;i<d.data.length;i++)d.data[i]=Math.random()*256;x.putImageData(d,0,0);const f=new File([await new Promise(r=>c.toBlob(r,'image/png'))],'p.png',{type:'image/png'});const s=await smallImage(f);const m=await createImageBitmap(s);return [s.size<f.size,m.width,s.name]}");ok(r==[True,2000,'p.jpg'],'photo compressed %r'%r)
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
