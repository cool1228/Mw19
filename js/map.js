// Rebirth Island: loader, fast collision grid and an Arena / Rebirth switch in the lobby
window.MAP=(()=>{
let on=false;try{on=localStorage.getItem('map')=='rebirth'}catch(_){}
const CELL=6,grid=new Map(),big=[],meshes=[];let cache={},built=false;
const M={on,spawn:[-4,1.05,4],spots:null};
M.load=async()=>{
  const r=await fetch('js/rebirth.glb.gz');if(!r.ok)throw Error('map missing');
  const rd=r.body.getReader(),parts=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);n+=value.length;window.LOADBAR&&LOADBAR(Math.min(1,n/17111451),'Downloading map')}
  let buf=await new Blob(parts).arrayBuffer();const h=new Uint8Array(buf,0,2);
  if(h[0]==31&&h[1]==139)buf=await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const g=await new Promise((ok,no)=>new THREE.GLTFLoader().parse(buf,'',ok,no));
  M.spots=[[-1.85, 16.81, 0.62], [7.15, 16.81, 0.62], [-9.35, 16.81, 5.62], [15.15, 16.81, -26.38], [2.65, 16.81, 8.62], [16.15, 16.81, 0.62]];const s=M.spots[0];M.spawn=[s[0],s[1]+.1,s[2]];
  g.scene.traverse(o=>{if(!o.isMesh)return;o.geometry=o.geometry.toNonIndexed();o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox()});
  return g};
function tri(m,i,t){const p=meshes[m].geometry.attributes.position,e=meshes[m].matrixWorld;t.a.fromBufferAttribute(p,i).applyMatrix4(e);t.b.fromBufferAttribute(p,i+1).applyMatrix4(e);t.c.fromBufferAttribute(p,i+2).applyMatrix4(e);return t}
function build(list){built=true;const t=new THREE.Triangle();
  for(const o of list){const m=meshes.push(o)-1,n=o.geometry.attributes.position.count;
    for(let i=0;i<n;i+=3){tri(m,i,t);const x0=Math.floor(Math.min(t.a.x,t.b.x,t.c.x)/CELL),x1=Math.floor(Math.max(t.a.x,t.b.x,t.c.x)/CELL),z0=Math.floor(Math.min(t.a.z,t.b.z,t.c.z)/CELL),z1=Math.floor(Math.max(t.a.z,t.b.z,t.c.z)/CELL);
      if((x1-x0+1)*(z1-z0+1)>60){big.push({tri:tri(m,i,new THREE.Triangle())});continue}
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const k=x+','+z;let c=grid.get(k);if(!c)grid.set(k,c=[]);c.push(m,i)}}}}
// Rays walk the same grid as collision, so a shot tests a few hundred triangles instead of 645,000
const rt={tri:new THREE.Triangle()},hitP=new THREE.Vector3(),best=new THREE.Vector3();
function cast(rc,out){const o=rc.ray.origin,d=rc.ray.direction;let dist=rc.far,face=null,obj=null;
  const test=(m,t)=>{if(!rc.ray.intersectTriangle(t.a,t.b,t.c,false,hitP))return;const l=o.distanceTo(hitP);if(l<dist&&l>=rc.near){dist=l;best.copy(hitP);obj=meshes[m]||meshes[0];face={normal:t.getNormal(new THREE.Vector3())};if(face.normal.dot(d)>0)face.normal.negate()}};
  for(const b of big)test(0,b.tri);
  let x=Math.floor(o.x/CELL),z=Math.floor(o.z/CELL);const sx=d.x>0?1:-1,sz=d.z>0?1:-1,dx=d.x?Math.abs(CELL/d.x):Infinity,dz=d.z?Math.abs(CELL/d.z):Infinity;
  let tx=d.x?((x+(d.x>0))*CELL-o.x)/d.x:Infinity,tz=d.z?((z+(d.z>0))*CELL-o.z)/d.z:Infinity,entry=0;
  while(entry<=dist){const g=grid.get(x+','+z);if(g)for(let i=0;i<g.length;i+=2)test(g[i],tri(g[i],g[i+1],rt.tri));
    if(tx<tz){entry=tx;tx+=dx;x+=sx}else{entry=tz;tz+=dz;z+=sz}if(entry==Infinity)break}
  if(obj)out.push({distance:dist,point:best.clone(),object:obj,face})}
M.ready=list=>{build(list);list.forEach((m,i)=>m.raycast=i?()=>{}:cast)};
M.near=P=>{const out=big.slice();for(let x=Math.floor((P.x-.6)/CELL);x<=Math.floor((P.x+.6)/CELL);x++)for(let z=Math.floor((P.z-.6)/CELL);z<=Math.floor((P.z+.6)/CELL);z++){
  const k=x+','+z;let c=cache[k];if(!c){const g=grid.get(k)||[];c=cache[k]=[];for(let i=0;i<g.length;i+=2)c.push({tri:tri(g[i],g[i+1],new THREE.Triangle())})}for(const t of c)out.push(t)}return out};
M.all=function*(){const t=new THREE.Triangle(),v={tri:t};for(let m=0;m<meshes.length;m++){const n=meshes[m].geometry.attributes.position.count;for(let i=0;i<n;i+=3){tri(m,i,t);yield v}}};
// switch lives in the lobby only; changing map reloads the game
setInterval(()=>{for(const f of document.querySelectorAll('iframe')){try{const d=f.contentDocument;if(!d||!d.body||d.getElementById('map-switch'))continue;
  const b=d.createElement('button');b.id='map-switch';b.textContent='Map: '+(on?'Rebirth Island':'Arena')+' ⇄';
  b.style.cssText='position:fixed;left:50%;transform:translateX(-50%);top:calc(64px + env(safe-area-inset-top));z-index:999;padding:8px 14px;font:600 13px system-ui;color:#fff;background:#14171ddd;border:1px solid #ffffff55;border-radius:6px';
  b.onclick=e=>{e.stopPropagation();try{localStorage.setItem('map',on?'arena':'rebirth')}catch(_){}location.reload()};d.body.appendChild(b)}catch(_){}}},500);
return M})();
