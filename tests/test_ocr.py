"""Conversion: cancel on leaving, insert at the cursor, sideways photo turned, Word selectable."""
exec(open(__file__.replace('test_ocr','test_boot')).read().split('\nasync def main')[0])
STUB="""_lib.tess='cdn';window.LOG=[];window.DELAY=200;window.CONF=()=>90;
window.Tesseract={createWorker:async()=>({recognize:async(c)=>{LOG.push([c.width,c.height]);await new Promise(r=>setTimeout(r,DELAY));return {data:{text:'متن عکس',confidence:CONF(c)}}},terminate:async()=>LOG.push('stop')})};"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block',viewport={'width':390,'height':800})).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto(U);await w(2500);await a.evaluate(STUB)
    await a.evaluate("""S.docs=[{id:'a',title:'T',type:'قانون',cat:'',numA:'',numB:'',other:'',source:'',dd:'',mm:'',yy:'',dd2:'',mm2:'',yy2:'',links:[],atts:[],_mig:1,text:'سطر اول\\nسطر دوم'}];render();save();go('settings');H.dedit('a')""");await w(800)
    if await a.locator('#mok').is_visible(): await a.click('#mok');await w(500)
    ok('wordprocessingml' in await a.get_attribute('#f_af','accept'),'Word files can be chosen')
    png=await a.evaluate("(()=>{const c=document.createElement('canvas');c.width=1600;c.height=900;return c.toDataURL().split(',')[1]})()")
    img={'name':'p.png','mimeType':'image/png','buffer':__import__('base64').b64decode(png)}
    await a.evaluate("const t=$('#f_x');t.focus();t.setSelectionRange(8,8)")
    await a.set_input_files('#f_af',files=[img]);await w(1500);v=await a.input_value('#f_x');ok(v=='سطر اول\nمتن عکس\nسطر دوم','inserted at the cursor %r'%v)
    await a.evaluate("DELAY=4000;LOG.length=0");await a.set_input_files('#f_af',files=[img]);await w(700);ok(await a.locator('#ocrbar').count()==1,'progress with cancel shown')
    await a.evaluate("go('home')");await w(900);ok(await a.locator('#ocrbar').count()==0 and 'stop' in await a.evaluate("LOG"),'leaving stops the conversion')
    await a.evaluate("DELAY=50;CONF=c=>c.width<c.height?92:30;LOG.length=0;_ocrWorker=null")
    t=await a.evaluate("async b=>{const f=new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],'p.png',{type:'image/png'});await ocrRun(()=>true,()=>f2t(f));return LOG.filter(x=>x!=='stop')}",png)
    ok(t[0][0]>t[0][1] and t[-1][0]<t[-1][1] and max(t[-1])>=1200,'sideways photo turned %r'%t)
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
