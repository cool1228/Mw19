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
t.add_init_script("localStorage.setItem('op','aray')")
t.goto(f'http://127.0.0.1:{server.server_port}')
t.wait_for_function('window.UI && window.GS && GUN.vm.world',timeout=90000)
t.evaluate('UI.play()')
t.wait_for_function("""()=>{let n=0;GUN.vm.vs.traverse(o=>{if(o.userData.aray&&o.visible&&o.material.normalMap)n++});return n===2}""",timeout=90000)
assert t.evaluate("""()=>{let ok=true;GUN.vm.vs.traverse(m=>{if(m.userData.aray){m.geometry.computeBoundingBox();const length=m.geometry.boundingBox.getSize(new THREE.Vector3()).length();ok=ok&&length>.25&&length<1.5}});return ok}""")
t.screenshot(path='/tmp/aray.png')
print('Aray arms visible')
b.close()
assert not errors
