// Gunsmith: attachments, stats, fit controls and real-model previews for the MP5
window.GS=(()=>{
const T=THREE,W=WEAPONS.mp5,base=JSON.parse(JSON.stringify({damage:W.damage,mag:W.mag,reload:W.reload,range:W.range,spread:W.spread,adsSpread:W.adsSpread,adsZoom:W.adsZoom,adsMove:W.adsMove,v:W.recoil.v,h:W.recoil.h,ads:.14}));
const {A,SLOT,entries}=Attachments
let save=Loadouts.read(),sideMag=null
const store=()=>Loadouts.write(save)
const finish=()=>SKINS[save.skins[save.gun]]?save.skins[save.gun]:0
const item=s=>A[s].find(a=>a[0]===save.pick[s]&&entries.get(a[0]).weapons.includes(save.gun));
function stats(){const o={...base};for(const s in A){const a=item(s);if(a)for(const k in a[3])k=='mag'?o.mag=a[3][k]:o[k]*=a[3][k]}return o}
function apply(){const o=stats();for(const k of['damage','mag','reload','range','spread','adsSpread','adsZoom','adsMove'])W[k]=o[k];W.recoil.v=o.v;W.recoil.h=o.h;W.adsTime=o.ads}
let targets=[],eye=null;
const file=(s,a)=>entries.get(a[0]).file
const load=(s,a)=>WeaponAssets.load(file(s,a))
let parts=[],magG=null;
function hideParts(){for(const m of parts){const n=m.userData.slot||m.material.name,g=m.geometry;
  if(n=='mp5_mag')m.visible=!item('mag');if(n=='mp5_sur')m.visible=!item('barrel');
  if(n=='mp5_low'){if(!g.userData.full){const x=g.index?g.index.array:[...Array(g.attributes.position.count).keys()],P=g.attributes.position,keep=[],Z=m.userData.rest||P;
      for(let i=0;i<x.length;i+=3)if([x[i],x[i+1],x[i+2]].reduce((t,v)=>t+Z.getZ(v),0)/3>m.userData.cut)keep.push(x[i],x[i+1],x[i+2]);g.userData={full:Array.from(x),cut:keep}}
    const mode=item('stock')?'cut':'full';if(g.userData.mode!==mode){g.dispose();g.setIndex(g.userData[mode]);g.userData.mode=mode}}}}
// finds the see-through gap of an optic along the barrel; lenses are made transparent first
function calibrate(wrap){const solid=[];wrap.traverse(o=>{if(!o.isMesh)return;if(o.material.transparent||/lens|glass|reticle|window|red_dot_mat/i.test(o.name+' '+o.material.name)){Object.assign(o.material,{transparent:true,opacity:.08,depthWrite:false,map:null})}else{o.material.side=T.DoubleSide;solid.push(o)}});
  wrap.updateMatrixWorld(true);const b=bounds(wrap),x=(b.min.x+b.max.x)/2,ray=new T.Raycaster(),N=60,h=(b.max.y-b.min.y)/N;let best=null,run=0,hit=false;
  for(let i=0;i<=N;i++){ray.set(new T.Vector3(x,b.min.y+i*h,b.min.z-1),new T.Vector3(0,0,1));
    if(ray.intersectObjects(solid).length){if(hit&&run>2&&(!best||run>best[1]))best=[b.min.y+(i-run/2)*h,run];run=0;hit=true}else run++}
  if(hit&&run>2&&(!best||run>best[1]))best=[b.max.y-run*h/2,run]
  const tall=b.max.y-b.min.y,y=best?best[0]:b.min.y+tall*.7;
  const dot=new T.Mesh(new T.SphereGeometry(.00135,12,8),new T.MeshBasicMaterial({color:0xff2a1a}));dot.userData.reticle=true;dot.position.set(x,y,(b.min.z+b.max.z)/2);dot.renderOrder=9;
  return{y,dot,open:!!best}}
// A rotated local bounding box can include several millimetres of empty
// space at a rail. Use actual vertices to find each mounting face.
function bounds(group){
  const box=new T.Box3(),point=new T.Vector3()
  group.updateMatrixWorld(true)
  group.traverseVisible(o=>{
    if(!o.isMesh)return
    const p=o.geometry.attributes.position
    for(let i=0;i<p.count;i++)box.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld))
  })
  return box
}
let gen=0,activeFiles=new Set(),noticeTimer
function notify(message){
  const d=document.getElementById('lobbyframe')?.contentDocument
  const panel=d?.querySelector('#gsm output')
  if(panel){panel.textContent=message;return}
  let el=document.getElementById('weapon-warning')
  if(!el){
    el=document.createElement('div');el.id='weapon-warning';el.setAttribute('role','status')
    el.style.cssText='position:fixed;z-index:50000;top:12%;left:50%;transform:translateX(-50%);background:#111b22;color:#ffce81;padding:10px;font:14px Saira;pointer-events:none'
    document.body.append(el)
  }
  el.textContent=message;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el.remove(),5000)
}
function fallback(reason){
  console.warn('Weapon asset unavailable',reason)
  notify('STEN unavailable · Using MP5 temporarily. Saved loadout unchanged.')
  save.gun='mp5';save.pick={...(save.guns.mp5||{})}
  use();SET.C.skin=finish()
  return GUN.setSkin(finish())
}
async function mount(){
  const my=++gen,jobs={},keep=new Set()
  const failures=[]
  let source
  if(onSten()){
    try{
      source=await WeaponAssets.load('sten')
      if(!source.getObjectByName(T.PropertyBinding.sanitizeNodeName('Magazine_LP_Cylinder.013')))throw Error('Missing STEN magazine')
      keep.add('sten')
    }catch(e){if(my===gen)return fallback(e)}
  }
  if(my!==gen)return
  await Promise.all(Object.keys(A).map(async s=>{
    const a=item(s)
    if(!a?.[2])return
    try{
      const scene=await load(s,a)
      Attachments.mesh(scene,a)
      jobs[s]=[a,scene];keep.add(file(s,a))
    }catch(e){failures.push([s,a[1],e])}
  }))
  if(my!==gen)return
  if(failures.length){
    for(const [slot,name,e] of failures){console.warn(name,e);delete save.pick[slot]}
    apply();notify('Unavailable · '+failures.map(f=>f[1]).join(', ')+' · Factory parts fitted')
  }
  activeFiles=keep
  for(const m of parts)m.visible=!source
  if(!source)hideParts()
  Finish.maps=new Map()
  sideMag=null
  let sight=null
  for(const t of targets){
    for(const g of [t.g,t.mag])if(g)Finish.release(g)
    for(const s in jobs){const[a,src]=jobs[s],f=save.fit[save.gun+a[0]]||{r:0,f:0,x:0,y:0,z:0,k:1};
      let m=Attachments.mesh(src,a);
      m.updateWorldMatrix(true,true);const c=m.clone(true);m.matrixWorld.decompose(c.position,c.quaternion,c.scale);
      const spin=new T.Group();spin.add(c);let b=new T.Box3().setFromObject(spin),d=b.getSize(new T.Vector3());
      // longest axis along the barrel (mags and grips stand upright)
      const up=s=='mag'||(s=='under'&&d.y>=d.x&&d.y>=d.z);
      if(!up){if(d.y>d.x&&d.y>d.z)spin.rotation.x=Math.PI/2;else if(d.x>d.z)spin.rotation.y=Math.PI/2}
      // UBR's tall butt plate is on +Z. The PMAG was exported lying on a presentation plane.
      if(a[0]==='ubr')spin.rotation.y+=Math.PI
      if(a[0]==='pmag')spin.rotation.set(Math.PI/2,0,Math.PI/2)
      const turn=new T.Group();turn.add(spin);turn.rotation.set(f.r*Math.PI/2,f.f*Math.PI/2,0);b=bounds(turn);d=b.getSize(new T.Vector3());
      turn.position.copy(b.getCenter(new T.Vector3())).negate();const wrap=new T.Group();wrap.add(turn);
      wrap.scale.setScalar(SLOT[s][1]*f.k/Math.max(d.x,d.y,d.z));const p=SLOT[s][0].slice(),k=wrap.scale.x,hy=d.y*k/2,hz=d.z*k/2;
      // anchor by the mounting face so parts touch the gun
      if(s==='optic')p[1]=1.642+hy
      if(s==='mag')p[1]=1.596-hy
      if(s==='under')p[1]=(item('barrel')?1.581:1.574)-hy
      if(s==='muzzle'){p[1]=1.600;p[2]=.673+hz}
      if(s==='stock'){p[1]=a[0]==='ubr'?1.576:1.601;p[2]=.27-hz}
      if(s==='barrel')p[1]=1.599
      if(s==='laser'){p[0]=.016+d.x*k/2;p[1]=1.602}
      if(onSten()){
        if(s=='muzzle')p[2]=.699+hz
        if(s=='optic'){p[1]=1.639+hy;p[2]=.355}
        if(s=='under'){p[1]=1.608-hy;p[2]=.562}
        if(s=='laser'){p[0]=.014+d.x*k/2;p[2]=.56}
      }wrap.position.set(p[0]+f.x,p[1]+f.y,p[2]+f.z);
      wrap.traverse(o=>{if(o.isMesh){o.frustumCulled=false;Finish.apply(o,finish())}});if(s=='optic'){const c=calibrate(wrap);sight=c;t.g.add(c.dot)}(s=='mag'&&t.mag?t.mag:t.g).add(wrap)}if(t.mag)for(const c of t.mag.children.slice())if(!jobs.mag)t.mag.remove(c)}
  if(source)for(const t of targets)sten(t,source)
  const lobby=document.querySelector('#lobbyframe')?.contentWindow
  if(lobby?.LobbyAPI&&!lobby.document.getElementById('gsm')&&window.UI.mode==='lobby')lobby.LobbyAPI.syncWeapon?.()
  if(display&&!display.host.isConnected){display.observer.disconnect();display=null}
  if(display&&!display.host.ownerDocument.getElementById('gsm')){
    display.view.load3()
    display.host.ownerDocument.querySelectorAll('[data-x="equip"] img.gs').forEach(i=>i.remove())
  }
  WeaponAssets.trim(keep);window.__gfx?.mats();last=sight;eye&&eye(sight?sight.y-1.6534:onSten()?.007:0)}
let last=null;
// called once from the weapon loader
function fit(still,bone,inv,bind,M,origin,setEye,meshes,mbone,minv,magFix){eye=setEye;parts=[...meshes,...still.children];
  for(const m of parts)m.userData.cut=.262;for(const m of still.children)Object.defineProperty(m.userData,'rest',{value:meshes.find(o=>o.material.name==m.userData.slot)?.geometry.attributes.position});
  magG=new T.Group();magG.matrixAutoUpdate=false;magG.matrix.multiplyMatrices(minv,bind).multiply(magFix);mbone.add(magG);
  const live=new T.Group();live.matrixAutoUpdate=false;live.matrix.multiplyMatrices(inv,bind);bone.add(live);
  const st=new T.Group();st.matrixAutoUpdate=false;st.matrix.makeTranslation(-origin.x,-origin.y,-origin.z).multiply(M).multiply(bind);still.add(st);
  targets=[{g:live,mag:magG},{g:st}];mount()}
// Rest vertices are CPU-only. Keep them out of Object3D.clone's JSON serialization.
function copyWeapon(){
  const w=GUN.vm.world.children[0].clone()
  for(const o of [...w.children])if(!o.visible)w.remove(o)
  return w
}
// Restore the common receiver space and orient the muzzle along the lobby
// operator's local X. Anchors stay fixed when a long muzzle or drum is fitted.
function heldWeapon(){
  if(!targets[1]||!GUN.vm.world)return null
  const outer=new T.Group(),axis=new T.Group(),w=copyWeapon()
  w.matrixAutoUpdate=false
  w.matrix.copy(targets[1].g.matrix).invert()
  w.matrix.premultiply(new T.Matrix4().makeTranslation(.0034,-1.56,onSten()?-.32:-.38))
  axis.rotation.y=Math.PI/2;axis.add(w);outer.add(axis)
  outer.userData={len:.7,height:onSten()?.185:.25}
  return outer
}
let preview;
function studio(){
  if(!preview){
    preview=new T.WebGLRenderer({alpha:true,antialias:true})
    preview.outputEncoding=T.sRGBEncoding
    preview.toneMapping=T.ACESFilmicToneMapping
    preview.toneMappingExposure=.96
    preview.studioMap=GUN.reflections(preview)
    preview.domElement.addEventListener('webglcontextlost',e=>{
      e.preventDefault()
      preview.studioMap?.dispose()
      preview.studioMap=null
      Quality.report('studio-lost')
    })
    preview.domElement.addEventListener('webglcontextrestored',()=>{
      preview.studioMap=GUN.reflections(preview)
      display?.view.paint()
    })
  }
  return preview
}
function snap(obj,side){const shot=studio();shot.setSize(480,side?220:480);shot.outputEncoding=T.sRGBEncoding;
  const sc=new T.Scene(),d=new T.DirectionalLight(0xffffff,1.1);d.position.set(2,3,2);sc.environment=shot.studioMap.texture;sc.add(new T.HemisphereLight(0xffffff,0x333333,1),d,obj);obj.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(obj),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),asp=side?480/220:1;
  const h=Math.max(s.y,(side?Math.max(s.x,s.z):s.x)/asp)*.56,cam=new T.OrthographicCamera(-h*asp,h*asp,h,-h,.01,50);
  cam.position.copy(c);side&&s.z>s.x?cam.position.x+=5:cam.position.z+=5;cam.lookAt(c);shot.render(sc,cam);return shot.domElement.toDataURL()}
const gunShot=()=>{try{const w=copyWeapon();w.position.set(0,0,0);w.rotation.set(0,0,0);return snap(w,true)}catch(_){return''}};
const opShot=()=>{try{const m=T.SkeletonUtils.clone(model);m.position.set(0,0,0);m.rotation.set(0,Math.PI,0);return snap(m,false)}catch(_){return''}};
const thumbs={},LOW=['reload','ads','v','h','spread','adsSpread','adsZoom'];
const NAME={optic:'Optic',muzzle:'Muzzle',barrel:'Barrel',under:'Underbarrel',laser:'Laser',mag:'Magazine',stock:'Stock'};
const STAT={damage:'Damage',range:'Range',mag:'Capacity',reload:'Reload time',ads:'ADS time',v:'Vertical recoil',h:'Side recoil',spread:'Hip spread',adsSpread:'ADS spread',adsMove:'ADS movement',adsZoom:'Magnification'};
const effects=a=>Object.entries(a[3]).map(([k,v])=>{const p=k=='mag'?v-base.mag:Math.round((k=='adsZoom'?1/v-1:v-1)*100),good=k=='adsZoom'?v<1:LOW.includes(k)?v<1:k=='mag'?p>0:v>1;
  return`<i class="${good?'up':'dn'}">${p>0?'+':''}${p}${k=='mag'?'':'%'} ${STAT[k]}</i>`}).join('');
function viewer(o){
  let yaw=Math.PI/2+.13,pitch=.09,drag=null,model3=null
  const cv=o.querySelector('canvas'),R3=studio(),sc=new T.Scene(),cam=new T.PerspectiveCamera(24,2,.01,20),l=new T.DirectionalLight(0xffffff,2.2);
  l.position.set(2,3,2);sc.add(new T.HemisphereLight(0xdfe6ee,0x565f6a,1.6),l);R3.outputEncoding=T.sRGBEncoding;const edge=new T.DirectionalLight(0xbfdfff,1.6);edge.position.set(-2,3,-3);sc.add(edge);

  const g2=cv.getContext('2d')
  let extent=new T.Vector3(),zoom=1
  cv.onwheel=e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom+e.deltaY*.001,.75,1.55);paint()}
  const paint=()=>{if(!R3.studioMap)return;const ratio=Math.min(1.35,Math.sqrt(1800000/Math.max(1,cv.clientWidth*cv.clientHeight))),w=cv.clientWidth*ratio|0,h=cv.clientHeight*ratio|0;if(!w||!h||!model3||!o.isConnected)return;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}if(R3.domElement.width!==w||R3.domElement.height!==h)R3.setSize(w,h,false);g2.clearRect(0,0,w,h);cam.aspect=w/h;cam.updateProjectionMatrix();cam.position.set(0,0,zoom*(Math.max(extent.y,extent.z/cam.aspect)*2.66+extent.x*.25));model3.rotation.set(pitch,yaw,0);sc.environment=R3.studioMap.texture;R3.render(sc,cam);g2.drawImage(R3.domElement,0,0)};
  const load3=()=>{if(!o.isConnected)return;try{const w=copyWeapon();w.position.set(0,0,0);w.rotation.set(0,0,0);w.updateMatrixWorld(true);const box=bounds(w);box.getSize(extent);w.position.sub(box.getCenter(new T.Vector3()));model3&&sc.remove(model3);model3=new T.Group();model3.add(w);sc.add(model3);paint()}catch(e){console.warn(e)}};
  cv.onpointerdown=e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.012;pitch=Math.max(-.6,Math.min(.6,pitch+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY];paint()};cv.onpointerup=cv.onpointercancel=()=>drag=null;

  return {cv,R3,paint,load3}
}
let display
function showcase(host){
  if(!host)return
  host.innerHTML='<canvas style="width:100%;height:100%;touch-action:none"></canvas>'
  display?.observer.disconnect();const view=viewer(host)
  const observer=new ResizeObserver(view.paint);observer.observe(host);display={host,view,observer}
  view.load3()
}
addEventListener('resize',()=>{if(display?.host.isConnected)display.view.paint()})
function open(d,done,at){if(d.getElementById('gsm'))return;const o=d.createElement('div');o.id='gsm';let slot=at&&!(onSten()&&NO.includes(at))?at:'primary',fitting=false;
  o.innerHTML=WeaponBench
  d.body.appendChild(o)
  const q=x=>o.querySelector(x)
  const {cv,R3,paint,load3}=viewer(o)
  async function thumb(s,a){if(thumbs[a[0]])return thumbs[a[0]];try{const src=await load(s,a);let m=Attachments.mesh(src,a);m.updateWorldMatrix(true,true);const c=m.clone(true);m.matrixWorld.decompose(c.position,c.quaternion,c.scale);return thumbs[a[0]]=snap(c,true)}catch(e){console.error('Attachment thumbnail failed',a[0],e);return''}}
  const observer=new ResizeObserver(paint);observer.observe(cv)
  const restored=()=>paint()
  R3.domElement.addEventListener('webglcontextrestored',restored)
  let pending=0
  const draw=()=>{
    const aside=q('aside'),scroll=aside.dataset.slot===slot?aside.scrollTop:0
    aside.dataset.slot=slot
    const s=stats(),a=A[slot]&&item(slot);
    const slots=Object.keys(A).filter(k=>!onSten()||!NO.includes(k))
    const present=slots.filter(item).length
    q('.idline').innerHTML=`<strong>${W.name}</strong><small>Submachine gun<br>${W.rpm} RPM &nbsp; / &nbsp; ${SKINS[finish()].name}</small><div class="count">${present} / ${slots.length} fitted<b>${'▰'.repeat(present)}${'▱'.repeat(slots.length-present)}</b></div>`
    const buttons=keys=>keys.filter(k=>slots.includes(k)).map(k=>{
      const selected=item(k)
      return `<button data-k="s:${k}" class="node ${selected?'set':''} ${slot===k?'on':''}" aria-pressed="${slot===k}"><em>${selected?'✓':'+'}</em>${NAME[k]}<small>${selected?.[1]||'Factory'}</small></button>`
    }).join('')
    q('.upper').innerHTML=buttons(['muzzle','barrel','optic','stock'])
    q('.lower').innerHTML=buttons(['under','laser','mag'])
    o.querySelectorAll('.bar [data-k^="s:"]').forEach(b=>b.classList.toggle('on',b.dataset.k==='s:'+slot))
    q('.heading').innerHTML=(NAME[slot]||({primary:'Select weapon',camo:'Camouflage'})[slot])+`<small>${slot==='primary'?(onSten()?'Fixed stock, side feed & barrel':'Modular receiver · 7 mount points'):slot==='camo'?'Finish applies to compatible parts':A[slot].length+' compatible · '+W.name}</small>`
    q('aside').innerHTML=slot==='primary'?['mp5','sten'].map((id,i)=>`<button data-k="gun:${id}" class="${save.gun===id?'on':''}"><span>0${i+1}</span><span>${i?'Sten Mk II':'MP5'} ${save.gun===id?'✓':''}<small>${i?'Side feed · 32 rounds · 550 RPM':'Compact · 30 rounds · 800 RPM'}</small></span></button>`).join(''):
    slot==='camo'?SKINS.map((x,i)=>`<button data-k="skin:${i}" class="${finish()===i?'on':''}"><span style="height:24px;background:${x.body.camo?'linear-gradient(125deg,'+x.body.camo.join(',')+')':i===1?'#d79a2b':i===5?'#bbdef4':'#454a4e'}"></span><span>${i?x.name:'Default / Factory'} ${finish()===i?'✓':''}</span></button>`).join(''):`<button data-k="p:" class="${a?'':'on'}"><span></span><span>${a?'Remove attachment':'Default ✓'}</span></button>`+A[slot].map(x=>`<button data-k="p:${x[0]}" class="${a==x?'on':''}"><img data-t="${x[0]}" ${thumbs[x[0]]?'src="'+thumbs[x[0]]+'"':''}><span>${x[1]}${a==x?' ✓':''}<small>${entries.get(x[0]).description}</small>${effects(x)}</span></button>`).join('');
    aside.scrollTop=scroll
    q('.fit').innerHTML=a?.[2]?[['t','Adjust fit'],...(fitting?[['r','Tilt'],['f','Turn'],['x-','◀'],['x+','▶'],['y+','Up'],['y-','Down'],['z-','Back'],['z+','Fwd'],['k+','+'],['k-','−']]:[])].map(b=>`<button data-k="f:${b[0]}">${b[1]}</button>`).join(''):'';
    q('.metrics').innerHTML=['damage','mag','ads','reload','v'].map(k=>{
      const scale=k==='ads'||k==='v'?1000:1
      const value=s[k]*scale,change=value-base[k]*scale
      const name={ads:'ADS / ms',reload:'Reload / s',v:'Kick / mrad'}[k]||STAT[k]
      const delta=Math.abs(change)<.005?'':(change>0?'+':'')+Number(change.toFixed(2))
      return `<div><span>${name}</span><b>${Number(value.toFixed(2))}</b><i class="${(change<0)===LOW.includes(k)?'up':'dn'}">${delta}</i><u><i style="width:${Math.min(100,s[k]/base[k]*50)}%"></i></u></div>`
    }).join('')
  }
  let pass=0;const fill=async()=>{const s=slot,revision=++pass;for(const x of A[s]||[]){if(!x[2]||!o.isConnected)continue;const u=await thumb(s,x);if(revision!==pass||slot!=s||!o.isConnected)return;const im=q(`img[data-t="${x[0]}"]`);if(im&&u)im.src=u;WeaponAssets.trim(activeFiles)}};
  const click=async e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;const[c,v]=k.split(':');
    if(c==='save'||c==='x'){
      if(c==='save')store()
      observer.disconnect()
      R3.domElement.removeEventListener('webglcontextrestored',restored)
      o.remove();R3.renderLists.dispose();R3.setSize(1,1,false)
      await restore()
      d.querySelectorAll('img.gs').forEach(i=>i.remove())
      return done&&done()
    }
    if(c==='reset'){
      save.pick={};save.guns[save.gun]=save.pick
      for(const id in save.fit)if(id.startsWith(save.gun))delete save.fit[id]
      save.skins[save.gun]=0;SET.C.skin=0;fitting=false
      apply();await GUN.setSkin(0);draw();fill();return load3()
    }
    if(c==='gun'){if(v!==save.gun)await swap();draw();return load3()}
    if(c==='skin'){save.skins[save.gun]=+v;SET.C.skin=+v;draw();await GUN.setSkin(+v);return load3()}
    if(c=='s'){slot=v;fitting=false;draw();fill();return}
    if(c=='p'){fitting=false;v&&save.pick[slot]!==v?save.pick[slot]=v:delete save.pick[slot]}
    else if(v=='t')fitting=!fitting;else{const id=save.pick[slot],f=save.fit[save.gun+id]||(save.fit[save.gun+id]={r:0,f:0,x:0,y:0,z:0,k:1});if(v.length==1)f[v]=(f[v]+1)%4;else if(v[0]=='k')f.k*=v[1]=='+'?1.1:.9;else f[v[0]]+=v[1]=='+'?.008:-.008}
    apply();await mount();draw();fill();load3()};
  o.onclick=async e=>{
    if(pending)return
    q("output").textContent=""
    pending++
    try{await click(e)}catch(error){
      console.error(error);q('output').textContent='Load failed · retry'
      await restore();draw();load3()
    }finally{pending--}
  }
  draw();fill();load3()}
const MP5={...base,rpm:800},STEN={...base,damage:32,rpm:550,mag:32,reload:2.18,range:80,spread:.028,v:.0095,h:.0065,adsMove:.72,ads:.15};
const onSten=()=>save.gun=='sten',NO=Object.keys(A).filter(s=>!A[s].some(a=>entries.get(a[0]).weapons.includes('sten')));
function use(){Object.assign(base,onSten()?STEN:MP5);W.name=onSten()?'Sten Mk II':'MP5';W.rpm=base.rpm;apply()}
let ammo={},switching=false
async function restore(n){
  ammo={}
  save=Loadouts.read(n)
  use()
  SET.C.skin=finish()
  await GUN.setSkin(finish())
}
async function swap(){
  if(switching||STIM.active||window.KNIFE?.busy)return
  switching=true
  const from=save.gun,to=onSten()?'mp5':'sten'
  try{
    const revision=gen
    const playing=window.UI?.mode==='game'
    if(playing){
      WeaponMotion.lower()
      await new Promise(resolve=>setTimeout(resolve,105))
    }
    const next=save.guns[to]||{}
    const files=Object.values(next).map(id=>entries.get(id)?.file).filter(Boolean)
    if(to==='sten')files.push('sten')
    try{await Promise.all(files.map(WeaponAssets.load))}
    catch(error){console.warn('Swap cancelled',error);notify('Weapon unavailable · Current weapon retained');return}
    if(revision!==gen||(playing&&UI.mode!=='game'))return
    save.guns[from]=save.pick
    save.pick=save.guns[to]||{}
    save.gun=to
    use()
    ammo[from]=GSAMMO(ammo[to])
    SET.C.skin=finish()
    await GUN.setSkin(finish())
  }finally{WeaponMotion.raise();switching=false}
}
function sten(t,source){
  const src=source.clone(true)
  src.rotation.y=Math.PI
  src.scale.setScalar(.159)
  src.position.set(-.0034,1.625-.49*.159,.31)
  src.traverse(o=>{
    if(!o.isMesh)return
    o.frustumCulled=false
    Finish.apply(o,finish())
  })
  // The adapter, plunger and bullet stop stay on the receiver.
  if(t.mag){
    const mag=src.getObjectByName(T.PropertyBinding.sanitizeNodeName('Magazine_LP_Cylinder.013'))
    if(!mag)throw Error('STEN magazine node missing')
    src.updateMatrixWorld(true)
    sideMag=new T.Group()
    sideMag.position.set(.149,1.625,.473)
    sideMag.updateMatrixWorld(true)
    sideMag.attach(mag)
    t.g.add(sideMag)
  }
  t.g.add(src)
}
let dia;const diamond=()=>{if(!dia){dia=new T.TextureLoader().load('models/diamond.png');dia.wrapS=dia.wrapT=T.RepeatWrapping;dia.repeat.set(3,3);dia.flipY=false;dia.encoding=T.sRGBEncoding}return dia};
function changeFinish(i){
  save.skins[save.gun]=i
  SET.C.skin=i
  const primary=Loadouts.read()
  primary.skins[save.gun]=i
  Loadouts.write(primary)
  return GUN.setSkin(i)
}
use();SET.C.skin=finish();return{heldWeapon,showcase,get switching(){return switching},changeFinish,restore,get gun(){return save.gun},get sideMag(){return sideMag},get skin(){return finish()},swap,diamond,refresh:()=>targets.length&&mount(),fit,open,items:()=>A,equip:async(s,i)=>{i?save.pick[s]=i:delete save.pick[s];apply();await mount();return{sight:last&&[+last.y.toFixed(3),last.open],mag:W.mag,hidden:parts.filter(m=>!m.visible).length}},gunShot,opShot}})();
