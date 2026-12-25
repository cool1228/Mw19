// Tactical Stim: state, HUD, and a left-arm IK animation on the existing viewmodel
window.STIM=(()=>{
const DUR=1.8,HIT=.52,BOOST=4,HEAL=50,MAXHP=100;
let t=-1,charges=2,hp=MAXHP,boost=0,item;
const css=document.createElement('style');css.textContent='#stimfx{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 62%,rgba(60,230,190,.32))}#stimhud{position:fixed;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(64px + env(safe-area-inset-bottom,0px));text-align:right;pointer-events:none;font:600 14px Saira,sans-serif;color:#fff;text-shadow:0 1px 3px #000}';
document.head.appendChild(css);
const fx=document.createElement('div'),ui=document.createElement('div');fx.id='stimfx';ui.id='stimhud';document.body.append(fx,ui);
const hud=()=>ui.textContent='TACTICAL · STIM ×'+charges+'  |  HP '+Math.round(hp);hud();
function use(){if(t>=0||charges<=0||window.KNIFE&&KNIFE.busy||window.UI&&UI.mode!='game'||window.GUN&&GUN.reloading)return;charges--;t=0;hud()}
function tick(dt){if(boost>0)boost-=dt;fx.style.opacity=Math.max(0,Math.min(1,boost/.4));
  if(t<0)return;const was=t;t+=dt;for(const c of CUES)if(was<c[0]&&t>=c[0])cue(c);if(was<HIT&&t>=HIT){hp=Math.min(MAXHP,hp+HEAL);boost=BOOST;window.refreshTac&&refreshTac();hud()}if(t>=DUR)t=-1}
function reset(){t=-1;charges=2;hp=MAXHP;boost=0;fx.style.opacity=0;hud()}
let model,inside,delta,rest;
new THREE.GLTFLoader().load('js/stim.glb',g=>{const T=THREE,m=g.scene;m.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(m),mid=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),len=Math.max(size.x,size.y,size.z);
  const at=n=>new T.Box3().setFromObject(m.getObjectByName(n)).getCenter(new T.Vector3()),dir=at('Head').sub(at('Body')).normalize();
  inside=m.getObjectByName('inside');rest=inside.position.clone();delta=inside.parent.worldToLocal(mid.clone().addScaledVector(dir,len*.1)).sub(inside.parent.worldToLocal(mid.clone()));
  m.traverse(o=>{if(o.isMesh){o.material.envMapIntensity=.35;o.frustumCulled=false}});
  const shift=new T.Group(),turn=new T.Group();shift.position.copy(mid).negate();shift.add(m);turn.add(shift);turn.quaternion.setFromUnitVectors(dir,new T.Vector3(1,0,0));
  model=new T.Group();model.add(turn);model.scale.setScalar(.24/len)},undefined,e=>console.warn('stim model missing',e));
function make(scene){item=new THREE.Group();item.add(model);scene.add(item)}
// synthesized cues: pouch, cap, jab, hiss, breath
let ac;const CUES=[[.12,'bandpass',900,.16,.25],[.32,'highpass',3500,.03,.7],[.48,'lowpass',500,.09,1],[.53,'highpass',5000,.3,.35],[.95,'bandpass',600,.38,.18]];
function cue([,type,freq,dur,vol]){try{ac=ac||new AudioContext();ac.resume();const b=ac.createBuffer(1,ac.sampleRate*dur,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.min(1,i/200)*Math.pow(1-i/d.length,2);
  const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=b;f.type=type;f.frequency.value=freq;g.gain.value=vol*(window.SET?SET.C.vMaster*SET.C.vWeapon:.5);n.connect(f);f.connect(g);g.connect(ac.destination);n.start()}catch(_){}}
// time, hand position in camera space (null = on the weapon), needle direction
// keys: [time, hand position (null = on the weapon), grip direction, finger opening]
const UP=[.1,1,.1],KEYS=[
// 0-6 release, 7-12 retrieval, 13-18 vertical reveal (with overshoot)
[0,null,UP,0],[.1,[-.19,-.29,-.33],UP,.8],[.135,[-.27,-.34,-.3],UP,0],[.2,[-.23,-.245,-.31],[.25,.95,.1],0],[.29,[-.148,-.132,-.32],[.02,1,.08],0],[.335,[-.151,-.146,-.32],UP,0],
// 19-24 wrist turn, 25-30 downward activation, 31-36 settle
[.4,[-.132,-.122,-.298],[.6,.72,.35],0],[.5,[-.15,-.172,-.254],[.82,.48,.3],0],[.55,[-.151,-.174,-.253],[.84,.45,.3],0],[.6,[-.149,-.163,-.257],[.82,.49,.3],0],
// 37-60 sustained pose with slight finger and wrist changes
[.7,[-.148,-.161,-.259],[.81,.5,.3],.025],[.83,[-.151,-.164,-.258],[.83,.47,.3],0],[1,[-.149,-.16,-.26],[.81,.5,.3],.02],
// 61-72 relax, 73-81 outward arc, 82-90 exit, 91-108 weapon recovery
[1.2,[-.172,-.152,-.286],[.3,.93,.15],.08],[1.34,[-.245,-.148,-.31],[-.25,.96,0],.04],[1.5,[-.31,-.37,-.3],[-.3,.95,0],0],[1.58,[-.22,-.27,-.34],UP,.8],[1.7,null,UP,.15],[DUR,null,UP,0]];
const smooth=u=>u*u*(3-2*u),clamp=u=>Math.max(0,Math.min(1,u)),ramp=(t,a,b)=>smooth(clamp((t-a)/(b-a))),wp=o=>o.getWorldPosition(new THREE.Vector3());
// spline through the keys, so the hand accelerates and settles instead of moving linearly
function sample(keys,time,home){const T=THREE,n=keys.length,x=Math.max(0,Math.min(keys[n-1][0],time));let i=1;while(i<n-1&&x>keys[i][0])i++;
  const P=j=>keys[j][1]?new T.Vector3(...keys[j][1]):home.clone(),a=keys[i-1],b=keys[i],h=b[0]-a[0],u=clamp((x-a[0])/h);
  const M=j=>j<=0||j>=n-1||!keys[j][1]?new T.Vector3():P(j+1).sub(P(j-1)).multiplyScalar(1/(keys[j+1][0]-keys[j-1][0])),u2=u*u,u3=u2*u;
  const pos=P(i-1).multiplyScalar(2*u3-3*u2+1).addScaledVector(M(i-1),(u3-2*u2+u)*h).addScaledVector(P(i),3*u2-2*u3).addScaledVector(M(i),(u3-u2)*h),e=smooth(u);
  return{pos,dir:new T.Vector3(...a[2]).lerp(new T.Vector3(...b[2]),e).normalize(),open:a[3]+(b[3]-a[3])*e,w:(a[1]?1:0)+((b[1]?1:0)-(a[1]?1:0))*e}}
// wider or narrower weapon FOV: keep the same place on screen
const fovScale=()=>{try{const k=v=>Math.tan(vfov(v)*Math.PI/360);return Math.max(.75,Math.min(1.4,k(WEAPONS.mp5.vmFov)/k(90)))}catch(_){return 1}};
// one arm for one moment: the elbow trails the hand and the wrist and fingers trail the elbow
function hand3(scene,A,keys,time,home,sway){const k=fovScale(),now=sample(keys,time,home),late=sample(keys,time-.035,home),drag=sample(keys,time-.07,home);
  const target=now.pos.clone();if(sway)target.add(sway);target.x*=1+(k-1)*now.w;target.y*=1+(k-1)*now.w;
  const pole=new THREE.Vector3(.6*A.side+(drag.pos.x-now.pos.x)*5,-1+(drag.pos.y-now.pos.y)*4,.2);
  return reach(scene,A,target,late.dir,late.w,pole,late.open,time<.05)}
// injector or knife locked to the knuckles
function grip(item,r,A,dir,out){const h=wp(r.hand),m=wp(r.mid),axis=wp(r.pky).sub(wp(r.idx)).normalize(),palm=axis.clone().cross(m.clone().sub(h)).normalize().multiplyScalar(-A.side);
  if(axis.dot(dir)<0)axis.negate();item.position.copy(h).lerp(m,.85).addScaledVector(palm,.022).addScaledVector(axis,out);item.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),axis);return axis}
function pose(scene,root,arms){const A=arms.find(a=>a.side<0);if(item)item.visible=false;if(t<0||!A||!model)return null;if(!item)make(scene);
  const down=ramp(t,0,.2)*(1-ramp(t,1.5,1.7)),x=t-.5,hit=x>0?Math.exp(-x*18)*Math.sin(x*42):0,y=t-1.7,land=y>0?Math.sin(Math.PI*y/(DUR-1.7)):0;
  root.position.x+=.05*down;root.position.y+=-.085*down+hit*.004-land*.005;root.position.z+=hit*.005;root.rotation.z-=.15*down;root.rotation.x+=hit*.012+land*.012;scene.updateMatrixWorld(true);
  root.position.x+=.035*down;root.position.y+=-.07*down+hit*.006;root.position.z+=hit*.008;root.rotation.z-=.13*down;root.rotation.x+=hit*.02;scene.updateMatrixWorld(true);
  const sway=new THREE.Vector3(Math.sin(t*13)*.0012,Math.sin(t*9)*.0016+hit*.008,-hit*.007).multiplyScalar(ramp(t,.55,.7)*(1-ramp(t,1,1.2)));
  const r=hand3(scene,A,KEYS,t,wp(A.tip),sway);if(!r)return null;
  if(t>.12&&t<1.5){item.visible=true;const axis=grip(item,r,A,new THREE.Vector3(.2,1,.1),0);
    // roll in on the reveal, then turn inward with the wrist and back out on withdrawal
    item.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,1.2*(1-ramp(t,.15,.3))+.8*ramp(t,.32,.45)*(1-ramp(t,1.18,1.36))));
    item.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis,1.8*(1-ramp(t,.27,.6))));
    inside.position.copy(rest).addScaledVector(delta,ramp(t,.46,.6))}
  return r.undo}
const bindCache=new Map();
function bindQuat(scene,b){if(bindCache.has(b))return bindCache.get(b);let q=null;scene.traverse(o=>{if(q||!o.isSkinnedMesh)return;const i=o.skeleton.bones.indexOf(b),p=o.skeleton.bones.indexOf(b.parent);
  if(i<0||p<0)return;const m=o.skeleton.boneInverses[p].clone().multiply(o.skeleton.boneInverses[i].clone().invert());q=new THREE.Quaternion();m.decompose(new THREE.Vector3(),q,new THREE.Vector3())});bindCache.set(b,q);return q}
// two-bone IK with a limited wrist, its twist shared with the forearm, and fingers that open gradually
function reach(scene,A,target,dir,w,pole,open,fresh){const T=THREE,low=A.tip.parent,up=A.up,hand=A.tip;scene.updateMatrixWorld(true);
  const find=r=>{let f;hand.traverse(b=>{if(!f&&r.test(b.name))f=b});return f},mid=find(/^Middle_0/),idx=find(/^Index_0/),pky=find(/^Pinky_0/);if(!mid||!idx||!pky)return null;
  const fingers=[];hand.traverse(b=>{if(/^(Index|Middle|Ring|Pinky|Thumb|Knuckle)_/.test(b.name))fingers.push(b)});
  const undo=[up,low,hand,...fingers].map(b=>[b,b.position.clone(),b.quaternion.clone()]);
  const turn=(bone,q)=>{const own=bone.getWorldQuaternion(new T.Quaternion()),par=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();bone.quaternion.copy(par.multiply(q).multiply(own));bone.updateMatrixWorld(true)};
  const swing=(bone,from,to)=>turn(bone,new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()));
  const S=wp(up),E=wp(low),H=wp(hand),l1=S.distanceTo(E),l2=E.distanceTo(H),to=target.clone().sub(S),d=Math.max(Math.abs(l1-l2)+.001,Math.min(to.length(),(l1+l2)*.985));to.normalize();
  const x=(l1*l1-l2*l2+d*d)/(2*d);pole.addScaledVector(to,-pole.dot(to)).normalize();
  const E2=S.clone().addScaledVector(to,x).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-x*x))),T2=S.clone().addScaledVector(to,d),w0=Math.min(1,w);
  swing(up,E.clone().sub(S),E.clone().sub(S).lerp(E2.clone().sub(S),w0));swing(low,wp(hand).sub(wp(low)),wp(hand).lerp(T2,w0).sub(wp(low)));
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
addEventListener('keydown',e=>{if(!e.repeat&&window.SET&&SET.code(e)=='KeyQ')use()});
addEventListener('pointerdown',e=>{if(e.target.id=='stim')use()});
const card=()=>'<small>Tactical</small><button class="card sel">Stim ×2<i>✓ Equipped</i></button><small>Lethal</small><button class="card sel">Throwing Knife<i>✓ Equipped</i></button>';
return{card,use,tick,pose,reset,anim:{ramp,wp,hand3,grip},get busy(){return t>=0},get active(){return(t>=0||!!(window.KNIFE&&KNIFE.busy))&&!firing},get speed(){return boost>0?1.2:1}}})();
