// Lethal: retrievable throwing knife. Spawn with 1, carry up to 2, one hit kills.
window.KNIFE=(()=>{
const TIP=-1; // set to 1 if the knife flies handle first
let down=false,held=1,spare=true,view,proto,noteT=0;const knives=[],MAX=2;
const hud=document.createElement('div'),note=document.createElement('div');
for(const[e,b]of[[hud,'84px'],[note,'45%']]){e.style.cssText='position:fixed;pointer-events:none;color:#fff;font:600 14px Saira,sans-serif;text-shadow:0 1px 3px #000;bottom:'+b+';'+(e==hud?'right:14px':'left:0;right:0;text-align:center');document.body.appendChild(e)}
const show=()=>(hud.id='knifehud',hud).textContent='LETHAL · KNIFE ×'+held,say=m=>{note.textContent=m;noteT=1.2};show();
new THREE.GLTFLoader().load('js/knife.glb',g=>{const T=THREE,m=g.scene;m.updateMatrixWorld(true);const box=new T.Box3().setFromObject(m),mid=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3());
  m.traverse(o=>{if(o.isMesh){o.material.metalness=Math.min(o.material.metalness,.45);o.frustumCulled=false}});
  const shift=new T.Group(),turn=new T.Group();shift.position.copy(mid).negate();shift.add(m);turn.add(shift);
  // long axis of the model onto +X, blade first
  turn.quaternion.setFromUnitVectors(s.z>=s.x&&s.z>=s.y?new T.Vector3(0,0,TIP):s.y>=s.x?new T.Vector3(0,TIP,0):new T.Vector3(TIP,0,0),new T.Vector3(1,0,0));
  const flat=new T.Group();flat.add(turn);const sz=new T.Box3().setFromObject(flat).getSize(new T.Vector3());if(sz.z<sz.y)flat.rotation.x=Math.PI/2;proto=new T.Group();proto.add(flat);proto.scale.setScalar(.26/Math.max(s.x,s.y,s.z))},undefined,e=>console.warn('knife model missing',e));
const X=()=>new THREE.Vector3(1,0,0),V=a=>new THREE.Vector3(...a),ray=new THREE.Raycaster();
function make(pos,vel){const g=new THREE.Group(),m=proto.clone(),
  glow=new THREE.Mesh(new THREE.RingGeometry(.3,.38,32),new THREE.MeshBasicMaterial({color:0xffb02e,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));
  glow.rotation.x=-Math.PI/2;glow.visible=false;m.scale.multiplyScalar(1.9);g.add(m,glow);g.position.copy(pos);scene.add(g);const k={g,m,glow,vel,spin:0,killed:false};knives.push(k);if(!vel)rest(k,pos);return k}
function rest(k,p){k.vel=null;k.g.position.set(p.x,p.y+.03,p.z);k.g.rotation.set(0,Math.random()*6.28,0);k.m.quaternion.identity();k.glow.visible=true}
// timed from the reference clip: gun gone at once, left hand reaches out, right arm whips up and sweeps down
const DUR=.9,HOLD=.13,SPAWN=.18,RECOVER=.6;
let thrown=false;const{Action,ramp,wp,armPose,grip,inGame}=STIM.anim,act=Action();
const amped=()=>api.amped||!!(window.PERKS&&PERKS.amped);
function use(){if(act.busy||held<=0||!proto||STIM.busy||!inGame())return;held--;thrown=false;down=false;act.start();show()}
function refund(){if(!thrown){held++;thrown=true;show()}}
// soft, short swish: filtered noise with a gentle rise and fall
function whoosh(){try{const X=typeof SFX!='undefined'&&SFX.ctx();if(!X)return;const n=X.sampleRate*.16|0,b=X.createBuffer(1,n,X.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*Math.pow(Math.sin(Math.PI*i/n),2);
  const s=X.createBufferSource(),f=X.createBiquadFilter(),g=X.createGain();s.buffer=b;f.type='lowpass';f.frequency.value=1100;g.gain.value=.3;s.connect(f).connect(g).connect(X.destination);s.start()}catch(_){}}
function cancel(){if(act.busy)refund();act.stop();down=false;if(view)view.visible=false}
// weapon swap while holding the throw: keep the knife and go straight to recovery
function swap(){if(!act.busy||thrown)return;if(down&&act.t>=HOLD-.001){refund();down=false;act.t=RECOVER}else cancel()}
function launch(){const d=cam.getWorldDirection(new THREE.Vector3()),k=make(cam.position.clone().addScaledVector(d,.6),d.clone().multiplyScalar(30));k.g.quaternion.setFromUnitVectors(X(),d)}
const hitMap=(from,dir,far)=>{ray.set(from,dir);ray.near=0;ray.far=far;return ray.intersectObjects(mapMeshes)[0]};
function fly(k,dt){const a=k.g.position.clone();k.vel.y-=14*dt;const step=k.vel.clone().multiplyScalar(dt),len=step.length();if(len<1e-5)return;const dir=step.clone().divideScalar(len),wall=hitMap(a,dir,len+.04);
  if(!k.killed&&k.vel.length()>9)for(const d of dummies){if(d.hp<=0)continue;for(let i=0;i<=8;i++){const p=a.clone().addScaledVector(step,(wall?wall.distance/len:1)*i/8);
    if(Math.hypot(p.x-d.x,p.z-d.z)<.45&&p.y>d.y&&p.y<d.y+1.85){d.hp=0;d.down=3;k.killed=true;say('THROWING KNIFE KILL');k.g.position.copy(p);k.vel.multiplyScalar(-.08);k.vel.y=2;return}}}
  if(wall){const n=wall.face.normal.clone();if(!MAP.on)n.transformDirection(wall.object.matrixWorld);if(n.dot(dir)>0)n.negate();
    k.g.position.copy(wall.point).addScaledVector(n,.05);const into=k.vel.dot(n);k.vel.addScaledVector(n,-1.45*into).multiplyScalar(n.y>.6?.55:.45);
    if(Math.abs(into)>2&&window.SFX&&SFX.click)SFX.click();
    if(n.y>.6&&k.vel.length()<1.8)rest(k,wall.point);return}
  k.g.position.add(step);k.spin+=dt*(4+len/dt*.6);const side=new THREE.Vector3(0,1,0).cross(dir).normalize().applyQuaternion(k.g.quaternion.clone().invert());k.m.quaternion.setFromAxisAngle(side,k.spin)}
function drop(k){scene.remove(k.g);knives.splice(knives.indexOf(k),1)}
function tick(dt){if((noteT-=dt)<=0)note.textContent='';
  if(spare&&proto&&mapMeshes.length){const h=hitMap(V([P.x+2.5,P.y+1.5,P.z]),V([0,-1,0]),8);spare=false;make(h?h.point:V([P.x+1,P.y,P.z]),null)}
  if(act.busy){
    if(!inGame())cancel();
    else{const[,t]=act.step(dt*(amped()?1.3:1),DUR,down&&!thrown?HOLD:null);
      if(!thrown&&t>=SPAWN){thrown=true;launch();whoosh()}}}
  for(const k of[...knives]){if(k.vel){fly(k,dt);if(k.g.position.y<-20)drop(k)}
    else{const p=k.g.position;k.glow.material.opacity=.6+.3*Math.sin(performance.now()*.006);
      if(held<MAX&&Math.hypot(P.x-p.x,P.z-p.z)<1.4&&Math.abs(p.y-P.y)<1.6){held++;show();say('+1 Throwing Knife');drop(k)}}}}
// ---- poses: [time, wrist, wrist->elbow, wrist->knuckles, pinky->index, finger curl, thumb curl, stop] ----
const RIGHT=[
  [0,   null],
  [.07, [.34,-.30,-.32],[.4,-.85,.3],  [-.1,.8,-.6],  [-.9,.1,-.4], 1.2,1],
  [.17, [.17,-.035,-.38],[.25,-.92,.3], [-.1,.75,-.65],[-1,0,-.1],  .7,.6],   // up and release
  [.24, [.09,-.075,-.42],[.55,-.6,.58], [-.4,.1,-.9],  [-.8,.5,.3], .5,.5],
  [.33, [.04,-.13,-.36], [.9,-.25,.35], [-.9,-.15,-.4],[-.2,.95,.2],.8,.8],   // sweeps across
  [.46, [.05,-.18,-.33], [.92,-.3,.25], [-.9,-.3,-.3], [-.2,.95,.2],.9,.9],
  [.62, [.16,-.38,-.30], [.7,-.7,.2],   [-.7,-.7,-.2], [-.4,.9,.2], 1,1],
  [DUR, null]];
const LEFT=[
  [0,   null],
  [.05, [-.21,-.21,-.34],[-.65,-.45,.6],[.5,.25,-.85],[.75,.55,.35],.15,.3],
  [.11, [-.14,-.125,-.43],[-.65,-.45,.6],[.4,.3,-.87],[.8,.5,.3],   .05,.2,1],   // reaches toward the target
  [.20, [-.19,-.19,-.37],[-.65,-.5,.57],[.5,.2,-.85],[.75,.55,.35], .4,.6],
  [.34, [-.30,-.40,-.28],[-.5,-.7,.5],  [.6,.3,-.75],[.6,.7,.4],    .9,1],
  [DUR, null]];
function pose(vs,root,arms){
  const R=arms.find(a=>a.side>0),L=arms.find(a=>a.side<0),t=act.t;if(t<0||!R||!L||!proto)return null;
  if(!view){view=proto.clone();view.scale.multiplyScalar(1.15);vs.add(view)}
  const drop=ramp(t,0,.05)*(1-ramp(t,RECOVER,DUR-.04));root.position.y-=.5*drop;root.position.x+=.06*drop;root.rotation.z-=.25*drop;
  const l=armPose(vs,L,LEFT,t),r=armPose(vs,R,RIGHT,t);
  view.visible=!thrown&&t>.03&&t<SPAWN&&!!r;
  if(view.visible){grip(view,r,R,new THREE.Vector3(0,1,0),.09);const f=wp(r.mid).sub(wp(r.hand)).normalize();view.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0),f);view.position.copy(wp(r.mid)).addScaledVector(f,.06)}
  return[...(l?l.undo:[]),...(r?r.undo:[])]}
const st=STIM.tick,sp=STIM.pose,sr=STIM.reset,sc=STIM.cancel;
STIM.tick=dt=>{st(dt);tick(dt)};
STIM.pose=(vs,root,arms)=>{if(view)view.visible=false;const base=sp(vs,root,arms);return act.busy?pose(vs,root,arms):base};
STIM.reset=()=>{sr();cancel();held=1;spare=true;for(const k of[...knives])drop(k);show()};
// ---- input. Holding pauses at the cocked pose; every way of letting go releases it ----
const release=()=>down=false,press=()=>{use();if(act.busy&&act.t<HOLD)down=true};
addEventListener('keydown',e=>{if(e.repeat||typeof SET=='undefined')return;const c=SET.code(e);if(c=='KeyE')press();if(e.code=='Digit1'||e.code=='Digit2')swap()});
addEventListener('keyup',e=>{if(typeof SET!='undefined'&&e.code==SET.C.keys.knife)release()});
addEventListener('pointerdown',e=>{if(e.target.id=='knife')press()});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.target.id=='knife')release()});
addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
const api={use,swap,cancel,amped:false,get time(){return act.t},get prop(){return proto},get busy(){return act.busy}};
return api})();
// ---- third person: the body's own stim and throw, with the item in its hand ----
(()=>{if(!window.GUN&&typeof GUN=='undefined')return;const base=GUN.pose,held={},V=a=>new THREE.Vector3(...a);
// [seconds, hand position from the neck: right, up, back]
const STIMK=[[0,[-.14,-.2,-.4]],[.45,[-.3,-.12,-.36]],[.74,[-.24,-.14,-.34]],[.86,[-.08,-.2,-.17]],[1.45,[-.08,-.2,-.17]],[1.74,[-.3,-.16,-.33]],[2.15,[-.14,-.2,-.4]]];
const KNIFEK=[[0,[.16,-.2,-.25]],[.09,[.3,.14,.02]],[.18,[.14,.04,-.55]],[.34,[-.12,-.28,-.42]],[.6,[.1,-.4,-.2]],[.9,[.16,-.2,-.25]]];
function at(K,t){let i=1;while(i<K.length-1&&t>K[i][0])i++;const a=K[i-1],b=K[i],u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));return V(a[1]).lerp(V(b[1]),u*u*(3-2*u))}
function arm(side,name,K,end,t,prop,show,f,p){
  if(held[name])held[name].visible=false;if(t<0||!third)return;
  const aim=new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ')),neck=model.getObjectByName('neck_01').getWorldPosition(V([0,0,0])),s=side=='r'?1:-1;
  const w=Math.max(0,Math.min(1,t/.08,(end-t)/.2)),dir=a=>V(a).normalize().applyQuaternion(aim);
  IK.solve(side,at(K,t).applyQuaternion(aim).add(neck),dir(f),dir(p),V([.7*s,-.7,.2]).applyQuaternion(aim),w);
  if(!prop||!show)return;if(!held[name]){held[name]=new THREE.Group();held[name].add(prop.clone());scene.add(held[name])}
  const h=model.getObjectByName('hand_'+side);h.updateWorldMatrix(true,false);const g=held[name];g.visible=true;
  h.getWorldPosition(g.position).addScaledVector(dir(f),.07);g.quaternion.setFromUnitVectors(V([1,0,0]),name=='stim'?dir([0,-1,.35]):dir(f))}
GUN.pose=()=>{base();const a=STIM.time,b=KNIFE.time;
  arm('l','stim',STIMK,2.15,a,STIM.prop,a>.14&&a<1.93,[.8,.3,-.4],[0,0,1]);
  arm('r','knife',KNIFEK,.9,b,KNIFE.prop,b>.02&&b<.18,[0,.6,-.8],[-1,0,0])}})();

