// Tactical Stim + shared viewmodel animation controller (easing, state machine, arm IK)
window.STIM=(()=>{
const DUR=2,HIT=.57,BOOST=4,HEAL=50,MAXHP=100;
let charges=2,hp=MAXHP,boost=0,item;
const css=document.createElement('style');css.textContent='#stimfx{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 62%,rgba(60,230,190,.32))}#stimhud{position:fixed;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(64px + env(safe-area-inset-bottom,0px));text-align:right;pointer-events:none;font:600 14px Saira,sans-serif;color:#fff;text-shadow:0 1px 3px #000}';
document.head.appendChild(css);
const fx=document.createElement('div'),ui=document.createElement('div');fx.id='stimfx';ui.id='stimhud';document.body.append(fx,ui);
const hud=()=>ui.textContent='TACTICAL · STIM ×'+charges+'  |  HP '+Math.round(hp);hud();
// ---- easing: every curve maps 0..1 to 0..1 and ends exactly on 1 ----
const clamp=u=>Math.max(0,Math.min(1,u));
const EASE={
  smooth:u=>u*u*(3-2*u),
  outQuint:u=>1-Math.pow(1-u,5),
  outExpo:u=>u>=1?1:1-Math.pow(2,-10*u),
  outBack:u=>1+2.70158*Math.pow(u-1,3)+1.70158*Math.pow(u-1,2),
  inBack:u=>2.70158*u*u*u-1.70158*u*u};
const span=(p,a,b,e)=>EASE[e||'smooth'](clamp((p-a)/(b-a)));
const wp=o=>o.getWorldPosition(new THREE.Vector3());
// ---- state machine: idle (p<0) or running (0..1). It always leaves at p>=1 ----
const Action=()=>({p:-1,
  get busy(){return this.p>=0},
  start(){this.p=0},
  stop(){this.p=-1},
  step(dt,duration,holdAt){ // returns [previous, current] progress
    const was=this.p;let p=was+Math.max(0,dt)/duration;
    if(holdAt!=null&&was<=holdAt)p=Math.min(p,holdAt);
    this.p=p>=1?-1:p;return[was,Math.min(1,p)]}});
const inGame=()=>!window.UI||UI.mode=='game';
// ---- keys: [progress, hand position (null = on the weapon), grip axis, finger opening, wrist [x,y,z] degrees, easing INTO this key] ----
function sample(keys,p,home){
  let i=1;while(i<keys.length-1&&p>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],e=span(p,a[0],b[0],b[5]),V=v=>new THREE.Vector3(...v),P=k=>k[1]?V(k[1]):home.clone(),A=a[1]?1:0,B=b[1]?1:0;
  return{pos:P(a).lerp(P(b),e),dir:V(a[2]).lerp(V(b[2]),e).normalize(),open:clamp(a[3]+(b[3]-a[3])*e),
    rot:a[4].map((v,n)=>(v+(b[4][n]-v)*e)*Math.PI/180),w:clamp(A+(B-A)*e)}}
// wider or narrower weapon FOV: keep the same place on screen
const fovScale=()=>{try{const k=v=>Math.tan(vfov(v)*Math.PI/360);return Math.max(.75,Math.min(1.4,k(WEAPONS.mp5.vmFov)/k(90)))}catch(_){return 1}};
// pose one arm at progress p. drop = how far the weapon rig was lowered, so the shoulder can be lifted back
function solve(scene,A,keys,p,drop){
  scene.updateMatrixWorld(true);const home=wp(A.tip),now=sample(keys,p,home);if(now.w<=0)return{undo:[]};
  const late=sample(keys,Math.max(0,p-.025),home),k=fovScale(),target=now.pos.clone();target.x*=1+(k-1)*now.w;target.y*=1+(k-1)*now.w;
  const lifted=[[A.up,A.up.position.clone(),A.up.quaternion.clone()]];
  if(drop){const s=wp(A.up);s.y+=drop*now.w;A.up.position.copy(A.up.parent.worldToLocal(s));scene.updateMatrixWorld(true)}
  const pole=new THREE.Vector3(.6*A.side,-1,.2),r=reach(scene,A,target,late.dir,now.w,pole,late.open,p<.04,EASE.smooth(clamp(now.w*3)));
  if(!r){A.up.position.copy(lifted[0][1]);return null}
  if(now.rot.some(v=>v)){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(...now.rot));turnBone(r.hand,q)}
  // restore order matters: the shoulder lift is undone last
  return{...r,undo:r.undo.concat(lifted),dir:now.dir}}
function turnBone(bone,q){const own=bone.getWorldQuaternion(new THREE.Quaternion()),par=bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert();bone.quaternion.copy(par.multiply(q).multiply(own));bone.updateMatrixWorld(true)}
// ---- Stim: left arm only, 2 s. The weapon stays on screen the whole time ----
const act=Action();let used=false;
const NEEDLE=1; // set to -1 if the injector appears upside down
const N=[.3,-.45,.84],UP=[.1,1,.1],Z=[0,0,0];
const KEYS=[
  [0,   null,            UP, 0,   Z],
  [.13, [-.34,-.36,-.25],UP, .7,  Z],                 // reach down the left side
  [.16, [-.35,-.34,-.26],UP, 0,   Z],                 // grab
  [.32, [-.23,-.15,-.32],UP, 0,   Z,'outQuint'],      // pull it out, upright
  [.46, [-.17,-.14,-.34],N,  0,   Z],                 // wrist turns the needle to you
  [.51, [-.18,-.13,-.37],N,  0,   Z],                 // tiny wind-up
  [.57, [-.11,-.20,-.19],N,  0,   Z,'outExpo'],       // stab
  [.72, [-.11,-.205,-.188],N,0,   Z],                 // wait
  [.78, [-.17,-.15,-.32],N,  0,   Z,'outQuint'],      // pull out
  [.86, [-.21,-.16,-.32],UP, 0,   Z],                 // wrist back to vertical
  [.93, [-.28,-.44,-.24],UP, .2,  Z],                 // down and away
  [1,   null,            UP, 0,   Z,'outQuint']];
function cancel(){if(act.busy&&!used){charges++;hud()}act.stop();if(item)item.visible=false}
function use(){if(act.busy||charges<=0||window.KNIFE&&KNIFE.busy||!inGame()||window.GUN&&GUN.reloading)return;charges--;used=false;act.start();hud()}
function tick(dt){
  if(boost>0)boost-=dt;fx.style.opacity=Math.max(0,Math.min(1,boost/.4));
  if(!act.busy)return;if(!inGame()||hp<=0)return cancel();
  const[was,p]=act.step(dt,DUR);
  for(const c of CUES)if(was<c[0]&&p>=c[0])cue(c);
  if(!used&&p>=HIT){used=true;hp=Math.min(MAXHP,hp+HEAL);boost=BOOST;window.refreshTac&&refreshTac();hud()}}
function reset(){act.stop();used=false;charges=2;hp=MAXHP;boost=0;fx.style.opacity=0;if(item)item.visible=false;hud()}
function make(scene){item=new THREE.Group();item.add(model);scene.add(item)}
let model,inside,delta,rest;
new THREE.GLTFLoader().load('js/stim.glb',g=>{const T=THREE,m=g.scene;m.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(m),mid=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),len=Math.max(size.x,size.y,size.z);
  const at=n=>new T.Box3().setFromObject(m.getObjectByName(n)).getCenter(new T.Vector3()),dir=at('Head').sub(at('Body')).normalize();
  inside=m.getObjectByName('inside');rest=inside.position.clone();delta=inside.parent.worldToLocal(mid.clone().addScaledVector(dir,len*.1)).sub(inside.parent.worldToLocal(mid.clone()));
  m.traverse(o=>{if(o.isMesh){o.material.envMapIntensity=.35;o.frustumCulled=false}});
  const shift=new T.Group(),turn=new T.Group();shift.position.copy(mid).negate();shift.add(m);turn.add(shift);turn.quaternion.setFromUnitVectors(dir,new T.Vector3(1,0,0));
  model=new T.Group();model.add(turn);model.scale.setScalar(.24/len)},undefined,e=>console.warn('stim model missing',e));
let ac;const CUES=[[.08,'bandpass',900,.14,.25],[.36,'highpass',3500,.03,.7],[.56,'lowpass',500,.09,1],[.58,'highpass',5000,.35,.35],[.85,'bandpass',600,.3,.18]];
function cue([,type,freq,dur,vol]){try{ac=ac||new AudioContext();ac.resume();const b=ac.createBuffer(1,ac.sampleRate*dur,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.min(1,i/200)*Math.pow(1-i/d.length,2);
  const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=b;f.type=type;f.frequency.value=freq;g.gain.value=vol*(window.SET?SET.C.vMaster*SET.C.vWeapon:.5);n.connect(f);f.connect(g);g.connect(ac.destination);n.start()}catch(_){}}
function grip(item,r,A,dir,out){const h=wp(r.hand),m=wp(r.mid),axis=wp(r.pky).sub(wp(r.idx)).normalize(),palm=axis.clone().cross(m.clone().sub(h)).normalize().multiplyScalar(-A.side);
  if(axis.dot(dir)<0)axis.negate();item.position.copy(h).lerp(m,.85).addScaledVector(palm,.022).addScaledVector(axis,out);item.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),axis);return axis}
function pose(scene,root,arms){
  const A=arms.find(a=>a.side<0),p=act.p;if(item)item.visible=false;if(p<0||!A||!model)return null;if(!item)make(scene);
  // weapon cant: +12 deg roll, -8 deg yaw, 5 cm right. part2 rebuilds root every frame, so this cannot accumulate
  const cant=span(p,0,.12,'outQuint')*(1-span(p,.86,1));
  root.rotation.z+=12*Math.PI/180*cant;root.rotation.y-=8*Math.PI/180*cant;root.position.x+=.05*cant;
  const r=solve(scene,A,KEYS,p,0);if(!r||!r.hand)return r&&r.undo;
  if(p>=.14&&p<.93){
    const flick=Math.sin(Math.PI*clamp((p-.36)/.06)),press=span(p,.57,.61,'outExpo')*(1-span(p,.72,.77));
    const knuckle=wp(r.pky).sub(wp(r.idx)).normalize();
    let thumb;r.hand.traverse(b=>{if(!thumb&&/^Thumb_/.test(b.name))thumb=b});
    if(thumb)turnBone(thumb,new THREE.Quaternion().setFromAxisAngle(knuckle,(.45*flick+.3*press)*A.side));
    item.visible=true;grip(item,r,A,r.dir.clone().multiplyScalar(NEEDLE),0);
    inside.position.copy(rest).addScaledVector(delta,span(p,.57,.61,'outExpo'))}
  return r.undo}
const bindCache=new Map();
function bindQuat(scene,b){if(bindCache.has(b))return bindCache.get(b);let q=null;scene.traverse(o=>{if(q||!o.isSkinnedMesh)return;const i=o.skeleton.bones.indexOf(b),p=o.skeleton.bones.indexOf(b.parent);
  if(i<0||p<0)return;const m=o.skeleton.boneInverses[p].clone().multiply(o.skeleton.boneInverses[i].clone().invert());q=new THREE.Quaternion();m.decompose(new THREE.Vector3(),q,new THREE.Vector3())});bindCache.set(b,q);return q}
// two-bone IK with a limited wrist, its twist shared with the forearm, and fingers that open gradually
function reach(scene,A,target,dir,w,pole,open,fresh,pw){const T=THREE,low=A.tip.parent,up=A.up,hand=A.tip;scene.updateMatrixWorld(true);
  const find=r=>{let f;hand.traverse(b=>{if(!f&&r.test(b.name))f=b});return f},mid=find(/^Middle_0/),idx=find(/^Index_0/),pky=find(/^Pinky_0/);if(!mid||!idx||!pky)return null;
  const fingers=[];hand.traverse(b=>{if(/^(Index|Middle|Ring|Pinky|Thumb|Knuckle)_/.test(b.name))fingers.push(b)});
  const undo=[up,low,hand,...fingers].map(b=>[b,b.position.clone(),b.quaternion.clone()]);
  const turn=(bone,q)=>{const own=bone.getWorldQuaternion(new T.Quaternion()),par=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();bone.quaternion.copy(par.multiply(q).multiply(own));bone.updateMatrixWorld(true)};
  const swing=(bone,from,to)=>turn(bone,new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()));
  const S=wp(up),E=wp(low),H=wp(hand),l1=S.distanceTo(E),l2=E.distanceTo(H),to=target.clone().sub(S),d=Math.max(Math.abs(l1-l2)+.001,Math.min(to.length(),(l1+l2)*.985));to.normalize();
  const x=(l1*l1-l2*l2+d*d)/(2*d);pole.addScaledVector(to,-pole.dot(to)).normalize();
  const E2=S.clone().addScaledVector(to,x).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-x*x))),T2=S.clone().addScaledVector(to,d),w0=Math.min(1,Math.max(0,w));
  swing(up,E.clone().sub(S),E.clone().sub(S).lerp(E2.clone().sub(S),pw));swing(low,wp(hand).sub(wp(low)),wp(hand).lerp(T2,pw).sub(wp(low)));
  const basis=(f,p)=>{const X=f.clone().normalize(),Y=p.clone().addScaledVector(X,-p.dot(X)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,X.clone().cross(Y)))};
  const axis=wp(hand).sub(wp(low)).normalize(),cur=basis(wp(mid).sub(wp(hand)),wp(pky).sub(wp(idx))),f=axis.clone().addScaledVector(dir,-axis.dot(dir));
  if(f.lengthSq()<.04)f.set(-.8*A.side,.3,-.5);
  const need=s=>{const q=basis(f,dir.clone().multiplyScalar(s)).multiply(cur.clone().invert());if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);return q};
  // the grip side is chosen once per animation, so the wrist never flips halfway
  if(fresh||!A.sgn)A.sgn=need(1).w>need(-1).w?1:-1;const q=need(A.sgn);
  const v=axis.clone().multiplyScalar(axis.dot(new T.Vector3(q.x,q.y,q.z))),twist=new T.Quaternion(v.x,v.y,v.z,q.w).normalize(),bend=q.clone().multiply(twist.clone().invert());
  const limit=(r,max)=>{if(r.w<0)r.set(-r.x,-r.y,-r.z,-r.w);const g=2*Math.acos(Math.min(1,r.w));return g>max?new T.Quaternion().slerp(r,max/g):r},tw=limit(twist,1.3),bd=limit(bend,.55);
  turn(low,new T.Quaternion().slerp(tw,.6*w0));turn(hand,new T.Quaternion().slerp(bd,w0).multiply(new T.Quaternion().slerp(tw,.4*w0)));
  fingers.forEach((b,i)=>{const bq=bindQuat(scene,b);if(bq)b.quaternion.slerp(bq,clamp(open*(1.15-.04*i)))});hand.updateMatrixWorld(true);
  return{undo,hand,mid,idx,pky}}
let firing=false;
addEventListener('mousedown',e=>{if(window.SET&&e.button==(SET.C.swapMouse?2:0))firing=true});addEventListener('mouseup',()=>firing=false);
addEventListener('pointerdown',e=>{if(e.target.id=='fire')firing=true});for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.target.id=='fire')firing=false});
addEventListener('blur',()=>firing=false);
addEventListener('keydown',e=>{if(!e.repeat&&window.SET&&SET.code(e)=='KeyQ')use()});
addEventListener('pointerdown',e=>{if(e.target.id=='stim')use()});
const card=()=>'<small>Tactical</small><button class="card sel">Stim ×2<i>✓ Equipped</i></button><small>Lethal</small><button class="card sel">Throwing Knife<i>✓ Equipped</i></button>';
return{card,use,tick,pose,reset,cancel,anim:{Action,EASE,span,clamp,wp,solve,grip,turnBone,inGame},
  get busy(){return act.busy},
  // a throw always blocks the gun; a stim lets you keep hip-firing
  get active(){return!!(window.KNIFE&&KNIFE.busy)||act.busy&&!firing},
  get speed(){return boost>0?1.2:1}}})();
