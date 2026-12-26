// Rebirth Island: loader, fast collision grid and the Arena / Rebirth choice
window.MAP=(()=>{
let on=false;try{on=localStorage.getItem('map')=='rebirth'}catch(_){}
const CELL=6,grid=new Map(),big=[],meshes=[];let cache={},built=false;
const M={on:false,preferred:on,available:false,spawn:[-4,1.05,4],spots:null};
const reductions=new Map(),chunks=[]
async function reduced(){
  if(!window.DecompressionStream)return
  try{
    const response=await fetch('js/rebirth-lod.gz')
    if(!response.ok)throw Error(response.status)
    const blob=await response.blob()
    let buf=await blob.arrayBuffer()
    if(new Uint8Array(buf)[0]===31)buf=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    const data=new Int32Array(buf)
    for(let i=0;i<data.length;){
      const [m,key,count,n]=data.subarray(i,i+4)
      if(!n||n<0||n%3||i+4+n>data.length)throw Error('Invalid LOD range')
      reductions.set(m+':'+key,{count,ix:new Uint32Array(buf,(i+4)*4,n)})
      i+=4+n
    }
  }catch(e){reductions.clear();console.warn('Using full map geometry',e)}
}
M.load=async()=>{
  const pending=reduced()
  let blob=await window.MAPFILE;window.MAPFILE=null;if(!blob)throw Error('Island download unavailable');let buf=await blob.arrayBuffer();blob=null;const h=new Uint8Array(buf,0,2);
  if(h[0]==31&&h[1]==139)buf=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const g=await new Promise((ok,no)=>new THREE.GLTFLoader().parse(buf,'',ok,no));
  M.spots=[[-1.85, 16.81, 0.62], [7.15, 16.81, 0.62], [-9.35, 16.81, 5.62], [15.15, 16.81, -26.38], [2.65, 16.81, 8.62], [16.15, 16.81, 0.62]];const s=M.spots[0];M.islandSpawn=[s[0],s[1]+.1,s[2]];
  g.scene.traverse(o=>{if(!o.isMesh)return;const j=g.parser.json
    const id=g.parser.associations.get(o).index
    o.userData.surface=j.meshes[j.nodes[id].mesh].primitives[0].material
    o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox()});
  await pending;return g};
function tri(m,i,t){
  const o=meshes[m],g=o.geometry,p=g.attributes.position,ix=g.index.array
  t.a.fromBufferAttribute(p,ix[i]).applyMatrix4(o.matrixWorld)
  t.b.fromBufferAttribute(p,ix[i+1]).applyMatrix4(o.matrixWorld)
  t.c.fromBufferAttribute(p,ix[i+2]).applyMatrix4(o.matrixWorld)
  return t
}
const extent=new THREE.Box3()
function build(list){built=true;const t=new THREE.Triangle();
  for(const o of list){extent.expandByObject(o);const m=meshes.push(o)-1,n=o.geometry.index.count;
    for(let i=0;i<n;i+=3){tri(m,i,t);const x0=Math.floor(Math.min(t.a.x,t.b.x,t.c.x)/CELL),x1=Math.floor(Math.max(t.a.x,t.b.x,t.c.x)/CELL),z0=Math.floor(Math.min(t.a.z,t.b.z,t.c.z)/CELL),z1=Math.floor(Math.max(t.a.z,t.b.z,t.c.z)/CELL);
      if((x1-x0+1)*(z1-z0+1)>60){big.push({tri:tri(m,i,new THREE.Triangle())});continue}
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const k=x+','+z;let c=grid.get(k);if(!c)grid.set(k,c=[]);c.push(m,i)}}}
  for(const [k,v] of grid)grid.set(k,new Uint32Array(v))}
// Rays walk the same grid as collision, so a shot tests a few hundred triangles instead of 645,000
const rt={tri:new THREE.Triangle()},hitP=new THREE.Vector3(),best=new THREE.Vector3();
function cast(rc,out){const o=rc.ray.origin,d=rc.ray.direction;// Audio impact rays can have infinite range. Bound misses by the map extent.
  if(!rc.ray.intersectsBox(extent))return
  let dist=Math.min(rc.far,Math.max(o.distanceTo(extent.min),o.distanceTo(extent.max))+extent.min.distanceTo(extent.max)),face=null,obj=null;
  const test=(m,t)=>{if(!rc.ray.intersectTriangle(t.a,t.b,t.c,false,hitP))return;const l=o.distanceTo(hitP);if(l<dist&&l>=rc.near){dist=l;best.copy(hitP);obj=meshes[m]||meshes[0];face={normal:t.getNormal(new THREE.Vector3())};if(face.normal.dot(d)>0)face.normal.negate()}};
  for(const b of big)test(0,b.tri);
  let x=Math.floor(o.x/CELL),z=Math.floor(o.z/CELL);const sx=d.x>0?1:-1,sz=d.z>0?1:-1,dx=d.x?Math.abs(CELL/d.x):Infinity,dz=d.z?Math.abs(CELL/d.z):Infinity;
  let tx=d.x?((x+(d.x>0))*CELL-o.x)/d.x:Infinity,tz=d.z?((z+(d.z>0))*CELL-o.z)/d.z:Infinity,entry=0;
  while(entry<=dist){const g=grid.get(x+','+z);if(g)for(let i=0;i<g.length;i+=2)test(g[i],tri(g[i],g[i+1],rt.tri));
    if(tx<tz){entry=tx;tx+=dx;x+=sx}else{entry=tz;tz+=dz;z+=sz}if(entry==Infinity)break}
  if(obj)out.push({distance:dist,point:best.clone(),object:obj,face})}
// All island nodes use world coordinates. Each cell owns only index lists.
M.chunk=(list,root,sea)=>{
  const v=new THREE.Vector3()
  for(const o of list){
    if(o===sea)continue
    const src=o.geometry,ix=src.index.array,pos=src.attributes.position.array,cells=new Map()
    for(let i=0;i<ix.length;i+=3){
      const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2]
      const key=Math.floor((pos[a]+pos[b]+pos[c])/96)*1024+Math.floor((pos[a+2]+pos[b+2]+pos[c+2])/96)
      let cell=cells.get(key)
      if(!cell)cells.set(key,cell=[])
      cell.push(ix[i],ix[i+1],ix[i+2])
    }
    for(const [key,ids] of cells){
      const box=new THREE.Box3()
      for(const i of ids)box.expandByPoint(v.fromArray(pos,3*i))
      const make=indices=>{
        const g=new THREE.BufferGeometry()
        for(const [k,a] of Object.entries(src.attributes))g.setAttribute(k,a)
        g.setIndex(new THREE.BufferAttribute(new ix.constructor(indices),1))
        g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new THREE.Sphere())
        return g
      }
      const full=make(ids),alt=reductions.get(o.userData.surface+':'+key)
      const mesh=new THREE.Mesh(full,o.material)
      mesh.matrixAutoUpdate=false;mesh.castShadow=mesh.receiveShadow=true
      root.add(mesh)
      if(alt?.count===ids.length)chunks.push({mesh,box,full,far:make(alt.ix)})
    }
    o.visible=false
  }
  reductions.clear()
}
M.detail=(eye,range)=>{
  for(const c of chunks){
    const d=c.box.distanceToPoint(eye)
    if(d>range+3)c.mesh.geometry=c.far
    else if(d<range)c.mesh.geometry=c.full
  }
}
M.terrain=()=>meshes.find(o=>o.userData.surface===253)
M.ready=list=>{build(list);list.forEach((m,i)=>m.raycast=i?()=>{}:cast)};
// Each nearby triangle is prepared once, with its box and normal, so a physics tick only touches what is in reach
const made=new Map();let stamp=0;
const prep=t=>{const n=t.getNormal(new THREE.Vector3()),v=[t.a,t.b,t.c],lo=k=>Math.min(...v.map(p=>p[k])),hi=k=>Math.max(...v.map(p=>p[k]));return{tri:t,n,x0:lo('x'),x1:hi('x'),y0:lo('y'),y1:hi('y'),z0:lo('z'),z1:hi('z'),s:0}};
let bigP;
M.near=P=>{const out=[];if(made.size>18000){cache={};made.clear()}stamp++;const R=.65,take=e=>{if(e.s!==stamp){e.s=stamp;if(e.x0<=P.x+R&&e.x1>=P.x-R&&e.z0<=P.z+R&&e.z1>=P.z-R&&e.y1>=P.y-1&&e.y0<=P.y+2.4)out.push(e)}};
  for(const e of bigP||(bigP=big.map(b=>prep(b.tri))))take(e);
  for(let x=Math.floor((P.x-R)/CELL);x<=Math.floor((P.x+R)/CELL);x++)for(let z=Math.floor((P.z-R)/CELL);z<=Math.floor((P.z+R)/CELL);z++){
    const k=x+','+z;let c=cache[k];if(!c){const g=grid.get(k)||[];c=cache[k]=[];for(let i=0;i<g.length;i+=2){const id=g[i]*1e7+g[i+1];let e=made.get(id);if(!e)made.set(id,e=prep(tri(g[i],g[i+1],new THREE.Triangle())));c.push(e)}}
    for(const e of c)take(e)}
  return out};
// Walking: the body only collides sideways and overhead, and the feet follow the floor at a limited speed.
// Anything up to STEP high is climbed like a ramp, and no contact can throw the player upward.
const STEP=.5,RAD=.35,c=new THREE.Vector3(),q=new THREE.Vector3(),n=new THREE.Vector3();
function floorAt(list,x,z,lo,hi){let best=null;for(const e of list){if(Math.abs(e.n.y)<.65||x<e.x0||x>e.x1||z<e.z0||z>e.z1||e.y1<lo||e.y0>hi)continue;
  const{a,b,c:d}=e.tri,det=(b.z-d.z)*(a.x-d.x)+(d.x-b.x)*(a.z-d.z);if(Math.abs(det)<1e-9)continue;
  const u=((b.z-d.z)*(x-d.x)+(d.x-b.x)*(z-d.z))/det,v=((d.z-a.z)*(x-d.x)+(a.x-d.x)*(z-d.z))/det,w=1-u-v;if(u<-.001||v<-.001||w<-.001)continue;
  const y=u*a.y+v*b.y+w*d.y;if(y>=lo&&y<=hi&&(best===null||y>best))best=y}return best}
M.walk=(P,vel,height,was,dt)=>{
  const list=M.near(P);
  for(const h of[STEP+RAD,height/2,height-RAD]){if(h<STEP+RAD-.001)continue;for(const e of list){
    c.set(P.x,P.y+h,P.z);if(e.y1<c.y-RAD||e.y0>c.y+RAD)continue;e.tri.closestPointToPoint(c,q);n.subVectors(c,q);const d=n.length();
    if(d>=RAD||d<1e-6)continue;n.divideScalar(d);if(n.y>.65)continue;
    if(n.y<-.65&&vel.y>0){P.y-=Math.min(RAD-d,.1);vel.y=0;continue}
    n.y=0;if(n.lengthSq()<.01)continue;n.normalize();P.addScaledVector(n,Math.min(RAD-d,.15));const v=vel.dot(n);if(v<0)vel.addScaledVector(n,-v)}}
  const rising=vel.y>.01,walking=was&&!rising,lo=P.y-(walking?.45:.02),hi=P.y+(walking?STEP:rising?.05:.3);
  let floor=null;for(const[x,z]of[[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]]){const y=floorAt(list,P.x+x,P.z+z,lo,hi);if(y!==null&&(floor===null||y>floor))floor=y}
  if(floor===null)return false;
  const sp=Math.hypot(vel.x,vel.z);let target=floor;
  if(walking&&sp>.5){let sum=floor,k=1;for(const o of[-.3,.3]){const y=floorAt(list,P.x+vel.x/sp*o,P.z+vel.z/sp*o,floor-.35,floor+.35);if(y!==null){sum+=y;k++}}target=sum/k}
  if(!walking){P.y=Math.max(P.y,target);vel.y=0;return true}
  P.y+=Math.max(-8*dt,Math.min(Math.max(2.5,sp*1.1)*dt,target-P.y));vel.y=0;return true};
M.all=function*(){const t=new THREE.Triangle(),v={tri:t};for(let m=0;m<meshes.length;m++){const n=meshes[m].geometry.index.count;for(let i=0;i<n;i+=3){tri(m,i,t);yield v}}};
M.set=id=>{
  if(!['arena','rebirth'].includes(id)||!M.activate||id==='rebirth'&&!M.available)return false
  if((id==='rebirth')!==M.on)M.activate(id)
  try{localStorage.setItem('map',id)}catch(_){}
  return true
}
return M})();
