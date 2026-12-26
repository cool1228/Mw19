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
import sys
tag=sys.argv[1]
count=int(sys.argv[2]) if len(sys.argv)>2 else 100
t.add_init_script("localStorage.setItem('map','rebirth');localStorage.setItem('gfx','Medium')")
t.set_default_timeout(900000)
t.goto(f'http://127.0.0.1:{server.server_port}')
ev=t.evaluate
t.wait_for_function("window.UI&&MAP.on&&!document.querySelector('#loadbox')")
print('boot',ev('performance.now()'),'reduced',ev('MAP.lodCount??null'))
assert ev("!window.Quality||MAP.lodCount>0")
ev("UI.play()")
ev("""()=>{
 const render=R.render,gl=R.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 window.samples=[];window.gpu=[];let last=0,query
 R.render=function(...args){
   if(args[0]!==scene||args[1]!==cam)return render.apply(this,args)
   if(query&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
     if(!gl.getParameter(ext.GPU_DISJOINT_EXT))gpu.push(gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6)
     gl.deleteQuery(query);query=null
   }
   const measure=ext&&!query&&samples.length%10===5
   if(measure){query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,query)}
   const start=performance.now(),out=render.apply(this,args)
   const f=R.info.render
   if(last)samples.push([start-last,performance.now()-start,f.calls,f.triangles])
   if(measure)gl.endQuery(ext.TIME_ELAPSED_EXT)
   last=start
   return out
 }
}""")
t.wait_for_function(f"samples.length>={count+4}")
print("metrics",ev("""count=>{
 const a=samples.slice(4,count+4),dt=a.map(x=>x[0]).sort((a,b)=>a-b),mean=i=>a.reduce((s,x)=>s+x[i],0)/a.length
 const slow=dt.slice(-Math.ceil(count/100))
 // Potential GPU bytes if all meshes visible in these scene trees are uploaded.
 // Exclude framebuffer, PMREM, bone textures, skins not currently mounted, and driver overhead.
 const attrs=new Set(),images=new Set()
 function collect(o){
   if(o.geometry){
     for(const a of Object.values(o.geometry.attributes))attrs.add(a.array)
     if(o.geometry.index)attrs.add(o.geometry.index.array)
     if(o.instanceMatrix)attrs.add(o.instanceMatrix.array)
     if(o.instanceColor)attrs.add(o.instanceColor.array)
   }
   for(const m of [].concat(o.material||[]))for(const tex of Object.values(m)){
     if(tex?.isTexture&&tex.image?.width)images.add(tex)
   }
 }
 scene.traverseVisible(collect);GUN.vm.vs.traverseVisible(collect)
 const buffers=[...attrs].reduce((s,a)=>s+a.byteLength,0)
 const textures=[...images].reduce((s,t)=>s+t.image.width*t.image.height*4*(t.generateMipmaps?4/3:1),0)
 return {count,fps:1000/mean(0),ms:mean(0),p95:dt[Math.ceil(count*.95)-1],worst:Math.max(...dt),
   low:count>=100?1000*slow.length/slow.reduce((a,b)=>a+b,0):null,
   submit:mean(1),draws:mean(2),tris:mean(3),memory:R.info.memory,programs:R.info.programs.length,
   heap:performance.memory.usedJSHeapSize,buffer:[R.domElement.width,R.domElement.height],
   geometryBytes:buffers,textureBytes:textures,gpu,gl: R.getContext().getError()}
}""",count))
t.screenshot(path='/tmp/'+tag+'.png')
b.close()
assert not errors
