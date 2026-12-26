const fs=require('node:fs')
const assert=require('node:assert/strict')
global.window=global
global.THREE=require('../vendor/three.min.js')
require('../vendor/GLTFLoader.js')
require('../js/attachments.js')
global.localStorage={setItem(k,v){this[k]=v}}
require('../js/weapon-runtime.js')

async function run(){
  let save=Loadouts.read(0)
  assert.equal(save.gun,'mp5')
  save.gun='sten'
  save.skins.sten=6
  save.pick.optic='rd222'
  Loadouts.write(save)
  delete save.pick.optic
  assert.equal(Loadouts.read(1).gun,'mp5')
  assert.equal(Loadouts.read(0).pick.optic,'rd222')
  assert.equal(Loadouts.read().skins.sten,6)
  const models=new Map()
  for(const [id,a] of Attachments.entries){
    if(!a.file){assert.equal(id,'none');continue}
    if(!models.has(a.file)){
      const b=fs.readFileSync('models/'+a.file+'.glb')
      const n=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+n))
      // Geometry-only pass. Browser suite decodes actual materials.
      j.materials=j.materials.map(()=>({}))
      j.images=[];j.textures=[]
      b.fill(32,20,20+n);Buffer.from(JSON.stringify(j)).copy(b,20)
      const gltf=await new Promise((ok,no)=>new THREE.GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'',ok,no))
      // Check the lens topology before the runtime splits this specific export.
      if(a.file==='optic_sight1p87_x1_5'){
        const index=gltf.scene.getObjectByProperty('isMesh',true).geometry.index
        assert.equal(index.count,9792)
        assert.equal(index.getX(3148*3),4274)
        const load=THREE.GLTFLoader.prototype.loadAsync
        THREE.GLTFLoader.prototype.loadAsync=async()=>gltf
        try{
          const scene=await WeaponAssets.load(a.file)
          const frame=scene.getObjectByProperty('isMesh',true)
          assert.equal(frame.geometry.index.count,9780)
          const lens=frame.children.find(o=>o.material?.name==='glass')
          assert(lens.material.transparent && !lens.material.depthWrite)
          assert.equal(lens.geometry.index.count,12)
        }finally{THREE.GLTFLoader.prototype.loadAsync=load}
      }
      models.set(a.file,gltf.scene)
    }
    const part=Attachments.mesh(models.get(a.file),[id])
    let count=0
    part.traverse(o=>{if(o.isMesh)count++})
    assert(count>0,id)
    if(a.node)assert.equal(count,1,id)
  }
  console.log('Verified',Attachments.entries.size,'options and',models.size,'GLBs')
}
run().catch(e=>{console.error(e);process.exitCode=1})
