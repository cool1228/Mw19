// Lethal: retrievable throwing knife. Spawn with 1, carry up to 2, one hit kills.
window.KNIFE=(()=>{
const TIP=-1; // set to 1 if the knife flies handle first
let down=false,held=1,spare=true,view,proto,noteT=0;const knives=[],MAX=2;
const hud=document.createElement('div'),note=document.createElement('div');
for(const[e,b]of[[hud,'84px'],[note,'45%']]){e.style.cssText='position:fixed;pointer-events:none;color:#fff;font:600 14px Saira,sans-serif;text-shadow:0 1px 3px #000;bottom:'+b+';'+(e==hud?'right:14px':'left:0;right:0;text-align:center');document.body.appendChild(e)}
const show=()=>hud.textContent='LETHAL · KNIFE ×'+held,say=m=>{note.textContent=m;noteT=1.2};show();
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
// quick tap 0.60 s (0.42 s with Amped). p: 0-.35 draw and cock, .35-.55 flick, .55-1 exit and weapon return
const HOLD=.35,SPAWN=.45,RECOVER=.7;
let thrown=false;const{Action,span,wp,solve,grip,inGame}=STIM.anim,act=Action();
const amped=()=>api.amped||!!(window.PERKS&&PERKS.amped);
function use(){if(act.busy||held<=0||!proto||STIM.busy||!inGame())return;held--;thrown=false;down=false;act.start();show()}
function refund(){if(!thrown){held++;thrown=true;show()}}
function cancel(){if(act.busy)refund();act.stop();down=false;if(view)view.visible=false}
// weapon swap while holding the throw: keep the knife and go straight to recovery
function swap(){if(!act.busy||thrown)return;if(down&&act.p>=HOLD-.001){refund();down=false;act.p=RECOVER}else cancel()}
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
    else{const[,p]=act.step(dt,amped()?.42:.6,down&&!thrown?HOLD:null);
      if(!thrown&&p>=SPAWN){thrown=true;launch()}}}
  for(const k of[...knives]){if(k.vel){fly(k,dt);if(k.g.position.y<-20)drop(k)}
    else{const p=k.g.position;k.glow.material.opacity=.6+.3*Math.sin(performance.now()*.006);
      if(held<MAX&&Math.hypot(P.x-p.x,P.z-p.z)<1.4&&Math.abs(p.y-P.y)<1.6){held++;show();say('+1 Throwing Knife');drop(k)}}}}
// ---- poses: camera space, metres, -Z is forward ----
const Z=[0,0,0],U=[-.1,1,-.2],CANT=[-.7,.7,-.1];
const RIGHT=[
  [0,   null,             U,       0,  Z],
  [.08, [.30,-.40,-.20],  CANT,    0,  Z,'outQuint'],
  [.26, [.19,-.085,-.34], CANT,    0,  Z,'outBack'],
  [.35, [.18,-.08,-.35],  CANT,    0,  Z,'inBack'],
  [.55, [-.12,-.18,-.48], [-.3,.3,-.9],.15,[-55,35,0],'outExpo'],
  [.70, [-.25,-.45,-.20], U,       .6, [-30,15,0],'outQuint'],
  [.90, null,             U,       0,  Z,'outQuint'],
  [1,   null,             U,       0,  Z]];
const LEFT=[
  [0,   null,             U, 0,  Z],
  [.22, [-.25,-.22,-.25], U, .6, Z,'outBack'],
  [.35, [-.25,-.215,-.25],U, .6, Z],
  [.55, [-.30,-.45,-.20], U, .4, Z,'smooth'],
  [.70, [-.30,-.45,-.20], U, .4, Z],
  [.95, null,             U, 0,  Z,'outQuint'],
  [1,   null,             U, 0,  Z]];
function pose(vs,root,arms){
  const R=arms.find(a=>a.side>0),L=arms.find(a=>a.side<0),p=act.p;if(p<0||!R||!L||!proto)return null;
  if(!view){view=proto.clone();view.scale.multiplyScalar(1.15);vs.add(view)}
  // weapon goes straight down, stays out of view, comes straight back up
  const drop=.45*span(p,0,.15,'outQuint')*(1-span(p,RECOVER,1,'outQuint'));root.position.y-=drop;
  const l=solve(vs,L,LEFT,p,drop),r=solve(vs,R,RIGHT,p,drop);
  view.visible=!thrown&&p>.02&&p<SPAWN&&!!(r&&r.hand);
  if(view.visible)grip(view,r,R,new THREE.Vector3(...(p<.39?[-.5,.85,.1]:[0,.2,-1])),.09);
  return[...(l?l.undo:[]),...(r?r.undo:[])]}
const st=STIM.tick,sp=STIM.pose,sr=STIM.reset,sc=STIM.cancel;
STIM.tick=dt=>{st(dt);tick(dt)};
STIM.pose=(vs,root,arms)=>{if(view)view.visible=false;const base=sp(vs,root,arms);return act.busy?pose(vs,root,arms):base};
STIM.reset=()=>{sr();cancel();held=1;spare=true;for(const k of[...knives])drop(k);show()};
// ---- input. Holding pauses at the cocked pose; every way of letting go releases it ----
const release=()=>down=false,press=()=>{use();if(act.busy&&act.p<HOLD)down=true};
addEventListener('keydown',e=>{if(e.repeat||!window.SET)return;const c=SET.code(e);if(c=='KeyE')press();if(e.code=='Digit1'||e.code=='Digit2')swap()});
addEventListener('keyup',e=>{if(window.SET&&e.code==SET.C.keys.knife)release()});
addEventListener('pointerdown',e=>{if(e.target.id=='knife')press()});
for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.target.id=='knife')release()});
addEventListener('blur',release);document.addEventListener('visibilitychange',()=>{if(document.hidden)release()});
const api={use,swap,cancel,amped:false,get busy(){return act.busy}};
return api})();
