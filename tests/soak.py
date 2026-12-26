import http.server, threading
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
p=sync_playwright().start()
b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
t=b.new_page(viewport=dict(width=480,height=222),has_touch=True,is_mobile=True)
errors=[]
t.on("pageerror",lambda e:errors.append(e))
t.on('pageerror',lambda e:print('ERROR',e.stack[:400]))
t.on('console',lambda m:print(m.text[:200]) if m.type=='error' or len(m.text)<25 else None)
t.add_init_script("if(self!==top){const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(t=>{if(f.name!=='frame')f(t)})}")
t.on('console',lambda m:errors.append(m.text) if 'GL_INVALID' in m.text or 'Shader Error' in m.text or m.type=='error' else None)
import sys,time
seconds=int(sys.argv[1]) if len(sys.argv)>1 else 1800
t.add_init_script("localStorage.setItem('map','rebirth');localStorage.setItem('gfx','Low');localStorage.setItem('set',JSON.stringify({aa:false}))")
t.set_default_timeout(480000)
t.goto(f'http://127.0.0.1:{server.server_port}')
ev=t.evaluate
t.wait_for_function('window.UI&&window.lobbyPrepared')
assert ev('MAP.on')
ev('UI.play()')
ev("""()=>{window.frames=0;const render=R.render
 R.render=function(...args){if(args[0]===scene&&args[1]===cam)frames++;return render.apply(this,args)}
}""")
t.wait_for_function('frames>2')
start=time.monotonic()
print('starting',ev("Date.now()"))
i=0
while time.monotonic()-start<seconds:
    ev("""async i=>{
      if(i%4===3){
        UI.pause();document.querySelector('[data-a="lobby"]').click()
        MAP.set(i%8===3?'arena':'rebirth')
        await UI.play()
      }
      await GS.swap()
      GUN.trigger=true
      setTimeout(()=>{GUN.trigger=false;GUN.reloadNow()},1200)
    }""",i)
    t.wait_for_timeout(45000)
    stats=ev("()=>[frames,UI.mode,MAP.on,GS.gun,R.info.memory,R.info.programs.length,performance.memory.usedJSHeapSize,R.getContext().getError(),Quality.history.at(-1)?.triangles]")
    print(round(time.monotonic()-start),stats)
    assert stats[1]=='game' and stats[7]==0 and not errors,errors[:3]
    i+=1
print('finished',i,'cycles')
b.close()
