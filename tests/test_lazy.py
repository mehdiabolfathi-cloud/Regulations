"""Stage 8.4: texts are released automatically; article edit/delete and back navigation still work."""
exec(open(__file__.replace('test_lazy','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for name,url in [('http',U),('file (single file)','file://'+root+'/dist/index.html')]:
      a=await (await b.new_context(service_workers='block')).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)))
      await a.goto(url);await a.wait_for_timeout(1800)
      await a.evaluate("""S.docs=[{id:'a',title:'Ta',type:'قانون',cat:'',links:[],atts:[],_mig:1,text:'ماده ۱- یک\\n'+Array.from({length:80},(_,i)=>'ماده '+(i+2)+'- متن').join('\\n')}];S.notes={a_1:'n'};persistNow()""")
      await a.reload();await a.wait_for_timeout(5000)
      ok(await a.evaluate("S.docs.length===1&&!hasText(S.docs[0])"),name+': text released after start')
      await a.fill('#q','متن');await a.wait_for_timeout(1500)
      ok(await a.locator('.card.dc').count()==1 and await a.evaluate("!SX.dead"),name+': search works')
      await a.click('.card.dc');await a.wait_for_timeout(800)
      ok('متن' in await a.inner_text('#app'),name+': document opens')
      await a.evaluate("scrollTo(0,900);go('notes')");await a.wait_for_timeout(500);await a.evaluate("goBack()");await a.wait_for_timeout(700)
      ok(await a.evaluate("V.page==='doc'&&scrollY>600"),name+': back keeps scroll position')
      await a.evaluate("const t=document.createElement('textarea');t.id='ae_t';t.value='ماده ۱- یک\\n\\nماده ۱ مکرر- تازه';document.body.appendChild(t);H.aesave('a_0')");await a.wait_for_timeout(800)
      r=await a.evaluate("ensureText().then(()=>[artsOf(S.docs[0].text).length,S.notes.a_2])")
      ok(r==[82,'n'],name+': splitting an article keeps notes aligned %r'%r)
      ok(not errs,name+': no page errors %s'%errs[:2])
      await a.close()
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
