"""Word tracked deletions, wrapped lines, popup escaping, «ماده مکرر»."""
import asyncio,functools,http.server,threading,os,io,zipfile
from playwright.async_api import async_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''):print('PASS' if c else 'FAIL',n,x)
async def main():
  z=io.BytesIO()
  with zipfile.ZipFile(z,'w') as f:f.writestr('word/document.xml','<w:document><w:body><w:p><w:pPr><w:rPr><w:del w:id="0"/></w:rPr></w:pPr><w:r><w:t>مجازات </w:t></w:r><w:del w:id="1"><w:r><w:delText>دو</w:delText></w:r></w:del><w:ins><w:r><w:t>سه</w:t></w:r></w:ins><w:r><w:t xml:space="preserve"> سال</w:t></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r></w:p></w:body></w:document>')
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await b.new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)))
    await a.goto('http://127.0.0.1:%d/index.html'%srv.server_port);await a.wait_for_timeout(2500)
    t=await a.evaluate("async b=>await f2t(new File([new Uint8Array(b)],'a.docx'))",list(z.getvalue()));ok('word deletions and field codes dropped',t=='مجازات سه سال',repr(t))
    n=lambda s:a.evaluate("s=>splitDoc0(joinWrapped(s)).arts.length",s)
    for name,s,w in (('reference to article','ماده ۱ - متن طبق\nماده ۵ این قانون است.',1),('اصل in sentence','ماده ۱ - رعایت\nاصل برائت الزامی است.',1),
        ('real articles stay','ماده ۱ - اول.\nماده ۲ - دوم\nماده ۳ متن بدون خط تیره.\nماده ۴ - چهارم',4),('constitution','اصل اول\nحکومت ایران\nاصل دوم\nمتن\nاصل ۳ - متن',3),('title stays as introduction','قانون نمونه\nماده ۱ - متن',1)):
      got=await n(s);ok(name,got==w,got)
    x=await a.evaluate("""()=>{openPop(null,[{a:'x',v:'a"><img src=1 onerror="window.PWN=1">',t:'t'}]);return document.querySelector('.po').dataset.v}""");await a.wait_for_timeout(300)
    ok('popup value escaped',x.startswith('a">') and not await a.evaluate('!!window.PWN'))
    r=await a.evaluate("""()=>{const d={id:'m',title:'م',text:'ماده ۵ - اصلی.\\nماده ۵ مکرر - افزوده.'};S.docs.push(d);V.rPick='m';V.rn='5';V.rv=null;const first=relFind(d,'5'),chips=relPrevHtml().split('data-a="rlvar"').length-1;V.rv=1;return [first,chips,relFind(d,'5'),rlabel('m_1').t]}""")
    ok('mokarrar selectable',r[:3]==[0,2,1] and 'مکرر' in r[3],r)
    k=await a.evaluate("()=>{S.docs.push({id:'k',title:'ک',type:'قانون',cat:'مدنی',text:'كتاب اول - اموال\\n\\nماده ۱ - متن.\\nکتاب دوم - تعهدات\\n\\nماده ۲ - متن.',links:[],atts:[],_mig:1});go('doc',{doc:'k'});return [document.querySelectorAll('.art.bk').length,document.querySelectorAll('.bkl').length,artsOf(find('k').text).length]}")
    ok('book headings coloured, numbering unchanged',k==[1,1,2],k)
    ok('no page errors',not errs,errs);await b.close()
asyncio.run(main())
