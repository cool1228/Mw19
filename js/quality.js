// Single source of effective settings for both settings views and the render loop.
window.Quality=(()=>{
 const tiers=['Low','Medium','High','Ultra'],choices=tiers.join('|'),toggle='Off|On',C=SET.C
 const mobile=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1
 // Bound large targets on touch GPUs even when Ultra is explicitly selected.
 const budgets=mobile?[700000,1250000,1900000,2600000]:[1200000,2400000,4700000,8400000]
 const level=n=>Math.max(0,tiers.indexOf(n))
 const yn=b=>b?'On':'Off'
 const custom=()=>C.graphics||{}
 function rows(name=GFX.name){
   const i=level(name),over=custom()
   const rows=[
     ['Preset',Object.keys(over).length?'Custom':name,choices+'|Custom','Low for older devices, Medium for balanced play, High for desktop detail and Ultra for maximum quality on powerful PCs.'],
     ['Resolution scale',Math.round(C.res*100),[50,100,5],'Percentage of the preset pixel budget.'],
     ['FPS limit',String(C.fps||'Unlimited'),'30|60|90|120|144|Unlimited'],
     ['Adaptive quality',yn(mobile),toggle,'Adjusts resolution after sustained frame pressure.'],
     ['Anti-aliasing',C.aa?'MSAA':'Off','Off|MSAA','Applied at next launch when the WebGL context is created.'],
     ['Texture quality',name,choices,'Anisotropic texture filtering at grazing angles.'],
     ['Shadow quality',C.shadows==='Off'?'Off':C.shadows==='On'?'High':i?name:'Off','Off|Medium|High|Ultra'],
     ['Shadow distance',[16,20,28,38][i],[12,48,2],'Distance in metres from the player.'],
     ['Ambient occlusion',C.ao==='Preset'?yn(i):C.ao,toggle],
     ['Reflection quality',C.reflect==='Off'?'Low':C.reflect==='On'?'High':name,choices,'Weapon reflections and ocean mirror quality.'],
     ['Atmosphere',yn(i),toggle],['Volumetric lighting',yn(i>=2),toggle,'Approximate sun scattering through low haze.'],
     ['Vegetation density',[0,28,62,100][i],[0,100,5]],
     ['Vegetation distance',[18,26,46,76][i],[10,80,2]],
     ['Environmental detail',name,choices,'Mesh detail distance and surface relief.'],
     ['Particle quality',C.fx==='Low'?'Low':name,choices],
     ['Bloom',yn(i>=2),toggle,'Local glow on bright flashes and impact sparks.'],
     ['Brightness',50,[0,100,1]]
   ]
   for(const row of rows)if(Object.hasOwn(over,row[0]))row[1]=over[row[0]]
   return rows
 }
 function values(){return Object.fromEntries(rows().map(([k,v])=>['Graphics.'+k,v]))}
 function reset(){C.graphics={};C.shadows=C.reflect=C.ao='Preset';C.fx='High'}
 function change(k,v){
   if(k==='Preset'&&v!=='Custom')return UI.apply('preset',v)
   if(k==='Resolution scale')return UI.apply('res',v/100)
   if(k==='FPS limit')return UI.apply('fps',v==='Unlimited'?0:+v)
   if(k==='Anti-aliasing')return UI.apply('aa',v==='MSAA')
   C.graphics={...custom(),[k==='Preset'?'custom':k]:v}
   SET.save();GFX.apply(GFX.name)
 }
 function read(name){
   const o=Object.fromEntries(rows(name)),i=level(name),ref=level(o['Reflection quality']),detail=level(o['Environmental detail'])
   return {pixels:budgets[i],pr:[.7,MAP.on?.82:1,mobile?1.25:1.4,mobile?1.7:2][i],sh:o['Shadow quality']==='Off'?0:[0,768,mobile?1536:2048,mobile?2048:4096][level(o['Shadow quality'])],
     radius:o['Shadow distance'],ao:o['Ambient occlusion']==='On'?[3,3,7,14][i]:0,
     an:[1,4,8,16][level(o['Texture quality'])],detail,range:[10,18,38,85][detail],
     rf:[0,0,mobile?192:384,mobile?384:768][ref],env:[.42,.62,.82,1][ref],far:[240,360,550,850][i],
     fog:o.Atmosphere==='On'?[.009,.007,.005,.004][i]:.002,
     scattering:o['Volumetric lighting']==='On',bloom:o.Bloom==='On',particles:level(o['Particle quality']),
     adaptive:o['Adaptive quality']==='On',exposure:2**((o.Brightness-50)/65),
     density:o['Vegetation density']/100,distance:o['Vegetation distance']}
 }
 let persisted=-Infinity,active,scale=1,count=0,total=0,last=0,good=0,next=0
 const history=[]
 let lastFailure=0
 function failure(reason){
   const t=Date.now()
   if(t-lastFailure<5000)return
   lastFailure=t
   try{localStorage.setItem('render.failure',JSON.stringify({at:t,message:String(reason?.stack||reason).slice(0,600),sample:history[history.length-1]}))}catch{}
 }
 addEventListener('error',e=>failure(e.error||e.message))
 addEventListener('unhandledrejection',e=>failure(e.reason))
 function resize(){
   const budget=active.pixels/(innerWidth*innerHeight)
   const ratio=Math.min(active.pr,Math.sqrt(budget),R.capabilities.maxTextureSize/Math.max(innerWidth,innerHeight))*scale*C.res
   if(Math.abs(R.getPixelRatio()-ratio)>.001)R.setPixelRatio(ratio)
 }
 function use(name){active=read(name);active.sh=Math.min(active.sh,R.capabilities.maxTextureSize);scale=1;count=total=last=good=0;resize();return active}
 function report(event){
   const {memory,render,programs}=R.info
   const sample={event,at:Date.now(),map:MAP.on?'rebirth':'arena',preset:GFX.name,scale,
     width:R.domElement.width,height:R.domElement.height,...memory,calls:render.calls,triangles:render.triangles,
     programs:programs.length,heap:performance.memory?.usedJSHeapSize,shadow:active?.sh,mirror:MAP.on?active?.rf:0}
   history.push(sample);if(history.length>60)history.shift()
   if(event!=='frame'||performance.now()-persisted>30000)try{persisted=performance.now();localStorage.setItem('render.last',JSON.stringify(sample))}catch{}
 }
 function frame(t){
   if(t>next){next=t+5000;report('frame')}
   const dt=t-last;last=t
   if(!active.adaptive||dt>1000||dt<=0)return
   total+=dt;count++
   if(total<4000||count<40)return
   const ratio=total/count*Math.min(C.fps||60,60)/1000
   if(ratio>1.19){scale=Math.max(.65,scale-.08);good=0}
   else if(ratio<1.055&&++good>=3){scale=Math.min(1,scale+.04);good=0}
   else if(ratio>=1.055)good=0
   total=count=0;resize()
 }
 return {read,rows,values,reset,change,use,frame,report,history,resize,get active(){return active}}
})()
