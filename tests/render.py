import http.server, threading
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),http.server.SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
p=sync_playwright().start()
b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader'])
t=b.new_page(viewport=dict(width=844,height=390),has_touch=True,is_mobile=True)
errors=[]
t.on("pageerror",lambda e:errors.append(e))
t.on('console',lambda m:print('LOD',m.text[:120]) if 'Using full map' in m.text else None)
t.on('pageerror',lambda e:print('ERROR',e.stack[:400]))
t.on('console',lambda m:print(m.text[:200]) if m.type=='error' or len(m.text)<25 else None)
import sys,time,json
tag=sys.argv[1]
t.add_init_script("localStorage.setItem('map','rebirth');localStorage.setItem('gfx','Medium')")
t.set_default_timeout(480000)
t.goto(f'http://127.0.0.1:{server.server_port}')
ev=t.evaluate
t.wait_for_function("window.UI&&MAP.on&&!document.querySelector('#loadbox')")
print('boot',ev('performance.now()'),'reduced',ev('MAP.lodCount??null'))
assert ev("!window.Quality||MAP.lodCount>0")
ev("UI.play()")
ev("""()=>{const render=R.render;window.samples=[];let last=0
R.render=function(...args){
 const start=performance.now(),out=render.apply(this,args)
 if(args[0]===scene&&args[1]===cam){
 const f=R.info.render
 if(last)samples.push([start-last,performance.now()-start,f.calls,f.triangles])
 last=start
 }
 return out
}}""")
t.wait_for_function("samples.length>=36")
print("metrics",ev("""()=>{const a=samples.slice(-32),dt=a.map(x=>x[0]),mean=i=>a.reduce((s,x)=>s+x[i],0)/a.length
return {fps:1000/mean(0),ms:mean(0),worst:Math.max(...dt),submit:mean(1),draws:mean(2),tris:mean(3),memory:R.info.memory,programs:R.info.programs.length,heap:performance.memory.usedJSHeapSize,buffer:[R.domElement.width,R.domElement.height]}}"""))
t.screenshot(path='/tmp/'+tag+'.png')
b.close()
assert not errors
