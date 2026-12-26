// One serialized primary per lobby slot. Match swaps never write this record.
window.Loadouts=(()=>{
 const copy=x=>JSON.parse(JSON.stringify(x))
 let bank={},slot=0
 try{
   bank=JSON.parse(localStorage.weaponSlots||'{}')||{}
   slot=JSON.parse(localStorage['lobby.loadout']||'{}').slot||0
   if(!bank[slot])bank[slot]=JSON.parse(localStorage.gunsmith||'null')
 }catch(e){console.warn('Loadout recovery',e);bank={}}
 function read(n=slot){
   slot=n
   const x=copy(bank[n]||{})
   x.gun=x.gun==='sten'?'sten':'mp5'
   x.guns=x.guns||{}
   x.pick=x.pick||x.guns[x.gun]||{}
   x.fit=x.fit||{}
   if(!x.skins){
     let skin=0
     try{
       const old=JSON.parse(localStorage['lobby.loadout']||'{}').list?.[n]?.skin
       skin=Math.max(0,['factory','gilded','dune','arctic','crimson','diamond'].indexOf(old))
     }catch(e){console.warn('Legacy finish unavailable',e)}
     x.skins={[x.gun]:skin}
   }
   for(const [key,value] of Object.entries(x.fit)){
     if(Attachments.entries.has(key))x.fit[x.gun+key]??=value
   }
   return x
 }
 function write(x){
   x.guns[x.gun]=x.pick
   const next={...bank,[slot]:copy(x)}
   localStorage.setItem('weaponSlots',JSON.stringify(next))
   bank=next
 }
 return {read,write}
})()

window.WeaponAssets=(()=>{
 const cache=new Map()
 // The supplied 1P87 packs both lens planes into the opaque housing.
 // Separate their four triangles once, before caching or cloning the model.
 function prepare(file,scene){
   if(file==='optic_sight1p87_x1_5'){
     const mesh=scene.getObjectByProperty('isMesh',true)
     const body=mesh.geometry
     const indices=Array.from(body.index.array)
     const pane=body.clone()
     pane.setIndex(indices.splice(3148*3,12))
     body.setIndex(indices)
     const lens=new THREE.Mesh(pane,new THREE.MeshBasicMaterial({
       name:'glass',transparent:true,opacity:.05,depthWrite:false,color:0x98bad4
     }))
     mesh.add(lens)
   }
   return scene
 }
 function load(file){
   let p=cache.get(file)
   if(!p){
     p=new THREE.GLTFLoader().loadAsync('models/'+file+'.glb').then(g=>prepare(file,g.scene))
     p.catch(()=>{if(cache.get(file)===p)cache.delete(file)})
   }
   cache.delete(file);cache.set(file,p)
   return p
 }
 function trim(keep){
   for(const [key,p] of cache){
     if(cache.size<=6)break
     if(keep.has(key))continue
     cache.delete(key)
     p.then(scene=>scene.traverse(o=>{
       if(!o.isMesh)return
       o.geometry.dispose()
       for(const v of Object.values(o.material))if(v?.isTexture)v.dispose()
       o.material.dispose()
     }),()=>{})
   }
 }
 return {load,trim}
})()

// Mounted materials are owned by the assembly. Geometry and source maps are borrowed.
window.Finish={
 apply(mesh,id){
   const m=mesh.material=mesh.material.clone()
   m.envMapIntensity=.35
   // Both steel atlases use exporter BLEND despite containing no glass.
   if(/^StenMK2_/.test(m.name)||(m.name==='sight'&&!/glass/i.test(mesh.name))){m.transparent=false;m.depthWrite=true}
   if(!id||/glass|window|reticle|red_dot_plane/i.test(mesh.name)||m.transparent||/glass|lens|reticle|emissive|window|dot_material/i.test(m.name))return
   const b=SKINS[id].body
   if(b.img){m.map=GS.diamond();return}
   if(!m.map){m.color.set(b.color??b.camo[0]);return}
   if(this.maps.has(m.map)){m.map=this.maps.get(m.map);m.userData.ownedMap=true;return}
   const c=document.createElement('canvas')
   c.width=c.height=512
   const ctx=c.getContext('2d')
   ctx.fillStyle=b.camo?.[0]||'#'+b.color.toString(16).padStart(6,'0')
   ctx.fillRect(0,0,512,512)
   if(b.camo)for(let i=0;i<120;i++){
     ctx.fillStyle=b.camo[1+i%2];ctx.beginPath()
     ctx.ellipse(i*231%512,i*419%512,20+i%25,12+i%19,i,0,7);ctx.fill()
   }
   ctx.globalCompositeOperation='overlay'
   ctx.drawImage(m.map.image,0,0,512,512)
   const t=m.map.clone();t.image=c;t.needsUpdate=true
   this.maps.set(m.map,t);m.map=t;m.userData.ownedMap=true
 },
 release(group){
   group.traverse(o=>{
     if(!o.isMesh)return
     if(o.material.userData.ownedMap)o.material.map?.dispose()
     o.material.dispose()
     if(o.userData.reticle)o.geometry.dispose()
   })
   group.clear()
 }
}

window.WeaponMotion={
 drop:0,goal:0,
 lower(){this.goal=1},
 raise(){this.goal=0},
 transition(root,dt){
   this.drop+=(this.goal-this.drop)*(1-Math.exp(-dt*(this.goal?26:17)))
   root.position.y-=.27*this.drop
   root.rotation.x-=.4*this.drop
 },
 ramp(t,a,b){const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)},
 grip(scene,arms,mag,t){
   if(!mag)return
   scene.updateMatrixWorld(true)
   const undo=[]
   // Move the wrist and elbow together before the shoulder solver. Coordinates
   // are in the receiver frame, so ADS, tilt and recoil carry both hands.
   for(const a of arms){
     const up=a.up,hand=a.tip
     const grip=new THREE.Vector3(-.003,1.49,.165)
     if(a.side<0){
       const close=this.ramp(t,.045,.175)-this.ramp(t,.81,.96)
       const grasp=new THREE.Vector3(.006,-.054,-.069).applyQuaternion(mag.quaternion).add(mag.position)
       grip.set(.045,1.56,.453).lerp(grasp,close)
       undo.push([hand,hand.position.clone(),hand.quaternion.clone()])
       hand.rotateZ(-.48*close+.24*mag.rotation.z)
       hand.rotateX(.19*close+.35*mag.rotation.x)
       const open=Math.sin(Math.PI*this.ramp(t,.01,.18))+Math.sin(Math.PI*this.ramp(t,.805,.985))
       if(open>0||close>0)hand.traverse(b=>{
         if(!/^(Index|Middle|Ring|Pinky)_[12]/.test(b.name))return
         undo.push([b,b.position.clone(),b.quaternion.clone()])
         b.quaternion.slerp(new THREE.Quaternion(),open*.38+close*.16)
       })
     }
     const target=mag.parent.localToWorld(grip)
     const delta=target.sub(hand.getWorldPosition(new THREE.Vector3()))
     undo.push([up,up.position.clone(),up.quaternion.clone()])
     up.position.copy(up.parent.worldToLocal(up.getWorldPosition(new THREE.Vector3()).add(delta)))
     up.updateMatrixWorld(true)
   }
   return undo
 },
 sten:{
   sprint:[.018,-.036,.016,-9,22,10],tac:[.055,-.067,.018,37,-9,-13],
   slide:[.009,-.012,.006,-3,4,7],air:[0,.004,0,1,0,0],
   pose(root,mag,t,empty,kick,hip){
     const ease=(a,b)=>{let x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x)}
     const pull=ease(.16,.305)-ease(.665,.806)
     const drop=ease(.285,.465)-ease(.525,.685)
     const seat=Math.sin(Math.PI*ease(.805,.85))
     const turn=ease(.26,.45)-ease(.555,.69)
     const tilt=ease(0,.21)-ease(.72,1)
     const rack=empty?ease(.76,.84)-ease(.84,.96):0
     if(mag){
       // The old and replacement magazine use the same mesh, exchanged below the frame.
       mag.position.set(.149+.117*pull-.005*seat-.085*drop,1.625-.47*drop,.473-.085*drop)
       mag.rotation.set(-.25*turn,.24*turn,-.56*turn)
       mag.visible=t<.47||t>.515
     }
     root.rotation.z+=.19*tilt-.028*hip
     root.rotation.x+=.09*tilt+.065*rack+kick*.6
     root.position.y-=.036*tilt+.009*rack
     root.position.x+=.055*tilt
   }
 }
}
