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
  const flat=new T.Group();flat.add(turn);const sz=new T.Box3().setFromObject(flat).getSize(new T.Vector3());if(sz.z<sz.y)flat.rotation.x=Math.PI/2;proto=new T.Group();proto.add(flat);proto.scale.setScalar(.26/Math.max(s.x,s.y,s.z))},undefined,e=>console.warn('knife model missing',e));
const X=()=>new THREE.Vector3(1,0,0),V=a=>new THREE.Vector3(...a),ray=new THREE.Raycaster();
function make(pos,vel){const g=new THREE.Group(),m=proto.clone(),
  glow=new THREE.Mesh(new THREE.RingGeometry(.3,.38,32),new THREE.MeshBasicMaterial({color:0xffb02e,transparent:true,opacity:.85,side:THREE.DoubleSide,depthWrite:false}));
  glow.rotation.x=-Math.PI/2;glow.visible=false;m.scale.multiplyScalar(1.9);g.add(m,glow);g.position.copy(pos);scene.add(g);const k={g,m,glow,vel,spin:0,killed:false};knives.push(k);if(!vel)rest(k,pos);return k}
function rest(k,p){k.vel=null;k.g.position.set(p.x,p.y+.03,p.z);k.g.rotation.set(0,Math.random()*6.28,0);k.m.quaternion.identity();k.glow.visible=true}
function use(){if(t>=0||held<=0||!proto||STIM.busy||window.UI&&UI.mode!='game')return;held--;t=0;show()}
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
  if(t>=0){const was=t;t+=dt;if(was<.36&&t>=.36)launch();if(t>DUR)t=-1}
  for(const k of[...knives]){if(k.vel){fly(k,dt);if(k.g.position.y<-20)drop(k)}
    else{const p=k.g.position;k.glow.material.opacity=.6+.3*Math.sin(performance.now()*.006);
      if(held<MAX&&Math.hypot(P.x-p.x,P.z-p.z)<1.4&&Math.abs(p.y-P.y)<1.6){held++;show();say('+1 Throwing Knife');drop(k)}}}}
// right-hand throw, gun drops out of view, left arm clears the screen
const DUR=1,UPK=[.1,1,-.2],KEYS=[[0,null,UPK],[.14,[.15,-.03,-.36],UPK],[.27,[.17,.03,-.29],[0,.7,.7]],[.37,[.06,-.05,-.48],[0,.15,-1]],[.5,[-.03,-.2,-.42],[-.2,-.5,-1]],[.7,[.1,-.4,-.3],UPK],[DUR,null,UPK]];
const smooth=u=>u*u*(3-2*u),clamp=u=>Math.max(0,Math.min(1,u));
function pose(vs,root,arms){const T=THREE,R=arms.find(a=>a.side>0),L=arms.find(a=>a.side<0);if(!R||!L||!proto)return null;
  if(!view){view=proto.clone();view.scale.multiplyScalar(1.15);vs.add(view)}
  const gunW=smooth(clamp(t/.1))*smooth(clamp((DUR-t)/.28));root.position.y-=.2*(t>.72?gunW:0);vs.updateMatrixWorld(true);
  let i=1;while(i<KEYS.length-1&&t>KEYS[i][0])i++;const a=KEYS[i-1],b=KEYS[i],u=smooth(clamp((t-a[0])/(b[0]-a[0])));
  const H=R.tip.getWorldPosition(new T.Vector3()),target=(a[1]?V(a[1]):H.clone()).lerp(b[1]?V(b[1]):H,u),w=a[1]&&b[1]?1:a[1]?1-u:u,dir=V(a[2]).lerp(V(b[2]),u).normalize();
  const left=L.tip.getWorldPosition(new T.Vector3()),lr=STIM.reach(vs,L,left.lerp(V([-.24,-.4,-.3]),gunW),V([1,0,0]),0);
  const r=STIM.reach(vs,R,target,dir,w);if(!r||!lr)return null;
  view.visible=t>.08&&t<.36;view.position.copy(r.hand.getWorldPosition(new T.Vector3())).lerp(r.mid.getWorldPosition(new T.Vector3()),.9).addScaledVector(dir,.1);view.quaternion.setFromUnitVectors(X(),dir);
  return[...lr.undo,...r.undo]}
let hidden=false;
const st=STIM.tick,sp=STIM.pose,sr=STIM.reset;
STIM.tick=dt=>{st(dt);tick(dt)};
STIM.pose=(vs,root,arms)=>{if(view)view.visible=false;const hide=t>.08&&t<.72;
  if(hide!=hidden){hidden=hide;root.traverse(o=>{if(o.isMesh&&o.userData.slot)o.visible=!hide})}
  const base=sp(vs,root,arms);return t>=0?pose(vs,root,arms):base};
STIM.reset=()=>{sr();held=1;t=-1;spare=true;for(const k of[...knives])drop(k);show()};
addEventListener('keydown',e=>{if(!e.repeat&&window.SET&&SET.code(e)=='KeyE')use()});
addEventListener('pointerdown',e=>{if(e.target.id=='knife')use()});
return{use,get busy(){return t>=0}}})();
