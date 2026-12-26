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
t.set_default_timeout(150000)
urls=[]
t.on('request',lambda r:urls.append(r.url))
t.on('console',lambda m:print(m.type,m.text[:120]) if m.type=='warning' else None)
t.on('console',lambda m:errors.append(m.text) if 'GL_INVALID' in m.text or 'INVALID_OPERATION' in m.text or m.type=='error' else None)
t.goto(f'http://127.0.0.1:{server.server_port}')
ev=t.evaluate
for i in range(75):
    text=ev("document.querySelector('#loadbox p')?.textContent")
    if not text:break
    if i%4==0:print(text)
    assert 'failed' not in text
    t.wait_for_timeout(2000)
assert not text and ev('MAP.available&&MAP.lodCount===315')
t.screenshot(path='/tmp/lobby-map.png')
print('READY',ev('[MAP.on,performance.now(),performance.memory.usedJSHeapSize]'))
ev("window.sameDocument=true")
f=t.frame_locator('#lobbyframe')
for id in ['rebirth','arena','rebirth','arena']:
    ev("""()=>{const w=document.querySelector('#lobbyframe').contentWindow;w.document.querySelector('[data-a="mode"]').click()}""")
    f.locator('[data-map="'+id+'"]').tap()
    assert ev("window.sameDocument&&MAP.on==="+str(id=='rebirth').lower())
    print(id,ev("""()=>[MAP.spawn,mapMeshes.length,dummies.length,scene.children.length,!!level.root.parent,
      new THREE.Raycaster(new THREE.Vector3(0,2000,0),new THREE.Vector3(1,0,0)).intersectObjects(mapMeshes).length]"""))
    ev('UI.play()')
    t.wait_for_function("UI.mode==='game'&&R.info.render.calls>0")
    t.wait_for_timeout(450)
    print('game',ev('[P.toArray(),R.info.memory,R.info.programs.length]'))
    assert ev('P.distanceTo(new THREE.Vector3(...MAP.spawn))<3&&R.getContext().getError()===0')
    t.screenshot(path='/tmp/map-'+id+'.png')
    ev("""()=>{UI.pause();document.querySelector('[data-a="lobby"]').click()}""")
    assert ev("UI.mode==='lobby'")
assert sum('rebirth.glb' in url for url in urls)==1
b.close()
assert not errors
