"""Persian digits and «ی» on import, save and print; notes and bookmarks must not move."""
exec(open(__file__.replace('test_fa','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block')).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto(U);await w(2500)
    r=await a.evaluate("faClean('ماده 12 و ٣٤ مالي https://a.ir/x12 a@b.com ISO 9001 H2O')");ok(r=='ماده ۱۲ و ۳۴ مالی https://a.ir/x12 a@b.com ISO 9001 H2O','conversion rules %r'%r)
    T='\\n'.join('ماده %d - متن مالي شماره %d.'%(i,i*10) for i in range(1,7))
    await a.evaluate("""t=>{S.docs=[{id:'a',title:'قانون 1',type:'قانون',cat:'',numA:'',numB:'',other:'',source:'',dd:'',mm:'',yy:'',dd2:'',mm2:'',yy2:'',links:[],atts:[],_mig:1,text:t}];S.notes={a_1:'دو',a_3:'چهار'};S.bm={a_4:1};render();save()}""",T.replace('\\n','\n'))
    old=await a.evaluate("docText(S.docs[0])");ok('مالی' in old and 'ماده ۱ ' in old and 'ي' not in old,'print of old documents is converted')
    await a.evaluate("go('settings')");await w(500)
    await a.evaluate("async()=>{V.edit=JSON.parse(JSON.stringify(S.docs[0]));V.edit.text=V.edit.text.replace('ماده 3 - متن','ماده 3 - متن تازه');await doSave()}");await w(800)
    s=await a.evaluate("[S.docs[0].title,artsOf(S.docs[0].text).length,/[0-9ي]/.test(S.docs[0].text),S.notes,Object.keys(S.bm)]")
    ok(s[0]=='قانون ۱' and s[1]==6 and not s[2],'saved text converted %r'%s[:3]);ok(s[3]=={'a_1':'دو','a_3':'چهار'} and s[4]==['a_4'],'notes and bookmarks stay on their articles %r'%s[3:])
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
