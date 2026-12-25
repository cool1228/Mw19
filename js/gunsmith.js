// Gunsmith: attachments, stats, fit controls and real-model previews for the MP5
window.GS=(()=>{
const T=THREE,W=WEAPONS.mp5,base=JSON.parse(JSON.stringify({damage:W.damage,mag:W.mag,reload:W.reload,range:W.range,spread:W.spread,adsSpread:W.adsSpread,adsZoom:W.adsZoom,adsMove:W.adsMove,v:W.recoil.v,h:W.recoil.h,ads:.14}));
// slot: [position in gun space, length in metres]
const SLOT={optic:[[-.0034,1.675,.40],.09],muzzle:[[-.0034,1.625,.70],.13],barrel:[[-.0034,1.62,.56],.19],under:[[-.0034,1.56,.53],.1],laser:[[.03,1.625,.55],.08],mag:[[-.0034,1.50,.44],.17],stock:[[-.0034,1.61,.13],.22]};
// id, name, file, stat changes (multipliers; mag is rounds)
const A={
optic:[['rd222','RD222 Red Dot','rd222x1',{ads:1.03,adsZoom:.97}],['rd999','RD999 Red Dot','rd999x1',{ads:1.05,adsSpread:.9}],['holo','Holographic 1.5x','modern_holographic',{ads:1.09,adsZoom:.72}]],
muzzle:[['supp','SOCOM Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Socom'],['comp','Compensator','compensator',{v:.82,ads:1.04}],['ak','7.62 Muzzle Brake','ak_7_62x39_muzzle_',{h:.75,v:.93,spread:1.06}],['heart','Flash Hider','heart_rifle_flash_',{h:.88}],['hux','HUXWRX Hider','huxwrx_flash_hider',{v:.9,range:1.04}]],
barrel:[['quad','10.5" Quad Rail','10_5_quad_rail_fde',{range:1.25,spread:.88,ads:1.1,adsMove:.93}]],
under:[['afg','AFG-2 Angled Grip','afg_2_angled_foreg',{ads:.9,h:.93}],['light','Light Grip','light_grip',{ads:.94,adsMove:1.08}],['mgrip','Magpul Grip','magpul_grip',{v:.86,ads:1.05}]],
laser:[['sbal','SBAL-PL Laser','laser_sight_sbal_p',{spread:.75}],['perst','PERST-4 Laser','zenitco_perst_4_la',{spread:.65,ads:.96,adsMove:.96}]],
mag:[['pmag','PMAG 30','magpul_pmag_30',{reload:.85}],['stanag','STANAG 40','stanag_magazine',{mag:40,reload:1.1,ads:1.05,adsMove:.95}]],
stock:[['ubr','UBR Gen2 Stock','magpul_ubr_gen2_st',{v:.85,h:.9,ads:1.08}],['skel','Skeleton Stock','skeletonized_polym',{ads:.88,adsMove:1.1,v:1.08}]]};
const PRE={optic:'optic',muzzle:'muzzle',barrel:'barrel',under:'under',laser:'laser',mag:'mag',stock:'stock'};
let save={pick:{},fit:{}};try{Object.assign(save,JSON.parse(localStorage.getItem('gunsmith')))}catch(_){}
const store=()=>{try{localStorage.setItem('gunsmith',JSON.stringify(save))}catch(_){}};
const item=s=>A[s].find(a=>a[0]==save.pick[s]);
function stats(){const o={...base};for(const s in A){const a=item(s);if(a)for(const k in a[3])k=='mag'?o.mag=a[3][k]:o[k]*=a[3][k]}return o}
function apply(){const o=stats();for(const k of['damage','mag','reload','range','spread','adsSpread','adsZoom','adsMove'])W[k]=o[k];W.recoil.v=o.v;W.recoil.h=o.h;W.adsTime=o.ads}
const cache={};let targets=[],eye=null;
const load=(s,a)=>cache[a[0]]||(cache[a[0]]=new Promise((ok,no)=>new T.GLTFLoader().load(`models/${PRE[s]}_${a[2]}.glb`,g=>ok(g.scene),undefined,no)));
async function mount(){const jobs={};for(const s in A){const a=item(s);if(a)try{jobs[s]=[a,await load(s,a)]}catch(e){console.warn('[gunsmith]',a[2],e)}}
  for(const t of targets){for(const c of t.g.children.slice())t.g.remove(c);
    for(const s in jobs){const[a,src]=jobs[s],f=save.fit[a[0]]||{r:0,f:0,x:0,y:0,z:0,k:1};
      let m=(a[4]&&src.getObjectByName(findName(src,a[4])))||src;
      m.updateMatrixWorld(true);const c=m.clone(true);m.matrixWorld.decompose(c.position,c.quaternion,c.scale);
      const spin=new T.Group();spin.add(c);let b=new T.Box3().setFromObject(spin),d=b.getSize(new T.Vector3());
      // longest axis along the barrel (mags and grips stand upright)
      const up=s=='mag'||(s=='under'&&d.y>=d.x&&d.y>=d.z);
      if(!up){if(d.y>d.x&&d.y>d.z)spin.rotation.x=Math.PI/2;else if(d.x>d.z)spin.rotation.y=Math.PI/2}
      const turn=new T.Group();turn.add(spin);turn.rotation.set(f.r*Math.PI/2,f.f*Math.PI/2,0);b=new T.Box3().setFromObject(turn);d=b.getSize(new T.Vector3());
      turn.position.copy(b.getCenter(new T.Vector3())).negate();const wrap=new T.Group();wrap.add(turn);
      wrap.scale.setScalar(SLOT[s][1]*f.k/Math.max(d.x,d.y,d.z));const p=SLOT[s][0];wrap.position.set(p[0]+f.x,p[1]+f.y,p[2]+f.z);
      wrap.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material.envMapIntensity=.3}});t.g.add(wrap)}}
  const o=item('optic');eye&&eye(o?.032+(save.fit[o[0]]?.y||0):0)}
const findName=(src,n)=>{let r;src.traverse(o=>{if(!r&&o.name.startsWith(n))r=o.name});return r};
// called once from the weapon loader
function fit(still,bone,inv,bind,M,origin,setEye){eye=setEye;
  const live=new T.Group();live.matrixAutoUpdate=false;live.matrix.multiplyMatrices(inv,bind);bone.add(live);
  const st=new T.Group();st.matrixAutoUpdate=false;st.matrix.makeTranslation(-origin.x,-origin.y,-origin.z).multiply(M).multiply(bind);still.add(st);
  targets=[{g:live},{g:st}];mount()}
let shot;
function snap(obj,side){shot=shot||new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});shot.setSize(480,side?220:480);shot.outputEncoding=T.sRGBEncoding;
  const sc=new T.Scene(),d=new T.DirectionalLight(0xffffff,1.1);d.position.set(2,3,2);sc.add(new T.HemisphereLight(0xffffff,0x333333,1),d,obj);obj.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(obj),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),asp=side?480/220:1;
  const h=Math.max(s.y,(side?Math.max(s.x,s.z):s.x)/asp)*.56,cam=new T.OrthographicCamera(-h*asp,h*asp,h,-h,.01,50);
  cam.position.copy(c);side&&s.z>s.x?cam.position.x+=5:cam.position.z+=5;cam.lookAt(c);shot.render(sc,cam);return shot.domElement.toDataURL()}
const gunShot=()=>{try{const w=GUN.vm.world.children[0].clone();w.position.set(0,0,0);w.rotation.set(0,0,0);return snap(w,true)}catch(_){return''}};
const opShot=()=>{try{const m=T.SkeletonUtils.clone(model);m.position.set(0,0,0);m.rotation.set(0,Math.PI,0);return snap(m,false)}catch(_){return''}};
function open(d,done,at){d.getElementById('gsm')?.remove();const o=d.createElement('div');o.id='gsm';let slot=at||'optic';
  o.style.cssText='position:fixed;inset:0;z-index:10000;background:#07090c;color:#fff;overflow:auto;touch-action:pan-y;padding:8px max(14px,env(safe-area-inset-right)) 14px max(14px,env(safe-area-inset-left));font:13px Saira,sans-serif';d.body.appendChild(o);
  const btn=(k,t,on)=>`<button data-k="${k}" style="font:inherit;color:#fff;background:${on?'#3a3010':'#151a21'};border:1px solid ${on?'#ffc23d':'#39414d'};padding:8px 10px;margin:0 4px 4px 0">${t}</button>`;
  const rows=[['Damage','damage',1,0],['Range','range',1,0],['Magazine','mag',1,0],['Reload (s)','reload',1,1],['ADS time (ms)','ads',1000,1],['Vertical recoil','v',1000,1],['Side recoil','h',1000,1],['Hip spread','spread',1000,1],['ADS move','adsMove',100,0]];
  const draw=()=>{const s=stats(),a=item(slot);
    o.innerHTML=`<div>${btn('x','Back')}<b>GUNSMITH · MP5</b></div><img src="${gunShot()}" style="display:block;width:100%;max-width:520px;max-height:34vh;object-fit:contain;margin:auto">
    <div>${Object.keys(A).map(k=>btn('s:'+k,k.toUpperCase()+(save.pick[k]?' ●':''),k==slot)).join('')}</div>
    <div>${btn('p:','None',!a)}${A[slot].map(x=>btn('p:'+x[0],x[1],a==x)).join('')}${slot=='optic'?btn('no','🔒 Scopes: snipers only'):''}</div>
    ${a?`<div>Fit: ${[['r','Tilt 90°'],['f','Turn 90°'],['x-','◀'],['x+','▶'],['y+','Up'],['y-','Down'],['z-','Back'],['z+','Fwd'],['k+','Bigger'],['k-','Smaller']].map(b=>btn('f:'+b[0],b[1])).join('')}</div>`:''}
    ${rows.map(([n,k,m,low])=>{const v=s[k]*m,dv=v-base[k]*m;return`<div style="display:flex;justify-content:space-between;max-width:320px"><span>${n}</span><span>${+v.toFixed(2)} <b style="color:${(dv<0)==!!low?'#6d6':'#e66'}">${Math.abs(dv)<.005?'':(dv>0?'+':'')+dv.toFixed(2)}</b></span></div>`}).join('')}`};
  o.onclick=async e=>{const k=e.target.closest('button')?.dataset.k;if(!k||k=='no')return;const[c,v]=k.split(':');
    if(c=='x'){o.remove();return done&&done()}
    if(c=='s')slot=v;else{if(c=='p')v?save.pick[slot]=v:delete save.pick[slot];
      else{const id=save.pick[slot],f=save.fit[id]||(save.fit[id]={r:0,f:0,x:0,y:0,z:0,k:1});if(v.length==1)f[v]=(f[v]+1)%4;else if(v[0]=='k')f.k*=v[1]=='+'?1.1:.9;else f[v[0]]+=v[1]=='+'?.008:-.008}
      store();apply();draw();await mount()}
    draw()};
  draw()}
apply();return{fit,open,gunShot,opShot}})();
