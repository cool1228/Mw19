// Eight concurrent impacts, recycled in the same order as the tracer pool.
window.Impacts=(()=>{
 const pool=[],clock=new THREE.Clock(),now={value:0}
 let cursor=0,halo
 function init(world,flash){
   const g=new THREE.BufferGeometry(),v=[]
   for(let i=0;i<16;i++)v.push(Math.random()*3-1.5,Math.random()*2.4,Math.random()*3-1.5)
   g.setAttribute('position',new THREE.Float32BufferAttribute(v,3))
   const pulse=new THREE.ShaderMaterial({
     uniforms:{age:now,glow:{value:0}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
     vertexShader:`uniform float age;void main(){
       vec3 p=age*position-vec3(0.,4.9*age*age,0.);
       vec4 mv=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*mv;gl_PointSize=clamp(44./max(.1,-mv.z),2.,9.);
     }`,
     fragmentShader:`uniform float age,glow;void main(){
       float r=length(gl_PointCoord-.5)*2.;
       float a=(1.-smoothstep(.08,.39,r))+glow*.28*(1.-smoothstep(.1,1.,r));
       gl_FragColor=vec4(1.,.69,.34,a*(1.-smoothstep(.015,.26,age)));
     }`
   })
   for(let i=0;i<8;i++){
     const obj=new THREE.Points(g,pulse.clone())
     obj.visible=false;obj.frustumCulled=false;world.add(obj);pool.push(obj)
   }
   pulse.dispose()
   const c=document.createElement('canvas');c.width=c.height=64
   const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(32,32,0,32,32,32)
   grad.addColorStop(0,'#ffffcd');grad.addColorStop(.24,'#ffa14166');grad.addColorStop(1,'#ff931400')
   ctx.fillStyle=grad;ctx.fillRect(0,0,64,64)
   halo=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.53}))
   halo.scale.set(.18,.18,1);flash.add(halo)
 }
 function emit(position,delay){
   const obj=pool[cursor++%pool.length]
   obj.position.copy(position);obj.rotation.y=Math.random()*6.28
   obj.userData.start=clock.getElapsedTime()+delay
 }
 function frame(other){
   const q=Quality.active,t=clock.getElapsedTime()
   halo.visible=q.bloom
   if(other)other.children[other.children.length-1].visible=q.bloom
   for(const o of pool){
     const age=t-o.userData.start
     o.visible=q.particles>=2&&age>=0&&age<.26
     if(o.visible){
       o.geometry.setDrawRange(0,q.particles===3?16:8)
       o.material.uniforms.age.value=age;o.material.uniforms.glow.value=+q.bloom
     }
   }
 }
 return {init,emit,frame}
})()
