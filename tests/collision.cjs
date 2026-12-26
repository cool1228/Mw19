// Verify broad-phase membership against an exhaustive scan of the shipped mesh.
const fs=require('node:fs'),z=require('node:zlib'),assert=require('node:assert/strict')
global.window=global
const T=global.THREE=require('../vendor/three.min.js')
require('../js/map.js')
const buf=z.gunzipSync(fs.readFileSync('js/rebirth.glb.gz')),end=20+buf.readUInt32LE(12)
const j=JSON.parse(buf.subarray(20,end))
function attribute(i){
  const a=j.accessors[i],v=j.bufferViews[a.bufferView],n=a.type==='VEC3'?3:1
  const C={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  return new T.BufferAttribute(new C(buf.buffer,buf.byteOffset+end+8+(a.byteOffset||0)+(v.byteOffset||0),a.count*n),n)
}
const list=j.meshes.map(({primitives:[p]})=>new T.Mesh(new T.BufferGeometry()
  .setAttribute('position',attribute(p.attributes.POSITION)).setIndex(attribute(p.indices))))
MAP.ready(list)
const points=[[-1.85,16.91,.62],[-33,21,-27],[-33,29,-27],[-32.1,28.2,-26.1],[-30,24,-24],[0,0,0]]
const key=t=>[t.a,t.b,t.c].map(v=>v.toArray()).join(',')
const checks=points.map(([x,y,z])=>({pos:new T.Vector3(x,y,z),expected:[]}))
const box=new T.Box3()
for(const {tri} of MAP.all()){
  box.makeEmpty().expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
  for(const {pos:{x,y,z},expected} of checks){
    if(box.min.x<=x+.65&&box.max.x>=x-.65&&box.min.z<=z+.65&&box.max.z>=z-.65&&box.max.y>=y-1&&box.min.y<=y+2.4)expected.push(key(tri))
  }
}
for(const {pos,expected} of checks){
  const actual=MAP.near(pos)
  assert.deepEqual(actual.map(e=>key(e.tri)).sort(),expected.sort())
  const start=performance.now()
  for(let i=0;i<120;i++)assert.equal(MAP.near(pos).length,actual.length)
  console.log(pos.toArray(),actual.length,'contacts, 120 warm queries (ms)',(performance.now()-start).toFixed(2))
}
