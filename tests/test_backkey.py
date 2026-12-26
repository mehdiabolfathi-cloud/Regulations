"""Opens on home; the phone's back button only closes menus/windows; it leaves from the exit screen."""
exec(open(__file__.replace('test_backkey','test_boot')).read().split('\nasync def main')[0])
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();c=await b.new_context(service_workers='block',viewport={'width':390,'height':800});await c.add_init_script("window.open=()=>null;window.close=()=>{}")
    a=await c.new_page();errs=[];a.on('pageerror',lambda e:errs.append(str(e)));w=a.wait_for_timeout
    await a.goto('about:blank');await a.goto(U);await w(2500)
    await a.evaluate("""S.docs=[{id:'a',title:'T',type:'قانون',cat:'',links:[],atts:[],_mig:1,text:Array.from({length:100},(_,i)=>'ماده '+(i+1)+'- متن متن متن').join('\\n')}];render();save()""")
    async def back():
        await a.evaluate("history.back()");await w(500)
    st=lambda:a.evaluate("[V.page,V.menu,location.href,getComputedStyle(document.getElementById('modal')).display,!!(history.state&&history.state.guard)]")
    await a.click('.card.dc[data-v=a]');await w(800);await a.click('#bnav [data-v=marks]');await w(300)
    for _ in range(4): await back()
    s=await st();ok(s[0]=='marks' and s[2].startswith(U[:20]) and s[4],'repeated back keeps the page %r'%s)
    await a.locator('#bnav [data-v=menu]').first.click();await w(300);await back();s=await st();ok(s[1] is False and s[0]=='marks','back closes the menu %r'%s)
    await a.evaluate("askN('?',[['x']])");await back();s=await st();ok(s[3]=='none' and s[0]=='marks','back closes a window %r'%s)
    await a.evaluate("go('doc',{doc:'a'})");await w(600);await a.click('#app [data-a=back]');await w(600);ok((await st())[0]=='marks','in-app back button still works')
    await a.evaluate("go('doc',{doc:'a'})");await w(600);await a.reload();await w(3000);ok((await st())[0]=='home','opens on home')
    await a.evaluate("go('links')");await a.evaluate("leaveForApp()");await w(500);await a.reload();await w(3000);ok((await st())[0]=='links','returns to links after the app was closed outside')
    await a.reload();await w(3000)
    for _ in range(4):
        await a.keyboard.press('Escape');await w(300)
    ok(await a.evaluate('!!_cw'),'repeated back requests are caught, also before any tap')
    await a.click('#bnav [data-v=exit]');await w(900);s=await st();ok(await a.evaluate("exitOpen()") and not s[4] and await a.evaluate('!_cw'),'exit screen has no guard entry %r'%s)
    await a.evaluate("setTimeout(()=>history.back(),50)");await w(2500);ok(not a.url.startswith(U),'back on the exit screen leaves %s'%a.url)
    ok(not errs,'no page errors %s'%errs[:2])
  srv.shutdown()
asyncio.run(main());sys.exit(bool(fails))
