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
t.add_init_script("localStorage.setItem('map','rebirth');localStorage.setItem('gfx','Low');localStorage.setItem('set',JSON.stringify({aa:false}))")
t.set_default_timeout(400000)
t.goto(f'http://127.0.0.1:{server.server_port}')
ev=t.evaluate
t.wait_for_function('window.UI && window.lobbyPrepared')
print('ready',ev('[MAP.on, Ground.cells.length,Ground.cells.reduce((s,c)=>s+c.n,0),Quality.values()]'))
assert ev('MAP.on && MAP.lodCount>0 && Ground.cells.length>0')
t.on('console',lambda m:errors.append(m.text) if 'INVALID_OPERATION' in m.text else None)
ev("""()=>{
 const sample=Quality.frame
 Quality.frame=t=>{sample(t);Quality.report('scene')}
 const gl=R.getContext()
 window.tally={target:0,peak:0}
 const create=gl.createFramebuffer.bind(gl),destroy=gl.deleteFramebuffer.bind(gl),owned=new Set()
 gl.createFramebuffer=()=>{const f=create();owned.add(f);tally.target=owned.size;tally.peak=Math.max(tally.peak,tally.target);return f}
 gl.deleteFramebuffer=f=>{owned.delete(f);tally.target=owned.size;return destroy(f)}
}""")
ev('UI.play()')
t.wait_for_function('Quality.history.length>0')
seen=[]
for name in ['Low','Medium','High','Ultra','Low']:
    result=ev("""async name=>{
      const w=document.querySelector('#lobbyframe').contentWindow
      w.dispatchEvent(new w.CustomEvent('lobby:setting',{detail:{key:'Graphics.Preset',value:name}}))
      if(GFX.name!==name)throw Error('Menu setting failed')
      await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))
      return [Quality.history.at(-1),R.getContext().getError(),Ground.cells.reduce((s,c)=>s+(c.mesh.visible?c.mesh.count:0),0),tally]
    }""",name)
    print(name,result)
    assert result[1]==0
    seen.append(result[0]['width'])
    if name!='Medium':t.screenshot(path='/tmp/scene-'+name+'.png')
assert seen[0]<seen[1]<seen[2]<seen[3] and seen[4]==seen[0]
ev("""()=>{UI.apply('preset','High')
 const cluster=Ground.cells.reduce((a,b)=>a.n>b.n?a:b)
 const m=new THREE.Matrix4()
 cluster.mesh.getMatrixAt(0,m);P.setFromMatrixPosition(m)
 P.y+=.1;yaw=0;pitch=-.31
}""")
t.wait_for_function('Ground.cells.some(c=>c.mesh.visible&&c.mesh.count>0)')
print('tufts',ev('Ground.cells.reduce((n,c)=>n+(c.mesh.visible?c.mesh.count:0),0)'))
t.screenshot(path='/tmp/shore.png')
print(ev("""()=>{Quality.change('Shadow quality','Medium');Quality.change('Vegetation density',0);Quality.change('FPS limit','Unlimited');return [Quality.active,SET.C.fps]}"""))
assert ev("Quality.active.sh===768&&Quality.active.density===0&&SET.C.fps===0")
ev("window.ext=R.getContext().getExtension('WEBGL_lose_context');ext.loseContext()")
t.wait_for_function("UI.mode==='paused'")
t.wait_for_timeout(500)
ev("ext.restoreContext()")
t.wait_for_function("Quality.history.some(x=>x.event==='restored')")
ev('UI.back()')
t.wait_for_function("UI.mode==='game'&&Quality.history.at(-1).event==='scene'")
print('restored',ev("R.info.memory"))
assert ev("R.getContext().getError()===0")
b.close()
assert not errors,errors[:3]
