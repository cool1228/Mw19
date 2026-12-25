// Tactical Stim + shared viewmodel arm posing
window.STIM=(()=>{
const DUR=2.15,HIT=.86,BOOST=4,HEAL=50,MAXHP=100;
let charges=2,hp=MAXHP,boost=0,item;
const css=document.createElement('style');css.textContent='#stimfx{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 62%,rgba(60,230,190,.32))}#stimhud{position:fixed;right:calc(14px + env(safe-area-inset-right,0px));bottom:calc(64px + env(safe-area-inset-bottom,0px));text-align:right;pointer-events:none;font:600 14px Saira,sans-serif;color:#fff;text-shadow:0 1px 3px #000}';
document.head.appendChild(css);
const fx=document.createElement('div'),ui=document.createElement('div');fx.id='stimfx';ui.id='stimhud';document.body.append(fx,ui);
const hud=()=>ui.textContent='TACTICAL · STIM ×'+charges+'  |  HP '+Math.round(hp);hud();
// ---- state machine: idle (t<0) or running. It always leaves when t passes the duration ----
const Action=()=>({t:-1,get busy(){return this.t>=0},start(){this.t=0},stop(){this.t=-1},
  step(dt,duration,holdAt){const was=this.t;let t=was+Math.max(0,dt);if(holdAt!=null&&was<=holdAt)t=Math.min(t,holdAt);
    this.t=t>=duration?-1:t;return[was,t]}});
const inGame=()=>!window.UI||UI.mode=='game';
const clamp=u=>Math.max(0,Math.min(1,u)),ramp=(t,a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const wp=o=>o.getWorldPosition(new THREE.Vector3());
// spline through [time, values, stop]: motion carries through each key; "stop" keys ease to rest
function spline(keys,t){const n=keys.length;let i=1;while(i<n-1&&t>keys[i][0])i++;
  const a=keys[i-1],b=keys[i],h=b[0]-a[0],u=clamp((t-a[0])/h),u2=u*u,u3=u2*u;
  const tan=(j,c)=>j<=0||j>=n-1||keys[j][2]?0:(keys[j+1][1][c]-keys[j-1][1][c])/(keys[j+1][0]-keys[j-1][0]);
  return a[1].map((v,c)=>v*(2*u3-3*u2+1)+tan(i-1,c)*h*(u3-2*u2+u)+b[1][c]*(3*u2-2*u3)+tan(i,c)*h*(u3-u2))}
const basis=(f,u)=>{const T=THREE,X=f.clone().normalize(),Y=u.clone().addScaledVector(X,-u.dot(X)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,X.clone().cross(Y)))};
function turnBone(b,q){const T=THREE,own=b.getWorldQuaternion(new T.Quaternion()),par=b.parent.getWorldQuaternion(new T.Quaternion()).invert();b.quaternion.copy(par.multiply(q).multiply(own));b.updateMatrixWorld(true)}
// Pose one arm in camera space. Key: [time, wrist, wrist->elbow, wrist->knuckles, pinky->index, finger curl, thumb curl, stop]
// wrist null = the hand's place on the weapon. curl: 0 = flat hand, 1 = grip pose, 1.5 = tight fist
function armPose(scene,A,keys,t){
  const T=THREE,hand=A.tip,low=hand.parent,up=A.up;scene.updateMatrixWorld(true);
  let mid,idx,pky;const fingers=[];hand.traverse(b=>{if(!mid&&/^Middle_0/.test(b.name))mid=b;if(!idx&&/^Index_0/.test(b.name))idx=b;if(!pky&&/^Pinky_0/.test(b.name))pky=b;
    if(/^(Index|Middle|Ring|Pinky|Thumb|Knuckle)_/.test(b.name))fingers.push(b)});
  if(!mid||!idx||!pky)return null;
  const W0=wp(hand),E0=wp(low),len=W0.distanceTo(E0),n=v=>v.normalize().toArray();
  const home=[...W0.toArray(),...n(E0.clone().sub(W0)),...n(wp(mid).sub(W0)),...n(wp(idx).sub(wp(pky))),1,1];
  const v=spline(keys.map(k=>[k[0],k[1]?[...k[1],...k[2],...k[3],...k[4],k[5],k[6]]:home,!k[1]||k[7]]),t),V=i=>new T.Vector3(v[i],v[i+1],v[i+2]);
  const W=V(0),E=W.clone().addScaledVector(V(3).normalize(),len);
  const undo=[up,low,hand,...fingers].map(b=>[b,b.position.clone(),b.quaternion.clone()]);
  // carry the whole arm so the elbow lands on target (the game re-hangs the shoulder off screen afterwards)
  up.position.copy(up.parent.worldToLocal(wp(up).add(E.clone().sub(E0))));up.updateMatrixWorld(true);
  turnBone(low,new T.Quaternion().setFromUnitVectors(wp(hand).sub(wp(low)).normalize(),W.clone().sub(E).normalize()));
  const need=basis(V(6),V(9)).multiply(basis(wp(mid).sub(wp(hand)),wp(idx).sub(wp(pky))).invert());
  // the forearm takes most of the roll so the wrist skin does not pinch
  const ax=W.clone().sub(E).normalize(),d=ax.dot(new T.Vector3(need.x,need.y,need.z)),tw=new T.Quaternion(ax.x*d,ax.y*d,ax.z*d,need.w).normalize();
  if(tw.w<0)tw.set(-tw.x,-tw.y,-tw.z,-tw.w);
  turnBone(low,new T.Quaternion().slerp(tw,.7));
  turnBone(hand,basis(V(6),V(9)).multiply(basis(wp(mid).sub(wp(hand)),wp(idx).sub(wp(pky))).invert()));
  // fingers: start flat (bind pose), then roll every joint toward the palm by curl * angle
  const palm=V(9).cross(V(6)).multiplyScalar(A.side).normalize(),hinge=V(6).cross(palm).normalize();
  for(const b of fingers){const bq=bindQuat(scene,b);if(!bq)continue;b.quaternion.copy(bq);b.updateMatrixWorld(true);
    const thumb=/^Thumb/.test(b.name),num=+(b.name.match(/_0?(\d)/)||[0,1])[1];
    if(/^Knuckle/.test(b.name))continue;
    // thumb: aim its base instead. 0 = points up along the injector, 1 = wrapped over it
    if(thumb){if(num==0){const tip=b.children[0].children[0],c=v[13],want=V(9).normalize().multiplyScalar(1-.6*c).addScaledVector(V(6).normalize(),.4).addScaledVector(palm,.8*c).normalize();
      turnBone(b,new T.Quaternion().setFromUnitVectors(wp(tip).sub(wp(b)).normalize(),want))}continue}turnBone(b,new T.Quaternion().setFromAxisAngle(hinge,v[12]*(num>1?.7:.85)))}
  hand.updateMatrixWorld(true);return{undo,hand,idx,mid,pky}}
const bindCache=new Map();
function bindQuat(scene,b){if(bindCache.has(b))return bindCache.get(b);let q=null;scene.traverse(o=>{if(q||!o.isSkinnedMesh)return;const i=o.skeleton.bones.indexOf(b),p=o.skeleton.bones.indexOf(b.parent);
  if(i<0||p<0)return;const m=o.skeleton.boneInverses[p].clone().multiply(o.skeleton.boneInverses[i].clone().invert());q=new THREE.Quaternion();m.decompose(new THREE.Vector3(),q,new THREE.Vector3())});bindCache.set(b,q);return q}
// ---- Stim (timed from the reference clip): gun drops, pull, pop cap, turn, stab, hold, pull out, lower ----
const act=Action();let used=false;
const NEEDLE=1; // set to -1 if the injector is upside down
const KEYS=[
  [0,   null],
  [.14, [-.148,-.252,-.222],[-.5,-.7,.5], [.6,.4,-.7],  [0,1,0],       .7,.4],
  [.26, [-.141,-.229,-.229],[-.5,-.7,.5], [.6,.4,-.7],  [0,1,0],       1.5,1],
  [.46, [-.074,-.107,-.244],[-.55,-.7,.45],[.65,.35,-.65],[0,1,.05],  1.55,.1,1],  // held upright
  [.58, [-.074,-.104,-.244],[-.55,-.7,.45],[.65,.35,-.65],[-.05,1,.05],1.55,1.1],   // thumb pops the cap
  [.74, [-.126,-.052,-.252],[-.6,-.65,.45],[.7,.55,-.45],[-.6,.75,.1],  1.55,.55],     // wrist turns it toward you
  [.86, [-.063,-.106,-.174],[-.65,-.55,.52],[.9,.2,-.2],[-.22,.97,.1],1.6,.45,1],  // stab
  [1.45,[-.064,-.108,-.175],[-.65,-.55,.52],[.9,.2,-.2],[-.22,.97,.1],1.6,.45,1], // wait
  [1.6, [-.096,-.074,-.222],[-.6,-.65,.45],[.6,.3,-.75],[-.25,.95,.1], 1.5,.5],     // pull out
  [1.74,[-.141,-.067,-.244],[-.5,-.75,.45],[.6,.35,-.7],[0,1,0],       1.5,.1],     // upright again
  [1.92,[-.200,-.244,-.222],[-.5,-.7,.5], [.6,.4,-.7],  [0,1,0],       1.3,1],
  [DUR, null]];
let model,inside,delta,rest;
new THREE.GLTFLoader().load('js/stim.glb',g=>{const T=THREE,m=g.scene;m.updateMatrixWorld(true);
  const box=new T.Box3().setFromObject(m),mid=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),len=Math.max(size.x,size.y,size.z);
  const at=n=>new T.Box3().setFromObject(m.getObjectByName(n)).getCenter(new T.Vector3()),dir=at('Head').sub(at('Body')).normalize();
  inside=m.getObjectByName('inside');rest=inside.position.clone();delta=inside.parent.worldToLocal(mid.clone().addScaledVector(dir,len*.1)).sub(inside.parent.worldToLocal(mid.clone()));
  m.traverse(o=>{if(o.isMesh){o.material.envMapIntensity=.35;o.frustumCulled=false}});
  const shift=new T.Group(),turn=new T.Group();shift.position.copy(mid).negate();shift.add(m);turn.add(shift);turn.quaternion.setFromUnitVectors(dir,new T.Vector3(1,0,0));
  model=new T.Group();model.add(turn);model.scale.setScalar(.165/len)},undefined,e=>console.warn('stim model missing',e));
let ac;const CUES=[[.16,'bandpass',900,.14,.25],[.52,'highpass',3500,.03,.7],[.85,'lowpass',500,.09,1],[.87,'highpass',5000,.35,.35],[1.7,'bandpass',600,.3,.18]];
function cue([,type,freq,dur,vol]){try{ac=typeof SFX!='undefined'&&SFX.ctx();if(!ac)return;const b=ac.createBuffer(1,ac.sampleRate*dur,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.min(1,i/200)*Math.pow(1-i/d.length,2);
  const n=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();n.buffer=b;f.type=type;f.frequency.value=freq;g.gain.value=vol*2*(typeof SET!='undefined'?SET.C.vMaster*SET.C.vWeapon:.5);n.connect(f);f.connect(g);g.connect(ac.destination);n.start()}catch(_){}}
function grip(item,r,A,dir,out){const h=wp(r.hand),m=wp(r.mid),axis=wp(r.pky).sub(wp(r.idx)).normalize(),palm=axis.clone().cross(m.clone().sub(h)).normalize().multiplyScalar(-A.side);
  if(dir.y<0)axis.negate();item.position.copy(h).lerp(m,.8).addScaledVector(palm,.028).addScaledVector(axis,out);item.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),axis);return axis}
function cancel(){if(act.busy&&!used){charges++;hud()}act.stop();if(item)item.visible=false}
function use(){if(act.busy||charges<=0||window.KNIFE&&KNIFE.busy||!inGame()||window.GUN&&GUN.reloading)return;charges--;used=false;act.start();hud()}
function tick(dt){
  if(boost>0)boost-=dt;fx.style.opacity=Math.max(0,Math.min(1,boost/.4));
  if(!act.busy)return;if(!inGame()||hp<=0)return cancel();
  const[was,t]=act.step(dt,DUR);
  for(const c of CUES)if(was<c[0]&&t>=c[0])cue(c);
  if(!used&&t>=HIT){used=true;hp=Math.min(MAXHP,hp+HEAL);boost=BOOST;window.refreshTac&&refreshTac();hud()}}
function reset(){act.stop();used=false;charges=2;hp=MAXHP;boost=0;fx.style.opacity=0;if(item)item.visible=false;hud()}
function make(scene){item=new THREE.Group();item.add(model);scene.add(item)}
function pose(scene,root,arms){
  const A=arms.find(a=>a.side<0),t=act.t;if(item)item.visible=false;if(t<0||!A||!model)return null;if(!item)make(scene);
  // the gun leaves the screen, as in the clip, and comes back as the hand goes down
  const drop=ramp(t,0,.18)*(1-ramp(t,1.82,DUR-.02)),jab=t>.86?Math.exp(-(t-.86)*16)*Math.sin((t-.86)*38):0;
  root.position.y-=.45*drop;root.position.x+=.08*drop;root.rotation.z-=.3*drop;
  const r=armPose(scene,A,KEYS,t);if(!r)return null;
  if(jab){r.hand.position.y+=0;const s=wp(A.up);s.y-=.006*jab;A.up.position.copy(A.up.parent.worldToLocal(s));scene.updateMatrixWorld(true)}
  if(t>.14&&t<1.93){item.visible=true;grip(item,r,A,new THREE.Vector3(0,NEEDLE,0),0);
    inside.position.copy(rest).addScaledVector(delta,ramp(t,.88,.98))}
  return r.undo}
addEventListener('keydown',e=>{if(!e.repeat&&typeof SET!='undefined'&&SET.code(e)=='KeyQ')use()});
addEventListener('pointerdown',e=>{if(e.target.id=='stim')use()});
const card=()=>'<small>Tactical</small><button class="card sel">Stim ×2<i>✓ Equipped</i></button><small>Lethal</small><button class="card sel">Throwing Knife<i>✓ Equipped</i></button>';
return{card,use,tick,pose,reset,cancel,get time(){return act.t},get prop(){return model},anim:{Action,wp,ramp,armPose,grip,inGame},
  get busy(){return act.busy},
  get active(){return act.busy||!!(window.KNIFE&&KNIFE.busy)},
  get speed(){return boost>0?1.2:1}}})();
