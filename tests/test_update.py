"""The update button: up to date, offline, and a real upgrade from one release to the next."""
import asyncio,functools,http.server,threading,os,shutil,tempfile,re
from playwright.async_api import async_playwright
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
site=os.path.join(tempfile.mkdtemp(),'s');shutil.copytree(root,site,ignore=shutil.ignore_patterns('tests','dist','__pycache__'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def end_headers(s):s.send_header('Cache-Control','max-age=600');super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Q,directory=site));threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(n,c,x=''):print('PASS' if c else 'FAIL',n,x,flush=True)
def edit(f,old,new):
    p=os.path.join(site,f);s=open(p).read();assert old in s;open(p,'w').write(s.replace(old,new))
rd=lambda f:open(os.path.join(root,f)).read()
async def main():
  V=re.search(r"APP_VERSION='([^']+)'",rd('js/core.js')).group(1);C=re.search(r"const C='([^']+)'",rd('sw.js')).group(1)
  ok('version.json matches APP_VERSION','"%s"'%V in rd('version.json'));ok('cache name carries the version',V.replace('.','') in C,C)
  async with async_playwright() as p:
    b=await p.chromium.launch();c=await b.new_context(viewport={'width':390,'height':800});a=await c.new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto('http://127.0.0.1:%d/index.html'%srv.server_port);await w(5000);await a.reload();await w(3000)
    await a.evaluate("S.notes.keep='mine';save();go('backup')");await w(700)
    async def press():
        await a.click('[data-a=checkupdate]');await w(1200);return await a.inner_text('#modal')
    t=await press();ok('up to date','نسخه شما به روز است' in t,t);await a.click('#mb0')
    edit('js/core.js',"APP_VERSION='%s'"%V,"APP_VERSION='9.0.0'");edit('version.json',V,'9.0.0');edit('sw.js',C,'qv-v900')
    t=await press();ok('new version announced','۹.۰.۰' in t,t);await a.click('#mb0');await w(9000)
    got=await a.evaluate("[APP_VERSION,S.notes.keep]");ok('updated, data kept',got==['9.0.0','mine'],got)
    await a.evaluate("go('backup')");await w(700);await c.set_offline(True);t=await press();ok('offline message','اینترنت' in t or 'به روز است' in t,t)
    ok('no page errors',not errs,errs);await b.close()
  srv.shutdown()
asyncio.run(main())
