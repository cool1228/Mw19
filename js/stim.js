// Tactical Stim: state, HUD, and a left-arm IK animation on the existing viewmodel
window.STIM=(()=>{
const DUR=1.8,HIT=.95,BOOST=4,HEAL=50,MAXHP=100;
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
let ac;const CUES=[[.28,'bandpass',900,.16,.25],[.66,'highpass',3500,.03,.7],[HIT,'lowpass',500,.09,1],[HIT+.04,'highpass',5000,.42,.35],[1.45,'bandpass',600,.38,.18]];
function cue([,type,freq,dur,vol]){try{ac=ac||new AudioContext();ac.resume();const b=ac.createBuffer(1,ac.sampleRate*dur,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.min(1,i/200)*Math.pow(1-i/d.length,2);
  const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=b;f.type=type;f.frequency.value=freq;g.gain.value=vol*(window.SET?SET.C.vMaster*SET.C.vWeapon:.5);n.connect(f);f.connect(g);g.connect(ac.destination);n.start()}catch(_){}}
// time, hand position in camera space (null = on the weapon), needle direction
const UP=[.1,1,.1],KEYS=[[0,null,UP],[.22,[-.2,-.3,-.32],UP],[.45,[-.1,-.08,-.3],UP],[.66,[-.07,-.09,-.3],[.45,.9,0]],[.9,[-.09,-.14,-.27],[.2,1,.15]],[1.35,[-.09,-.152,-.268],[.2,1,.15]],[1.55,[-.21,-.34,-.3],UP],[DUR,null,UP]];
const smooth=u=>u*u*(3-2*u),clamp=u=>Math.max(0,Math.min(1,u));
const wp=o=>o.getWorldPosition(new THREE.Vector3());
// left arm IK with a natural wrist: the twist is shared with the forearm and limited
function reach(scene,A,target,dir,w){const T=THREE,low=A.tip.parent,up=A.up,hand=A.tip;scene.updateMatrixWorld(true);
  const find=r=>{let f;hand.traverse(b=>{if(!f&&r.test(b.name))f=b});return f},mid=find(/^Middle_0/),idx=find(/^Index_0/),pky=find(/^Pinky_0/);if(!mid||!idx||!pky)return null;
  const undo=[up,low,hand].map(b=>[b,b.position.clone(),b.quaternion.clone()]);
  const turn=(bone,q)=>{const own=bone.getWorldQuaternion(new T.Quaternion()),par=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();bone.quaternion.copy(par.multiply(q).multiply(own));bone.updateMatrixWorld(true)};
  const swing=(bone,from,to)=>turn(bone,new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()));
  const S=wp(up),E=wp(low),H=wp(hand),l1=S.distanceTo(E),l2=E.distanceTo(H),to=target.clone().sub(S),d=Math.max(Math.abs(l1-l2)+.001,Math.min(to.length(),(l1+l2)*.995));to.normalize();
  const x=(l1*l1-l2*l2+d*d)/(2*d),pole=new T.Vector3(.6*A.side,-1,.2);pole.addScaledVector(to,-pole.dot(to)).normalize();
  const E2=S.clone().addScaledVector(to,x).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-x*x))),T2=S.clone().addScaledVector(to,d);
  swing(up,E.clone().sub(S),E2.clone().sub(S));swing(low,wp(hand).sub(wp(low)),T2.sub(wp(low)));
  const basis=(f,p)=>{const X=f.clone().normalize(),Y=p.clone().addScaledVector(X,-p.dot(X)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,X.clone().cross(Y)))};
  const axis=wp(hand).sub(wp(low)).normalize(),cur=basis(wp(mid).sub(wp(hand)),wp(pky).sub(wp(idx))),f=axis.clone().addScaledVector(dir,-axis.dot(dir));
  if(f.lengthSq()<.04)f.set(.8,.3,-.5);
  const need=s=>{const q=basis(f,dir.clone().multiplyScalar(s)).multiply(cur.clone().invert());if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);return q},a=need(1),b=need(-1),q=a.w>b.w?a:b;
  const v=axis.clone().multiplyScalar(axis.dot(new T.Vector3(q.x,q.y,q.z))),twist=new T.Quaternion(v.x,v.y,v.z,q.w).normalize(),bend=q.clone().multiply(twist.clone().invert());
  const limit=(r,max)=>{if(r.w<0)r.set(-r.x,-r.y,-r.z,-r.w);const g=2*Math.acos(Math.min(1,r.w));return g>max?new T.Quaternion().slerp(r,max/g):r},tw=limit(twist,1.4),bd=limit(bend,.5);
  turn(low,new T.Quaternion().slerp(tw,.6*w));turn(hand,new T.Quaternion().slerp(bd,w).multiply(new T.Quaternion().slerp(tw,.4*w)));
  return{undo,hand,mid,idx,pky}}
function pose(scene,root,arms){const T=THREE,A=arms.find(a=>a.side<0);if(item)item.visible=false;if(t<0||!A||!model)return null;if(!item)make(scene);
  const down=smooth(clamp(t/.28))*smooth(clamp((DUR-t)/.35));root.position.y-=.12*down;root.position.x+=.04*down;root.rotation.z-=.1*down;scene.updateMatrixWorld(true);
  const V3=a=>new T.Vector3(...a);
  let i=1;while(i<KEYS.length-1&&t>KEYS[i][0])i++;const a=KEYS[i-1],b=KEYS[i],v=clamp((t-a[0])/(b[0]-a[0])),u=b[0]==HIT?v*v:smooth(v);
  const H=wp(A.tip),target=(a[1]?V3(a[1]):H.clone()).lerp(b[1]?V3(b[1]):H.clone(),u),w=a[1]&&b[1]?1:a[1]?1-u:u;
  const dir=V3(a[2]).lerp(V3(b[2]),u).normalize();
  const r=reach(scene,A,target,dir,w);if(!r)return null;const{undo,hand,mid,idx,pky}=r;
  if(t>.28&&t<1.66){const hp0=wp(hand),m=wp(mid),palm=wp(pky).sub(wp(idx)).cross(m.clone().sub(hp0)).normalize();
    item.visible=true;item.position.copy(hp0).lerp(m,.85).addScaledVector(palm,.022);
    item.quaternion.setFromAxisAngle(dir,1.8*(1-smooth(clamp((t-.25)/.35)))).multiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),dir));
    inside.position.copy(rest).addScaledVector(delta,smooth(clamp((t-HIT)/.2)))}
  return undo}
let firing=false;
addEventListener('mousedown',e=>{if(window.SET&&e.button==(SET.C.swapMouse?2:0))firing=true});addEventListener('mouseup',()=>firing=false);
addEventListener('pointerdown',e=>{if(e.target.id=='fire')firing=true});for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.target.id=='fire')firing=false});
addEventListener('keydown',e=>{if(!e.repeat&&window.SET&&SET.code(e)=='KeyQ')use()});
addEventListener('pointerdown',e=>{if(e.target.id=='stim')use()});
const card=()=>'<small>Tactical</small><button class="card sel">Stim ×2<i>✓ Equipped</i></button><small>Lethal</small><button class="card sel">Throwing Knife<i>✓ Equipped</i></button>';
return{card,use,tick,pose,reset,reach,get busy(){return t>=0},get active(){return(t>=0||!!(window.KNIFE&&KNIFE.busy))&&!firing},get speed(){return boost>0?1.2:1}}})();
