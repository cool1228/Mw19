// Offline only. NODE_PATH pointing at meshoptimizer@0.23.0's node_modules.
const {MeshoptSimplifier:s}=require('meshoptimizer'),fs=require('fs'),z=require('zlib')
const buf=z.gunzipSync(fs.readFileSync('js/rebirth.glb.gz')),end=20+buf.readUInt32LE(12)
const j=JSON.parse(buf.subarray(20,end)),out=[]
function array(i){
 const a=j.accessors[i],v=j.bufferViews[a.bufferView]
 const C={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
 return new C(buf.buffer,buf.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==='VEC3'?3:1))
}
let total=0,after=0
s.ready.then(()=>{
 for(const [mesh,{primitives:[p]}] of j.meshes.entries()){
  const ix=array(p.indices),v=array(p.attributes.POSITION)
  const cells=new Map()
  for(let i=0;i<ix.length;i+=3){
   const grid=k=>Math.floor((v[3*ix[i]+k]+v[3*ix[i+1]+k]+v[3*ix[i+2]+k])/(3*32))
   const key=grid(0)*1024+grid(2)
   if(!cells.has(key))cells.set(key,[])
   cells.get(key).push(ix[i],ix[i+1],ix[i+2])
  }
  for(const [key,list] of cells){
   total+=list.length
   if(list.length<1200){after+=list.length;continue}
   const [lod]=s.simplify(new Uint32Array(list),v,3,Math.floor(list.length/12)*3,.0015,['LockBorder'])
   if(lod.length>.87*list.length||!lod.length){after+=list.length;continue}
   after+=lod.length
   out.push(Buffer.from(new Int32Array([mesh,key,list.length,lod.length]).buffer),Buffer.from(lod.buffer,lod.byteOffset,lod.byteLength))
  }
 }
 console.log(total/3,after/3)
 fs.writeFileSync('js/rebirth-lod.gz',z.gzipSync(Buffer.concat(out),{level:9}))
})
