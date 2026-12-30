"""Tables: imported from Word, drawn in the card, printed and exported."""
exec(open(__file__.replace('test_table','test_boot')).read().split('\nasync def main')[0])
import io,zipfile
async def main():
  z=io.BytesIO()
  cell=lambda t:'<w:tc><w:p><w:r><w:t>%s</w:t></w:r></w:p></w:tc>'%t
  with zipfile.ZipFile(z,'w') as f:f.writestr('word/document.xml','<w:document><w:body><w:p><w:r><w:t>ماده ۱ - جدول زیر:</w:t></w:r></w:p><w:tbl><w:tr>'+cell('ردیف')+cell('مبلغ')+'</w:tr><w:tr>'+cell('۱')+cell('هزار')+'</w:tr></w:tbl></w:body></w:document>')
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block',viewport={'width':390,'height':800})).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto(U);await w(2500)
    t=await a.evaluate("async b=>await f2t(new File([new Uint8Array(b)],'a.docx'))",list(z.getvalue()));ok('| ردیف | مبلغ |\n| ۱ | هزار |' in t,'Word table imported %r'%t)
    await a.evaluate("t=>{S.docs=[{id:'a',title:'T',type:'قانون',cat:'',numA:'',numB:'',other:'',source:'',dd:'',mm:'',yy:'',dd2:'',mm2:'',yy2:'',links:[],atts:[],_mig:1,text:t+'\\nتبصره - پایان.'}];render();save();go('doc',{doc:'a'})}",t);await w(900)
    ok(await a.locator('.art-t .tbl td').count()==4,'table drawn');await a.screenshot(path='/tmp/t.png')
    ok('<table class="tbl">' in await a.evaluate("fullHtml(S.docs[0])"),'printed')
    open('/tmp/t.docx','wb').write(bytes(await a.evaluate("async()=>[...new Uint8Array(await docxFile(S.docs[0]).arrayBuffer())]")))
    with zipfile.ZipFile('/tmp/t.docx') as f: x=f.read('word/document.xml').decode()
    ok(x.count('<w:tc>')==4,'Word table exported')
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
