// Seeded tufts on exposed terrain only. No alpha cards or per-blade game objects.
window.Ground=(()=>{
 const cells=[],wind={value:0},frustum=new THREE.Frustum(),vp=new THREE.Matrix4()
 let seed=39
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 function build(root,terrain,H,N,x0,z0,w,d,cover){
   if(!terrain||!R.capabilities.isWebGL2&&!R.extensions.has('ANGLE_instanced_arrays'))return
   const {attributes:{position:p},index}=terrain.geometry
   const tri=new THREE.Triangle(),normal=new THREE.Vector3(),groups=new Map()
   for(let i=0;i<index.count;i+=3){
     tri.a.fromBufferAttribute(p,index.getX(i));tri.b.fromBufferAttribute(p,index.getX(i+1));tri.c.fromBufferAttribute(p,index.getX(i+2))
     if(tri.getNormal(normal).y<.75)continue
     const {a,b,c}=tri
     for(let left=tri.getArea()*4.8+random();left>=1;left--){
       let u=random(),v=random()
       if(u+v>1){u=1-u;v=1-v}
       const x=a.x*u+b.x*v+c.x*(1-u-v),z=a.z*u+b.z*v+c.z*(1-u-v),y=a.y*u+b.y*v+c.y*(1-u-v)
       const k=Math.floor((x-x0)*N/w)+N*Math.floor((z-z0)*N/d)
       if(y<1||Math.abs(H[k]-y)>.28||cover[k]||cover[k-1]||cover[k+1]||cover[k-N]||cover[k+N])continue
       const patch=.48+.24*Math.sin(x*.83+Math.sin(z))+.24*Math.cos(z*.66-x*.38)
       if(patch<.34||random()>patch)continue
       const id=Math.floor(x/18)*1000+Math.floor(z/18)
       if(!groups.has(id))groups.set(id,[])
       groups.get(id).push([x,y,z,patch,normal.x,normal.y,normal.z])
     }
   }
   const verts=[],colors=[]
   for(let i=0;i<14;i++){
     const a=i*2.4,x=Math.cos(a),z=Math.sin(a),h=.08+.15*random(),r=.23*random()
     for(const [offset,spread,t] of [[0,-.016,0],[0,.016,0],[.062,0,1]]){
       verts.push(x*(r+offset)-z*spread,h*t,z*(r+offset)+x*spread)
       colors.push(.31+.92*t,.30+.79*t,.21+.60*t)
     }
   }
   const g=new THREE.BufferGeometry()
   g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3))
   g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
   const normals=[]
   for(let i=0;i<verts.length;i+=3)normals.push(0,1,0)
   g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3))
   const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true})
   m.onBeforeCompile=s=>{
     s.uniforms.wind=wind
     // A translucent blade receives sky light on both sides.
     s.fragmentShader=s.fragmentShader.replace('( gl_FrontFacing ) ? vLightFront : vLightBack','vLightFront')
       .replace('( gl_FrontFacing ) ? vIndirectFront : vIndirectBack','vIndirectFront')
     s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       vec3 transformed=position;
       transformed.x+=position.y*.14*sin(wind*1.8+dot(instanceMatrix[3].xz,vec2(.8,.32))); `)
   }
   const dummy=new THREE.Object3D(),col=new THREE.Color()
   for(const list of groups.values()){
     const mesh=new THREE.InstancedMesh(g,m,list.length),box=new THREE.Box3()
     mesh.frustumCulled=false;mesh.receiveShadow=true
     for(let i=list.length-1;i>=0;i--){
       const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]]
       const [x,y,z,k,nx,ny,nz]=list[i]
       dummy.position.set(x,y-.016,z);dummy.quaternion.setFromUnitVectors(UP,normal.set(nx,ny,nz));dummy.rotateY(random()*6.28)
       dummy.scale.set(1,.48+k*.5+random()*.42,1);dummy.updateMatrix()
       mesh.setMatrixAt(i,dummy.matrix);box.expandByPoint(dummy.position)
       mesh.setColorAt(i,col.setRGB(.10+.115*random(),.12+.08*k,.041+.036*random()))
     }
     cells.push({box:box.expandByScalar(.4),mesh,n:list.length});root.add(mesh)
   }
 }
 function update(camera,q){
   wind.value=performance.now()/1000%3600
   camera.updateMatrixWorld()
   frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   for(const {mesh,box,n} of cells){
     const d=box.distanceToPoint(camera.position)
     mesh.count=Math.floor(n*q.density*Math.max(0,1-(d/q.distance)**2))
     mesh.visible=mesh.count>0&&frustum.intersectsBox(box)
   }
 }
 return {build,update,cells}
})()
