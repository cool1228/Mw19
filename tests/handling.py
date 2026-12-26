import http.server, threading
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
p=sync_playwright().start()
b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
t=b.new_page(viewport=dict(width=844,height=390),has_touch=True,is_mobile=True)
errors=[]
t.on("pageerror",lambda e:errors.append(e))
t.on('pageerror',lambda e:print('ERROR',e.stack[:400]))
t.on('console',lambda m:print(m.text[:200]) if m.type=='error' or len(m.text)<25 else None)
t.add_init_script("if(self!==top){const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(t=>{if(f.name!=='frame')f(t)})}")
t.goto(f'http://127.0.0.1:{server.server_port}')
t.wait_for_function('window.UI && window.lobbyPrepared && window.GS && GUN.vm.world',timeout=360000)
ev=t.evaluate
ev("""async()=>{window.origRAF=requestAnimationFrame;window.requestAnimationFrame=f=>f.name==='frame'?0:origRAF(f);let s=Loadouts.read();s.gun='sten';Loadouts.write(s);await UI.play();ARAY.frame()}""")
t.wait_for_function('()=>{let n=0;GUN.vm.vs.traverse(m=>{if(m.userData.aray&&m.visible)n++});return n===2}',timeout=360000)
import base64
ev("GSAMMO([8,180]);GUN.reloadNow()")
for i,dt in enumerate([0,.38,.32,.39,.32,.32,.47]):
    result=ev("""dt=>{while(dt>0){GUN.update(Math.min(dt,.016));dt-=.016}
    R.setClearColor(0x405368);R.clear();GUN.draw(.016)
    return [GUN.state,GS.sideMag.visible,R.domElement.toDataURL()]}""",dt)
    print(i,result[:2])
    open('/tmp/phase%d.png'%i,'wb').write(base64.b64decode(result[2].split(',')[1]))
assert ev("GUN.state[0]===32")
for i in range(4):
    ev("GS.swap()")
    print(ev("[GS.gun,GUN.state,R.info.memory]"))
assert ev("GS.gun==='sten'")
for _ in range(2):
    ev("GSAMMO([0,180]);GUN.reloadNow();for(let j=0;j<150;j++)GUN.update(.016);GUN.draw(.016)")
    assert ev("GUN.state[0]===32&&!GUN.reloading")
ev("GUN.aimHold=true;for(let i=0;i<20;i++)GUN.update(.016)")
for key in ev("GS.items().optic.map(a=>a[0])"):
    result=ev("""async id=>{
        const status=await GS.equip('optic',id)
        R.clear();GUN.draw(.016)
        return [status,R.getContext().getError(),R.domElement.toDataURL()]
    }""",key)
    print(key,result[:2])
    assert result[1]==0 and result[0]["sight"][1],key
    open('/tmp/sight-'+key+'.png','wb').write(base64.b64decode(result[2].split(',')[1]))
ev("GS.swap()")
for slot,ids in ev("Object.entries(GS.items()).map(([s,items])=>[s,items.map(a=>a[0])])"):
    for key in ids:
        result=ev("async ([s,id])=>GS.equip(s,id)",[slot,key])
        if slot in ('mag','barrel'): assert result['hidden']==2
    assert ev("async s=>(await GS.equip(s,null)).hidden",slot)==0
    print('Cleared',slot)
b.close()
assert not errors
