"""Usage (from project root): python3 tests/smoke.py            -> compare with tests/baseline.json
          python3 tests/smoke.py --save DIR  -> build baseline from the app in DIR"""
import asyncio,functools,http.server,json,sys,threading,hashlib,os
from playwright.async_api import async_playwright
here=os.path.dirname(os.path.abspath(__file__));save='--save' in sys.argv
root=sys.argv[-1] if save else os.path.dirname(here)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=root));threading.Thread(target=srv.serve_forever,daemon=True).start()
U='http://127.0.0.1:%d/index.html'%srv.server_port
SEED="""(()=>{S.docs=[{id:'t1',title:'قانون آزمایشی',type:'قانون',cat:'مدنی',numA:'',numB:'',other:'',source:'',dd:'',mm:'',yy:'',dd2:'',mm2:'',yy2:'',text:'ماده ۱- هیأت مدیره مسئول است.\\nماده ۲- متن دوم.',links:[],atts:[],_mig:1}];S.born=1;S.notes={t1_0:'یادداشت'};S.bm={t1_1:1};render()})()"""
async def main():
  out={}
  async with async_playwright() as p:
    b=await p.chromium.launch();c=await b.new_context(viewport={'width':390,'height':800},locale='fa-IR')
    a=await c.new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)))
    await a.goto(U);await a.wait_for_timeout(2500);await a.evaluate(SEED)
    for pg in ['home','doc','settings','notes','bm','links','backup','advsearch']:
        await a.evaluate("p=>{V.page=p;V.doc=p==='doc'?'t1':null;render()}",pg);await a.wait_for_timeout(700)
        h=await a.evaluate("$('#app').innerHTML+getComputedStyle(document.body).cssText+[...document.querySelectorAll('#app *,#bnav *')].map(e=>{const s=getComputedStyle(e);return s.color+s.backgroundColor+s.fontSize+s.display}).join()")
        if pg=='backup':
            h=await a.evaluate("[...document.querySelectorAll('#app button')].map(e=>e.dataset.a).join()")  # page text shows live storage size
        out[pg]=hashlib.md5(h.encode()).hexdigest()
    out['search']=await a.evaluate("normFa('هيئت مسؤول ۱۲')")
    # export and backup logic
    out['export']=hashlib.md5((await a.evaluate("fullHtml(S.docs[0])+docText(S.docs[0])")).encode()).hexdigest()
    out['backup_file']=await a.evaluate("mkBackup().then(f=>f.text()).then(t=>{const j=JSON.parse(t),c=cleanState(j);return JSON.stringify([j.app,j.v,c.docs,c.notes,c.bm])})")
    # real clicks: bottom bar, then typing in search
    clicks=[]
    await a.evaluate("save()");await a.wait_for_timeout(800)
    for i in range(await a.locator('#bnav [data-a]').count()):
        await a.reload();await a.wait_for_timeout(2500)  # fresh page: menus from the previous click are gone
        await a.locator('#bnav [data-a]').nth(i).click();await a.wait_for_timeout(600)
        clicks.append(await a.evaluate("V.page+':'+document.body.innerText.length"))
    await a.reload();await a.wait_for_timeout(2500)
    await a.locator('#q').first.fill('هیات') if await a.locator('#q').count() else None;await a.wait_for_timeout(700)
    out['clicks']=clicks;out['typed']=await a.evaluate("$('#app').innerText")
    await a.evaluate("save()");await a.wait_for_timeout(800);await a.reload();await a.wait_for_timeout(2500)
    out['persist']=await a.evaluate("S.docs.length+'/'+Object.keys(S.notes).length")
    await c.set_offline(True);await a.reload();await a.wait_for_timeout(2500)
    out['offline']=await a.evaluate("S.docs.length+'/'+getComputedStyle($('#bnav')).position")
    # old (pre-IndexedDB) data: exercises code that runs while scripts are loading
    c2=await b.new_context(service_workers='block');d=await c2.new_page();d.on('pageerror',lambda e:errs.append(str(e)))
    old={'docs':[{'id':'o1','title':'قدیمی','type':'قانون','cat':'مدنی','text':'مقدمه\nماده ۱- الف','dd':'1','mm':'2','yy':'1400'}],'bm':{'o1_0':1},'notes':{'o1_0':'n'}}
    await d.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('qv2',%s)}"%json.dumps(json.dumps(old)))
    await d.goto(U);await d.wait_for_timeout(2500)
    out['legacy']=await d.evaluate("(async()=>{if(window.ensureText)await ensureText();return JSON.stringify([S.docs.map(d=>Object.keys(d).sort().map(k=>[k,d[k]])),S.bm,S.notes])})()")
    out['errors']=errs
  srv.shutdown();return out
r=asyncio.run(main());bf=os.path.join(here,'baseline.json')
if save: json.dump(r,open(bf,'w'),ensure_ascii=False,indent=1);print(r)
else:
    base=json.load(open(bf));bad=[k for k in base if base[k]!=r.get(k)]
    print('OK: all %d checks match'%len(base) if not bad else 'DIFF: %s'%{k:(base[k],r.get(k)) for k in bad});sys.exit(bool(bad))
