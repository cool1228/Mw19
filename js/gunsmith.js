// Gunsmith: attachments, stats, fit controls and real-model previews for the MP5
window.GS=(()=>{
const T=THREE,W=WEAPONS.mp5,base=JSON.parse(JSON.stringify({damage:W.damage,mag:W.mag,reload:W.reload,range:W.range,spread:W.spread,adsSpread:W.adsSpread,adsZoom:W.adsZoom,adsMove:W.adsMove,v:W.recoil.v,h:W.recoil.h,ads:.14}));
// slot: [position in gun space, length in metres]
const SLOT={optic:[[-.0034,1.675,.40],.09],muzzle:[[-.0034,1.625,.70],.13],barrel:[[-.0034,1.62,.56],.19],under:[[-.0034,1.56,.53],.1],laser:[[.03,1.625,.55],.08],mag:[[-.0034,1.50,.44],.17],stock:[[-.0034,1.61,.13],.22]};
// id, name, file, stat changes (multipliers; mag is rounds)
const A={
optic:[['rd222','RD222 Red Dot','rd222x1',{ads:1.03,adsZoom:.97}],['rd999','RD999 Red Dot','rd999x1',{ads:1.05,adsSpread:.9}],['rds','Red Dot Sight','red_dot_sightx1',{ads:1.04}],['s187','1P87 Sight','sight1p87_x1_5',{ads:1.08,adsZoom:.72}],['holo','Holographic 1.5x','modern_holographic',{ads:1.09,adsZoom:.72}]],
muzzle:[['sup0','MP5SD Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'MP5SD_0'],['sup1','Ti-RANT45 Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Ti-RANT45_1'],['sup2','Sec9mm Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Sec9mm_2'],['sup3','PBS5 Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'PBS5_3'],['sup4','Socom Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Socom_4'],['sup5','PBS01 Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'PBS01_5'],['sup6','Black45s Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Black45s_6'],['sup7','MG3 Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'MG3_7'],['sup8','INS9mm Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'INS9mm_8'],['sup9','Salvo Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Salvo_9'],['sup10','Cloth Wrapped Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Cloth Wrapped_10'],['comp','Compensator','compensator',{v:.82,ads:1.04}],['ak','7.62 Muzzle Brake','ak_7_62x39_muzzle_',{h:.75,v:.93,spread:1.06}],['heart','Flash Hider','heart_rifle_flash_',{h:.88}],['hux','HUXWRX Hider','huxwrx_flash_hider',{v:.9,range:1.04}]],
barrel:[['mlok','MLOK Handguard','ar15_stngr_mlok_ha',{spread:.93,ads:.97}],['timber','Timber Creek Handguard','timber_creek_style',{v:.93,ads:1.02}],['quad','10.5" Quad Rail','10_5_quad_rail_fde',{range:1.25,spread:.88,ads:1.1,adsMove:.93}]],
under:[['fore','Vertical Foregrip','foregrip',{v:.88,h:.92,ads:1.06}],['afg','AFG-2 Angled Grip','afg_2_angled_foreg',{ads:.9,h:.93}],['light','Light Grip','light_grip',{ads:.94,adsMove:1.08}],['mgrip','Magpul Grip','magpul_grip',{v:.86,ads:1.05}]],
laser:[['peq','PEQ-15','peq_15',{spread:.7,ads:.97}],['h3lg','H3L-G Laser','pistol_attachment_',{spread:.72}],['sbal','SBAL-PL Laser','laser_sight_sbal_p',{spread:.75}],['perst','PERST-4 Laser','zenitco_perst_4_la',{spread:.65,ads:.96,adsMove:.96}]],
mag:[['drum','X-FAL Drum (60)','308_x_fal_drum',{mag:60,reload:1.45,ads:1.15,adsMove:.85}],['pmag','PMAG 30','magpul_pmag_30',{reload:.85}],['stanag','STANAG 40','stanag_magazine',{mag:40,reload:1.1,ads:1.05,adsMove:.95}]],
stock:[['ubr','UBR Gen2 Stock','magpul_ubr_gen2_st',{v:.85,h:.9,ads:1.08}],['skel','Skeleton Stock','skeletonized_polym',{ads:.88,adsMove:1.1,v:1.08}]]};
const PRE={optic:'optic',muzzle:'muzzle',barrel:'barrel',under:'under',laser:'laser',mag:'mag',stock:'stock'};
let save={pick:{},fit:{}};try{Object.assign(save,JSON.parse(localStorage.getItem('gunsmith')))}catch(_){}
const store=()=>{try{localStorage.setItem('gunsmith',JSON.stringify(save))}catch(_){}};
const item=s=>A[s].find(a=>a[0]==save.pick[s]);
function stats(){const o={...base};for(const s in A){const a=item(s);if(a)for(const k in a[3])k=='mag'?o.mag=a[3][k]:o[k]*=a[3][k]}return o}
function apply(){const o=stats();for(const k of['damage','mag','reload','range','spread','adsSpread','adsZoom','adsMove'])W[k]=o[k];W.recoil.v=o.v;W.recoil.h=o.h;W.adsTime=o.ads}
const cache={};let targets=[],eye=null;
const load=(s,a)=>cache[a[0]]||(cache[a[0]]=new Promise((ok,no)=>new T.GLTFLoader().load(`models/${PRE[s]}_${a[2]}.glb`,g=>ok(g.scene),undefined,no)));
let parts=[],magG=null;
function hideParts(){for(const m of parts){const n=m.userData.slot||m.material.name,g=m.geometry;
  if(n=='mp5_mag')m.visible=!item('mag');if(n=='mp5_sur')m.visible=!item('barrel');
  if(n=='mp5_low'){if(!g.userData.full){const x=g.index?g.index.array:[...Array(g.attributes.position.count).keys()],P=g.attributes.position,keep=[],Z=m.userData.rest||P;
      for(let i=0;i<x.length;i+=3)if([x[i],x[i+1],x[i+2]].reduce((t,v)=>t+Z.getZ(v),0)/3>m.userData.cut)keep.push(x[i],x[i+1],x[i+2]);g.userData={full:Array.from(x),cut:keep}}
    g.setIndex(item('stock')?g.userData.cut:g.userData.full)}}}
// finds the see-through gap of an optic along the barrel; lenses are made transparent first
function calibrate(wrap){const solid=[];wrap.traverse(o=>{if(!o.isMesh)return;if(o.material.transparent||/lens|glass|reticle|window|dot/i.test(o.name+' '+o.material.name)){o.material=o.material.clone();Object.assign(o.material,{transparent:true,opacity:.08,depthWrite:false,map:null})}else{o.material.side=T.DoubleSide;solid.push(o)}});
  wrap.updateMatrixWorld(true);const b=new T.Box3().setFromObject(wrap),x=(b.min.x+b.max.x)/2,ray=new T.Raycaster(),N=60,h=(b.max.y-b.min.y)/N;let best=null,run=0,hit=false;
  for(let i=0;i<=N;i++){ray.set(new T.Vector3(x,b.min.y+i*h,b.min.z-1),new T.Vector3(0,0,1));
    if(ray.intersectObjects(solid).length){if(hit&&run>2&&(!best||run>best[1]))best=[b.min.y+(i-run/2)*h,run];run=0;hit=true}else run++}
  const tall=b.max.y-b.min.y,y=best?best[0]:b.min.y+tall*.7;
  if(!best){const r=tall*.19,v=new T.Vector3();for(const o of solid){const G=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(),P=G.attributes.position,keep=[];
    for(let i=0;i<P.count;i+=3){let mx=0,my=0;for(let k=0;k<3;k++){v.fromBufferAttribute(P,i+k).applyMatrix4(o.matrixWorld);mx+=v.x/3;my+=v.y/3}if(Math.hypot(mx-x,my-y)>r)keep.push(i,i+1,i+2)}
    G.setIndex(keep);o.geometry=G}}const dot=new T.Mesh(new T.SphereGeometry(.0009,8,8),new T.MeshBasicMaterial({color:0xff2a1a}));dot.position.set(x,y,(b.min.z+b.max.z)/2);dot.renderOrder=9;
  return{y,dot,open:true,bored:!best}}
let gen=0;async function mount(){const my=++gen,jobs={};for(const s in A){const a=item(s);if(onSten()&&NO.includes(s))continue;if(a)try{jobs[s]=[a,await load(s,a)]}catch(e){console.warn('[gunsmith]',a[2],e)}}
  if(my!=gen)return;hideParts();if(onSten())for(const m of parts)m.visible=false;else for(const m of parts)if(m.userData.slot!='mp5_mag'&&m.userData.slot!='mp5_sur')m.visible=true;let sight=null;for(const t of targets){for(const g of[t.g,t.mag])if(g)for(const c of g.children.slice())g.remove(c);
    for(const s in jobs){const[a,src]=jobs[s],f=save.fit[a[0]]||{r:0,f:0,x:0,y:0,z:0,k:1};
      let m=(a[4]&&src.getObjectByName(findName(src,a[4])))||src;
      m.updateMatrixWorld(true);const c=m.clone(true);m.matrixWorld.decompose(c.position,c.quaternion,c.scale);
      const spin=new T.Group();spin.add(c);let b=new T.Box3().setFromObject(spin),d=b.getSize(new T.Vector3());
      // longest axis along the barrel (mags and grips stand upright)
      const up=s=='mag'||(s=='under'&&d.y>=d.x&&d.y>=d.z);
      if(!up){if(d.y>d.x&&d.y>d.z)spin.rotation.x=Math.PI/2;else if(d.x>d.z)spin.rotation.y=Math.PI/2}
      const turn=new T.Group();turn.add(spin);turn.rotation.set(f.r*Math.PI/2,f.f*Math.PI/2,0);b=new T.Box3().setFromObject(turn);d=b.getSize(new T.Vector3());
      turn.position.copy(b.getCenter(new T.Vector3())).negate();const wrap=new T.Group();wrap.add(turn);
      wrap.scale.setScalar(SLOT[s][1]*f.k/Math.max(d.x,d.y,d.z));const p=SLOT[s][0].slice(),k=wrap.scale.x,hy=d.y*k/2,hz=d.z*k/2;
      // anchor by the mounting face so parts touch the gun
      if(s=='optic')p[1]=1.65+hy;if(s=='mag')p[1]=1.59-hy;if(s=='under')p[1]=1.585-hy;if(s=='muzzle')p[2]=.636+hz;if(s=='stock')p[2]=.255-hz;
      if(onSten()){if(s=='muzzle')p[2]+=.06;if(s=='under')p[1]=1.606-hy}wrap.position.set(p[0]+f.x,p[1]+f.y,p[2]+f.z);
      wrap.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.material.envMapIntensity=.3}});if(s=='optic'){const c=calibrate(wrap);sight=c;t.g.add(c.dot)}if(!(s=='stock'&&t.mag))(s=='mag'&&t.mag?t.mag:t.g).add(wrap)}if(t.mag)for(const c of t.mag.children.slice())if(!jobs.mag)t.mag.remove(c)}
  if(onSten())for(const t of targets)await sten(t);last=sight;eye&&eye(sight?sight.y-1.6534:onSten()?.007:0)}
let last=null;
const findName=(src,n)=>{let r;src.traverse(o=>{if(!r&&o.name.startsWith(n))r=o.name});return r};
// called once from the weapon loader
function fit(still,bone,inv,bind,M,origin,setEye,meshes,mbone,minv,magFix){eye=setEye;parts=[...meshes,...still.children];
  for(const m of parts)m.userData.cut=.262;for(const m of still.children)m.userData.rest=meshes.find(o=>o.material.name==m.userData.slot)?.geometry.attributes.position;
  magG=new T.Group();magG.matrixAutoUpdate=false;magG.matrix.multiplyMatrices(minv,bind).multiply(magFix);mbone.add(magG);
  const live=new T.Group();live.matrixAutoUpdate=false;live.matrix.multiplyMatrices(inv,bind);bone.add(live);
  const st=new T.Group();st.matrixAutoUpdate=false;st.matrix.makeTranslation(-origin.x,-origin.y,-origin.z).multiply(M).multiply(bind);still.add(st);
  targets=[{g:live,mag:magG},{g:st}];mount()}
let shot;
function snap(obj,side){shot=shot||new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});shot.setSize(480,side?220:480);shot.outputEncoding=T.sRGBEncoding;
  const sc=new T.Scene(),d=new T.DirectionalLight(0xffffff,1.1);d.position.set(2,3,2);sc.add(new T.HemisphereLight(0xffffff,0x333333,1),d,obj);obj.updateMatrixWorld(true);
  const b=new T.Box3().setFromObject(obj),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()),asp=side?480/220:1;
  const h=Math.max(s.y,(side?Math.max(s.x,s.z):s.x)/asp)*.56,cam=new T.OrthographicCamera(-h*asp,h*asp,h,-h,.01,50);
  cam.position.copy(c);side&&s.z>s.x?cam.position.x+=5:cam.position.z+=5;cam.lookAt(c);shot.render(sc,cam);return shot.domElement.toDataURL()}
const gunShot=()=>{try{const w=GUN.vm.world.children[0].clone();w.position.set(0,0,0);w.rotation.set(0,0,0);return snap(w,true)}catch(_){return''}};
const opShot=()=>{try{const m=T.SkeletonUtils.clone(model);m.position.set(0,0,0);m.rotation.set(0,Math.PI,0);return snap(m,false)}catch(_){return''}};
const thumbs={},LOW=['reload','ads','v','h','spread','adsSpread','adsZoom'];
const NAME={optic:'Optic',muzzle:'Muzzle',barrel:'Barrel',under:'Underbarrel',laser:'Laser',mag:'Magazine',stock:'Stock'};
const STAT={damage:'Damage',range:'Range',mag:'Capacity',reload:'Reload time',ads:'ADS time',v:'Vertical recoil',h:'Side recoil',spread:'Hip spread',adsSpread:'ADS spread',adsMove:'ADS movement',adsZoom:'Magnification'};
const effects=a=>Object.entries(a[3]).map(([k,v])=>{const p=k=='mag'?v-base.mag:Math.round((k=='adsZoom'?1/v-1:v-1)*100),good=k=='adsZoom'?v<1:LOW.includes(k)?v<1:k=='mag'?p>0:v>1;
  return`<i class="${good?'up':'dn'}">${p>0?'+':''}${p}${k=='mag'?'':'%'} ${STAT[k]}</i>`}).join('');
const CSS=`#gsm{position:fixed;inset:0;z-index:10000;background:radial-gradient(ellipse at 45% 45%,#252b31,#0a0c0f 75%);color:#e8eaec;font:12px Saira,system-ui,sans-serif;display:grid;grid-template:36px 1fr auto/120px 1fr minmax(180px,30%);gap:6px;padding:6px max(10px,env(safe-area-inset-right)) 6px max(10px,env(safe-area-inset-left));animation:gsin .18s ease-out}
@keyframes gsin{from{opacity:0}}#gsm button{font:inherit;color:inherit;background:none;border:0;text-align:left;text-transform:uppercase;letter-spacing:1px}
#gsm>header,#gsm>nav,#gsm>main,#gsm>aside,#gsm>footer{position:static;inset:auto;transform:none;width:auto;height:auto;margin:0;padding:0;background:none;min-width:0}#gsm>main{position:relative}
#gsm>header{grid-column:1/4;display:flex;gap:14px;align-items:center;border-bottom:1px solid #ffffff1c}#gsm>header b{letter-spacing:4px;font-size:15px}
#gsm>nav,#gsm>aside{flex-direction:column;display:block;overflow:auto;touch-action:pan-y;min-height:0}#gsm nav button{display:block;width:100%;padding:8px;border-left:2px solid transparent;color:#9aa1a8}
#gsm nav .on{color:#fff;border-color:#e0a83a;background:#ffffff0d}#gsm nav small{display:block;color:#e0a83a;font-size:9px}
#gsm main{position:relative;min-height:0}#gsm canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;touch-action:none}
#gsm aside button{display:grid;grid-template-columns:54px 1fr;gap:8px;width:100%;padding:6px;border-bottom:1px solid #ffffff14;align-items:center}
#gsm aside .on{background:#e0a83a1f;box-shadow:inset 2px 0 #e0a83a}#gsm aside img{width:54px;height:34px;object-fit:contain}#gsm i{display:inline-block;border:0;padding:0;box-shadow:none;font-style:normal;font-size:10px;margin-right:7px;text-transform:none;letter-spacing:0}
.up{color:#8fca8a}.dn{color:#d9776b}#gsm>footer{grid-column:1/4;display:grid;grid-template-columns:repeat(5,1fr);gap:2px 14px;font-size:10px;text-transform:uppercase}
#gsm footer u{display:block;height:2px;background:#ffffff1f}#gsm footer u i{display:block;height:2px;background:#d5d8db;margin:0}#gsm .fit{position:absolute;bottom:0;left:0}#gsm .fit button{padding:6px 8px;background:#0009}`;
function open(d,done,at){d.getElementById('gsm')?.remove();const o=d.createElement('div');o.id='gsm';let slot=at&&!(onSten()&&NO.includes(at))?at:'optic',yaw=Math.PI/2,pitch=0,drag=null,fitting=false,model3=null;
  o.innerHTML=`<style>${CSS}</style><header><button data-k="x">‹ Back</button><b>${W.name}</b><span>Gunsmith</span><button data-k="w">⇄ Switch weapon</button></header><nav></nav><main><canvas></canvas><div class="fit"></div></main><aside></aside><footer></footer>`;d.body.appendChild(o);
  const q=x=>o.querySelector(x),cv=q('canvas'),R3=new T.WebGLRenderer({alpha:true,antialias:true}),sc=new T.Scene(),cam=new T.PerspectiveCamera(24,2,.01,20),l=new T.DirectionalLight(0xffffff,1.2);
  l.position.set(2,3,2);sc.add(new T.HemisphereLight(0xdfe6ee,0x22252a,1),l);R3.outputEncoding=T.sRGBEncoding;
  const g2=cv.getContext('2d');
  const paint=()=>{const w=cv.clientWidth*2,h=cv.clientHeight*2;if(!w||!model3)return;cv.width=w;cv.height=h;R3.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();cam.position.set(0,0,Math.max(.55,.95/cam.aspect)*2.6);model3.rotation.set(pitch,yaw,0);R3.render(sc,cam);g2.drawImage(R3.domElement,0,0)};
  const load3=()=>{try{const w=GUN.vm.world.children[0].clone();w.position.set(0,0,0);w.rotation.set(0,0,0);w.position.sub(new T.Box3().setFromObject(w).getCenter(new T.Vector3()));model3&&sc.remove(model3);model3=new T.Group();model3.add(w);sc.add(model3);paint()}catch(e){console.warn(e)}};
  cv.onpointerdown=e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.012;pitch=Math.max(-.6,Math.min(.6,pitch+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY];paint()};cv.onpointerup=cv.onpointercancel=()=>drag=null;
  async function thumb(s,a){if(thumbs[a[0]])return thumbs[a[0]];try{const src=await load(s,a);let m=a[4]&&src.getObjectByName(findName(src,a[4]))||src;m.updateMatrixWorld(true);const c=m.clone(true);m.matrixWorld.decompose(c.position,c.quaternion,c.scale);return thumbs[a[0]]=snap(c,true)}catch(e){return''}}
  const draw=()=>{const s=stats(),a=item(slot);
    q('nav').innerHTML=Object.keys(A).filter(k=>!(onSten()&&NO.includes(k))).map(k=>`<button data-k="s:${k}" class="${k==slot?'on':''}">${NAME[k]}<small>${item(k)?item(k)[1]:''}</small></button>`).join('');
    q('aside').innerHTML=`<button data-k="p:" class="${a?'':'on'}"><span></span><span>Stock part</span></button>`+A[slot].map(x=>`<button data-k="p:${x[0]}" class="${a==x?'on':''}"><img data-t="${x[0]}" src="${thumbs[x[0]]||''}"><span>${x[1]}${a==x?' ✓':''}<br>${effects(x)}</span></button>`).join('')+(slot=='optic'?'<p>Sniper scopes need a sniper rifle.</p>':'');
    q('.fit').innerHTML=a?[['t','Adjust fit'],...(fitting?[['r','Tilt'],['f','Turn'],['x-','◀'],['x+','▶'],['y+','Up'],['y-','Down'],['z-','Back'],['z+','Fwd'],['k+','+'],['k-','−']]:[])].map(b=>`<button data-k="f:${b[0]}">${b[1]}</button>`).join(''):'';
    q('footer').innerHTML=Object.keys(STAT).slice(0,10).map(k=>{const m=k=='ads'||k=='v'||k=='h'||k=='spread'||k=='adsSpread'?1000:k=='adsMove'?100:1,v=s[k]*m,dv=v-base[k]*m;return`<div>${STAT[k]} <b>${+v.toFixed(1)}</b> <i class="${(dv<0)==LOW.includes(k)?'up':'dn'}">${Math.abs(dv)<.05?'':(dv>0?'+':'')+dv.toFixed(1)}</i><u><i style="width:${Math.min(100,v/(base[k]*m*2)*100)}%"></i></u></div>`}).join('')};
  const fill=async()=>{const s=slot;for(const x of A[s]){const u=await thumb(s,x);if(slot!=s||!o.isConnected)return;const im=q(`img[data-t="${x[0]}"]`);im&&(im.src=u)}};
  o.onclick=async e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;const[c,v]=k.split(':');
    if(c=='x'){o.remove();R3.dispose();return done&&done()}
    if(c=='w'){await swap();o.remove();R3.dispose();return open(d,done)}
    if(c=='s'){slot=v;fitting=false;draw();return fill()}
    if(c=='p')v?save.pick[slot]=v:delete save.pick[slot];
    else if(v=='t')fitting=!fitting;else{const id=save.pick[slot],f=save.fit[id]||(save.fit[id]={r:0,f:0,x:0,y:0,z:0,k:1});if(v.length==1)f[v]=(f[v]+1)%4;else if(v[0]=='k')f.k*=v[1]=='+'?1.1:.9;else f[v[0]]+=v[1]=='+'?.008:-.008}
    store();apply();draw();fill();await mount();load3()};
  draw();fill();mount().then(load3)}
const MP5={...base,rpm:800},STEN={...base,damage:32,rpm:550,mag:32,reload:2.7,range:80,spread:.028,v:.0095,h:.0065,adsMove:.72,ads:.15};
const onSten=()=>save.gun=='sten',NO=['mag','barrel','stock'];let stenSrc;
function use(){Object.assign(base,onSten()?STEN:MP5);W.name=onSten()?'Sten Mk II':'MP5';W.rpm=base.rpm;apply()}
const ammo={};
async function swap(){const from=onSten()?'sten':'mp5',to=onSten()?'mp5':'sten';save.guns=save.guns||{};save.guns[from]=save.pick;save.pick=save.guns[to]||{};save.gun=to;store();use();
  if(window.GSAMMO)ammo[from]=GSAMMO(ammo[to]);await mount()}
async function sten(t){stenSrc=stenSrc||new Promise((ok,no)=>new T.GLTFLoader().load('models/sten.glb',x=>ok(x.scene),undefined,no));const src=(await stenSrc).clone(true);
  const mags=[];src.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;if(/_1[56]$/.test(o.name))mags.push(o);o.material=o.material.clone();
    if(SET.C.skin==5&&o.material.map){o.material.map=diamond();o.material.metalness=.75;o.material.roughness=.22}});
  const place=()=>{const w=new T.Group();w.rotation.y=Math.PI;w.scale.setScalar(.159);w.position.set(-.0034,1.625-.48*.159,.31);return w};
  const body=place(),mag=place();body.add(src);src.updateMatrixWorld(true);body.updateMatrixWorld(true);
  if(t.mag){for(const m of mags)mag.attach(m);t.mag.add(mag)}t.g.add(body)}
let dia;const diamond=()=>{if(!dia){dia=new T.TextureLoader().load('models/diamond.png');dia.wrapS=dia.wrapT=T.RepeatWrapping;dia.repeat.set(3,3);dia.flipY=false;dia.encoding=T.sRGBEncoding}return dia};
use();return{swap,diamond,refresh:()=>targets.length&&mount(),fit,open,items:()=>A,equip:async(s,i)=>{i?save.pick[s]=i:delete save.pick[s];apply();await mount();return{sight:last&&[+last.y.toFixed(3),last.open],mag:W.mag,hidden:parts.filter(m=>!m.visible).length}},gunShot,opShot}})();
