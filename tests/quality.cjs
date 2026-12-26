// Exercise the exact settings model the iframe and map use, without a GPU.
const assert=require('node:assert/strict')
global.window=global
global.matchMedia=()=>({matches:true})
global.addEventListener=()=>{}
global.SET={C:{graphics:{},res:1,fps:0,aa:true,ao:'Preset',shadows:'Preset',reflect:'Preset'},save(){}}
global.MAP={on:true}
global.GFX={name:'Medium',apply(n){this.name=n}}
global.UI={apply(k,v){
 if(k==='preset'){Quality.reset();GFX.apply(v)}
 else SET.C[k]=v
}}
require('../js/quality.js')
const read=()=>Quality.read(GFX.name)
const rows=Quality.rows()
for(const [k,v,options] of rows){
 const old=read()
 const next=Array.isArray(options)?(v===options[0]?options[1]:options[0]):options.split('|').find(s=>s!==v)
 Quality.change(k,next)
 assert.equal(Quality.values()['Graphics.'+k],next,k)
 if(!['Anti-aliasing','Resolution scale','FPS limit'].includes(k))assert.notDeepEqual(read(),old,k)
 Quality.change(k,v)
}
Quality.change('Preset','Ultra')
assert.equal(read().sh,2048)
Quality.change('Shadow quality','Off')
assert.equal(read().sh,0)
assert.equal(Quality.values()['Graphics.Preset'],'Custom')
Quality.change('Preset','Medium')
assert.equal(read().sh,768)
assert.equal(Quality.values()['Graphics.FPS limit'],'Unlimited')
global.innerWidth=844;global.innerHeight=390
let ratio=1
global.R={getPixelRatio:()=>ratio,setPixelRatio:v=>ratio=v,capabilities:{maxTextureSize:4096},
 info:{memory:{},render:{},programs:[]},domElement:{}}
Quality.use('Medium')
const base=ratio
let t=0
for(let i=0;i<75;i++)Quality.frame(t+=40)
assert.equal(ratio,base)
for(let i=0;i<45;i++)Quality.frame(t+=40)
assert.ok(ratio<base)
for(let i=0;i<2000;i++)Quality.frame(t+=16)
assert.equal(ratio,base)
assert.equal(Quality.history.length<=60,true)
console.log(rows.length,'graphics controls and adaptive hysteresis passed')
