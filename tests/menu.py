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
t.on('console',lambda m:errors.append(m.text) if 'GL_INVALID' in m.text or 'Shader Error' in m.text or m.type=='error' else None)
t.set_default_timeout(360000)
t.add_init_script("""if(self===top){const raf=requestAnimationFrame.bind(window);
window.requestAnimationFrame=f=>raf(t=>{if(f.name!=='frame')f(t)})}""")
t.goto(f'http://127.0.0.1:{server.server_port}')
ev=t.evaluate
t.wait_for_function('window.UI&&window.lobbyPrepared')
ev("window.lobby=document.querySelector('#lobbyframe').contentWindow;lobby.LobbyAPI.ingame(true)")
f=t.frame_locator('#lobbyframe')
def choose(label,value):
    f.locator('#page button[aria-label="'+label+'"]').tap()
    f.locator('#box button[data-v="'+value+'"]').tap()
choose('Preset','Ultra')
choose('Shadow quality','Medium')
choose('FPS limit','120')
assert ev("Quality.active.sh===768&&Quality.active.detail===3&&cap===120")
assert f.locator('#page button[aria-label="Preset"]').inner_text().lower()=='custom'
t.screenshot(path='/tmp/graphics-menu.png')
choose('FPS limit','Unlimited')
assert ev("cap===0")
ev("lobby.LobbyAPI.ingame(false)")
for i in range(10):
    result=ev("""async i=>{
      const d=lobby.document
      GS.open(d)
      const bench=d.querySelector('#gsm')
      const press=k=>bench.onclick({target:bench.querySelector('[data-k="'+k+'"]')})
      await press('s:camo')
      await press('skin:'+(i%2?6:0))
      await press('x')
      return [GS.gun,GS.skin,d.querySelectorAll('#gsm').length,R.info.memory]
    }""",i)
    print('bench',i,result)
    assert result[:3]==['mp5',0,0]
t.reload()
t.wait_for_function('window.UI&&window.lobbyPrepared')
assert ev("Quality.active.sh===768&&Quality.active.detail===3&&cap===0")
print('persisted settings')
b.close()
assert not errors,errors[:3]
