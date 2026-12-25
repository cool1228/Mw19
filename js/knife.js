// Lethal: retrievable throwing knife. Spawn with 1, carry up to 2, one hit kills.
window.KNIFE=(()=>{
const TIP=-1; // set to 1 if the knife flies handle first
let held=1,t=-1,spare=true,view,proto,noteT=0;const knives=[],MAX=2;
const hud=document.createElement('div'),note=document.createElement('div');
for(const[e,b]of[[hud,'84px'],[note,'45%']]){e.style.cssText='position:fixed;pointer-events:none;color:#fff;font:600 14px Saira,sans-serif;text-shadow:0 1px 3px #000;bottom:'+b+';'+(e==hud?'right:14px':'left:0;right:0;text-align:center');document.body.appendChild(e)}
const show=()=>hud.textContent='LETHAL · KNIFE ×'+held,say=m=>{note.textContent=m;noteT=1.2};show();
new THREE.GLTFLoader().load('js/knife.glb',g=>{const T=THREE,m=g.scene;m.updateMatrixWorld(true);const box=new T.Box3().setFromObject(m),mid=box.getCenter(new T.Vector3()),s=box.getSize(new T.Vector3());
  m.traverse(o=>{if(o.isMesh){o.material.metalness=Math.min(o.material.metalness,.45);o.frustumCulled=false}});
  const shift=new T.Group(),turn=new T.Group();shift.position.copy(mid).negate();shift.add(m);turn.add(shift);
  // long axis of the model onto +X, blade first
  turn.quaternion.setFromUnitVectors(s.z>=s.x&&s.z>=s.y?new T.Vector3(0,0,TIP):s.y>=s.x?new T.Vector3(0,TIP,0):new T.Vector3(TIP,0,0),new T.Vector3(1,0,0));
  proto=new T.Group();proto.add(turn);proto.scale.setScalar(.26/Math.max(s.x,s.y,s.z))},undefined,e=>console.warn('knife model missing',e));
const X=()=>new THREE.Vector3(1,0,0),ray=new THREE.Raycaster();
function make(pos,vel){const m=proto.clone(),g=new THREE.Group();g.add(m);g.position.copy(pos);scene.add(g);const k={g,vel,spin:0};knives.push(k);return k}
function use(){if(t>=0||held<=0||!proto||STIM.busy||window.UI&&UI.mode!='game')return;held--;t=0;show()}
function launch(){const d=cam.getWorldDirection(new THREE.Vector3()),k=make(cam.position.clone().addScaledVector(d,.5),d.clone().multiplyScalar(34));k.g.quaternion.setFromUnitVectors(X(),d);k.side=new THREE.Vector3(0,1,0).cross(d).normalize()}
const floor=p=>{ray.set(p.clone().setY(p.y+.5),new THREE.Vector3(0,-1,0));ray.far=8;const h=ray.intersectObjects(mapMeshes)[0];return h?h.point.y:p.y};
function fly(k,dt){const a=k.g.position.clone();k.vel.y-=9*dt;const b=a.clone().addScaledVector(k.vel,dt),step=b.clone().sub(a),len=step.length(),dir=step.clone().normalize();
  ray.set(a,dir);ray.far=len;const wall=ray.intersectObjects(mapMeshes)[0],end=wall?wall.distance/len:1;
  for(const d of dummies){if(d.hp<=0)continue;for(let i=0;i<=6;i++){const p=a.clone().addScaledVector(step,end*i/6);
    if(Math.hypot(p.x-d.x,p.z-d.z)<.4&&p.y>d.y&&p.y<d.y+1.85){d.hp=0;d.down=3;say('THROWING KNIFE KILL');k.vel=null;k.g.position.set(d.x,d.y+.06,d.z);k.g.rotation.set(0,Math.random()*6,0);return}}}
  if(wall){k.vel=null;k.g.position.copy(wall.point).addScaledVector(dir,-.08);k.g.quaternion.setFromUnitVectors(X(),dir);return}
  k.g.position.copy(b);k.spin+=dt*22;k.g.children[0].quaternion.setFromAxisAngle(k.side.clone().applyQuaternion(k.g.quaternion.clone().invert()),k.spin)}
function drop(k){scene.remove(k.g);knives.splice(knives.indexOf(k),1)}
function tick(dt){if((noteT-=dt)<=0)note.textContent='';
  if(spare&&proto&&mapMeshes.length){spare=false;const p=P.clone();p.x+=2.5;p.y=floor(p)+.06;make(p,null)}
  if(t>=0){const was=t;t+=dt;if(was<.24&&t>=.24)launch();if(t>.55)t=-1}
  for(const k of[...knives]){if(k.vel){k.g.children[0].quaternion.identity();fly(k,dt);if(k.vel){k.g.children[0].quaternion.setFromAxisAngle(k.side.clone().applyQuaternion(k.g.quaternion.clone().invert()),k.spin)}else k.g.children[0].quaternion.identity();if(k.g.position.y<-20)drop(k)}
    else{const p=k.g.position;if(held<MAX&&Math.hypot(P.x-p.x,P.z-p.z)<1.5&&p.y>P.y-.8&&p.y<P.y+2.5){held++;show();say('+1 Throwing Knife');drop(k)}}}}
const KEYS=[[0,null,[0,1,.2]],[.13,[-.17,-.03,-.3],[0,.9,.45]],[.24,[-.07,-.03,-.46],[.05,.2,-1]],[.36,[-.08,-.15,-.42],[.2,-.3,-1]],[.55,null,[0,0,-1]]];
function pose(vs,root,arms){const T=THREE,A=arms.find(a=>a.side<0);if(!A||!proto)return null;
  if(!view){view=proto.clone();vs.add(view)}vs.updateMatrixWorld(true);const H=A.tip.getWorldPosition(new T.Vector3()),V=a=>new T.Vector3(...a);
  let i=1;while(i<KEYS.length-1&&t>KEYS[i][0])i++;const a=KEYS[i-1],b=KEYS[i],u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));
  const target=(a[1]?V(a[1]):H.clone()).lerp(b[1]?V(b[1]):H,u),w=a[1]&&b[1]?1:a[1]?1-u:u,dir=V(a[2]).lerp(V(b[2]),u).normalize();
  const r=STIM.reach(vs,A,target,dir,w);if(!r)return null;
  view.visible=t<.24;view.position.copy(r.hand.getWorldPosition(new T.Vector3())).lerp(r.mid.getWorldPosition(new T.Vector3()),.9).addScaledVector(dir,.06);view.quaternion.setFromUnitVectors(X(),dir);
  return r.undo}
const st=STIM.tick,sp=STIM.pose,sr=STIM.reset;
STIM.tick=dt=>{st(dt);tick(dt)};
STIM.pose=(vs,root,arms)=>{if(view)view.visible=false;const base=sp(vs,root,arms);return t>=0?pose(vs,root,arms):base};
STIM.reset=()=>{sr();held=1;t=-1;spare=true;for(const k of[...knives])drop(k);show()};
addEventListener('keydown',e=>{if(!e.repeat&&window.SET&&SET.code(e)=='KeyE')use()});
addEventListener('pointerdown',e=>{if(e.target.id=='knife')use()});
return{use,get busy(){return t>=0}}})();
