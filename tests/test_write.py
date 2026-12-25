"""Stage 8.3: writing paths are safe when texts are not in memory."""
exec(open(__file__.replace('test_write','test_boot')).read().split('\nasync def main')[0])
SEED="""(async()=>{S.docs=['a','b'].map(i=>({id:i,title:'T'+i,type:'قانون',cat:'',text:'ماده ۱- یک\\nماده ۲- دو '+i,links:[],atts:[],_mig:1}));S.notes={a_1:'on two'};await persistNow();unloadText()})()"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();a=await (await b.new_context(service_workers='block')).new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)))
    await a.goto(U);await a.wait_for_timeout(1800);await a.evaluate(SEED)
    ok(await a.evaluate("""(async()=>{V.edit={...S.docs[0],text:'ماده ۱- صفر\\nماده ۲- یک\\nماده ۳- دو a'};V.edit.text='ماده ۱- تازه\\nماده ۲- یک\\nماده ۳- دو a';V.pf={};V.rm=[];return doSave()})()""") is True,'edit saved while old text was unloaded')
    ok(await a.evaluate("S.notes.a_2")=='on two','note followed its article')
    ok(await a.evaluate("idb('get','doc:b').then(r=>r.text.includes('دو b'))"),'untouched document keeps its text')
    await a.evaluate("persistNow().then(()=>unloadText())")
    await a.evaluate("""chooseRestore(cleanState({app:'qavanin',S:{docs:[{id:'b',title:'Tb',type:'قانون',text:'ماده ۱- دیگر'},{id:'c',title:'new',type:'قانون',text:'ماده ۱- سه'}]}}),[],0)""")
    await a.click('#mb0');await a.wait_for_timeout(900)
    ok(await a.evaluate("ensureText().then(()=>[S.docs.length,S.docs.find(d=>d.id==='b').text.includes('دو b')])")==[3,True],'add-only restore keeps current texts')
    ok(await a.evaluate("unloadText();(()=>{const x=buildBackup(false);const n=unloadText();return x.then(async p=>{const z=await readZip(new File([p[0].blob],'z'));const j=JSON.parse(await z.get('state.json').get().text());return n===0&&j.S.docs.every(d=>d.text)})})()"),'no unloading during a backup; backup complete')
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
