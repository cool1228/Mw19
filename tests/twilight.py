import http.server, threading, sys
desktop="--desktop" in sys.argv
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
p=sync_playwright().start()
b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
t=b.new_page(viewport=dict(width=844,height=390),has_touch=not desktop,is_mobile=not desktop)
errors=[]
t.on("pageerror",lambda e:errors.append(e))
t.on('pageerror',lambda e:print('ERROR',e.stack[:400]))
t.on('console',lambda m:print(m.text[:200]) if m.type=='error' or len(m.text)<25 else None)
t.add_init_script("if(self!==top){const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(t=>{if(f.name!=='frame')f(t)})}")
t.on('console',lambda m:errors.append(m.text) if 'GL_INVALID' in m.text or 'Shader Error' in m.text or m.type=='error' else None)
t.add_init_script("localStorage.setItem('map','rebirth');localStorage.setItem('gfx','Low');localStorage.setItem('set',JSON.stringify({aa:false}))")
t.set_default_timeout(400000)
t.goto(f'http://127.0.0.1:{server.server_port}')
ev=t.evaluate
t.wait_for_function('window.UI && window.lobbyPrepared')
print('ready',ev('[MAP.on, Ground.cells.length,Ground.cells.reduce((s,c)=>s+c.n,0),Quality.values()]'))
assert ev('MAP.on && MAP.lodCount>0 && Ground.cells.length>0')
import base64
ev("""()=>{const raf=requestAnimationFrame.bind(window)
window.requestAnimationFrame=f=>f.name==='frame'?0:raf(f)
}""")
ev('UI.play()')
t.wait_for_timeout(300)
def capture(name,pitch=0):
    result=ev("""([name,view])=>{
      if(['Low','Medium','High','Ultra'].includes(name))UI.apply('preset',name)
      pitch=view
      const time=performance.now()
      frame(time)
      const {width,height}=R.domElement
      return [GS.gun,width,height,Quality.active.sh,Quality.active.rf,R.getContext().getError(),R.domElement.toDataURL()]
    }""",[name,pitch])
    print(name,result[:-1])
    assert result[-2]==0
    if name=='Ultra':assert result[3:5]==([4096,768] if desktop else [2048,384])
    open('/tmp/dusk-'+('pc-' if desktop else '')+name+'.png','wb').write(base64.b64decode(result[-1].split(',')[1]))
for tier in ['Low','Medium','High','Ultra']:capture(tier,.12)
capture('sky',.39)
ev("UI.apply('preset','Medium')")
for weapon in ['sten','mp5']:
    if desktop:t.keyboard.press("2")
    else:t.locator('#swp').tap()
    t.wait_for_function("weapon=>GS.gun===weapon&&!GS.switching",arg=weapon)
    capture(weapon)
t.keyboard.press('2')
t.wait_for_function("GS.gun==='sten'&&!GS.switching")
print('keyboard',ev("GS.gun"))
ev('GSAMMO([7,99]);GUN.reloadNow();requestSwap();requestSwap()')
assert ev("GS.switching&&document.querySelector('#swp').textContent==='QUEUED'")
t.wait_for_function("!GS.switching&&GS.gun==='sten'&&!GUN.reloading&&GUN.state[0]===7")
print('buffered swap and ammo',ev('GUN.state'))
ev("requestSwap();UI.pause()")
t.wait_for_function("!GS.switching")
assert ev("GS.gun==='sten'")
print('paused swap cancelled')
b.close()
assert not errors,errors[:3]
