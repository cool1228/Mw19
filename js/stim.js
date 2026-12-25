// Tactical Stim: state, HUD, and a left-arm IK animation on the existing viewmodel
window.STIM=(()=>{
const DUR=1.05,HIT=.58,BOOST=4,HEAL=50,MAXHP=100;
let t=-1,charges=2,hp=MAXHP,boost=0,item,rod,liq;
const css=document.createElement('style');css.textContent='#stimfx{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 62%,rgba(60,230,190,.32))}#stimhud{position:fixed;right:calc(14px + env(safe-area-inset-right,0px));top:calc(48px + env(safe-area-inset-top,0px));pointer-events:none;font:600 14px Saira,sans-serif;color:#fff;text-shadow:0 1px 3px #000}';
document.head.appendChild(css);
const fx=document.createElement('div'),ui=document.createElement('div');fx.id='stimfx';ui.id='stimhud';document.body.append(fx,ui);
const hud=()=>ui.textContent='HP '+Math.round(hp)+'  |  STIM '+charges;hud();
function use(){if(t>=0||charges<=0||window.UI&&UI.mode!='game'||window.GUN&&GUN.reloading)return;charges--;t=0;hud()}
function tick(dt){if(boost>0)boost-=dt;fx.style.opacity=Math.max(0,Math.min(1,boost/.4));
  if(t<0)return;const was=t;t+=dt;if(was<HIT&&t>=HIT){hp=Math.min(MAXHP,hp+HEAL);boost=BOOST;hud()}if(t>=DUR)t=-1}
function reset(){t=-1;charges=2;hp=MAXHP;boost=0;fx.style.opacity=0;hud()}
function make(scene){const T=THREE;item=new T.Group();const g=new T.Group();g.scale.setScalar(.12);item.add(g);
  const mesh=(k,color,metal)=>{const s=atob(STIM_DATA[k]),a=Uint8Array.from(s,c=>c.charCodeAt(0)),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(a.buffer),3));geo.computeVertexNormals();
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness:metal,roughness:.4,side:T.DoubleSide}));m.position.set(-.4,0,-.06);g.add(m);return m};
  mesh('body',0x6d747a,.5);rod=mesh('rod',0x35c27a,.1);liq=mesh('liquid',0x2457d6,.1);scene.add(item)}
// time, hand position in camera space (null = on the weapon), needle direction
const UP=[.45,.85,-.25],IN=[.35,-.45,.82],KEYS=[[0,null,UP],[.18,[-.17,-.34,-.3],UP],[.36,[-.11,-.11,-.33],UP],[.48,[-.11,-.1,-.34],[.6,.2,.3]],[HIT,[-.05,-.16,-.24],IN],[.74,[-.05,-.165,-.235],IN],[.89,[-.18,-.36,-.29],UP],[DUR,null,UP]];
const smooth=u=>u*u*(3-2*u),clamp=u=>Math.max(0,Math.min(1,u));
function pose(scene,root,arms){const T=THREE,A=arms.find(a=>a.side<0);if(item)item.visible=false;if(t<0||!A)return null;if(!item)make(scene);
  const low=A.tip.parent,up=A.up,hand=A.tip,find=r=>hand.parent&&(()=>{let f;hand.traverse(b=>{if(!f&&r.test(b.name))f=b});return f})();
  const mid=find(/^Middle_0/),idx=find(/^Index_0/),pky=find(/^Pinky_0/);if(!mid||!idx||!pky)return null;
  const down=smooth(clamp(t/.16))*smooth(clamp((DUR-t)/.22));root.position.y-=.045*down;root.rotation.z-=.1*down;scene.updateMatrixWorld(true);
  const undo=[up,low,hand].map(b=>[b,b.position.clone(),b.quaternion.clone()]),wp=o=>o.getWorldPosition(new T.Vector3()),V3=a=>new T.Vector3(...a);
  let i=1;while(i<KEYS.length-1&&t>KEYS[i][0])i++;const a=KEYS[i-1],b=KEYS[i],u=smooth(clamp((t-a[0])/(b[0]-a[0])));
  const H=wp(hand),target=(a[1]?V3(a[1]):H.clone()).lerp(b[1]?V3(b[1]):H.clone(),u),w=a[1]&&b[1]?1:a[1]?1-u:u;
  const dir=V3(a[2]).lerp(V3(b[2]),u).normalize();
  const turn=(bone,q)=>{const own=bone.getWorldQuaternion(new T.Quaternion()),par=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();bone.quaternion.copy(par.multiply(q).multiply(own));bone.updateMatrixWorld(true)};
  const swing=(bone,from,to)=>turn(bone,new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()));
  // two-bone IK: elbow stays down and out
  const S=wp(up),E=wp(low),l1=S.distanceTo(E),l2=E.distanceTo(H),to=target.clone().sub(S),d=Math.max(Math.abs(l1-l2)+.001,Math.min(to.length(),(l1+l2)*.995));to.normalize();
  const x=(l1*l1-l2*l2+d*d)/(2*d),pole=new T.Vector3(-.6,-1,.2);pole.addScaledVector(to,-pole.dot(to)).normalize();
  const E2=S.clone().addScaledVector(to,x).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-x*x))),T2=S.clone().addScaledVector(to,d);
  swing(up,E.clone().sub(S),E2.clone().sub(S));swing(low,wp(hand).sub(wp(low)),T2.sub(wp(low)));
  // wrist: knuckle line follows the injector, thumb on the plunger end
  const basis=(f,p)=>{const X=f.clone().normalize(),Y=p.clone().addScaledVector(X,-p.dot(X)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Y,X.clone().cross(Y)))};
  const cur=basis(wp(mid).sub(wp(hand)),wp(pky).sub(wp(idx))),f=new T.Vector3(.8,.3,-.5);f.addScaledVector(dir,-f.dot(dir));
  turn(hand,new T.Quaternion().slerp(basis(f,dir).multiply(cur.invert()),w));
  if(t>.16&&t<.91){const hp0=wp(hand),m=wp(mid),palm=wp(pky).sub(wp(idx)).cross(m.clone().sub(hp0)).normalize();
    item.visible=true;item.position.copy(hp0).lerp(m,.85).addScaledVector(palm,.022);
    item.quaternion.setFromAxisAngle(dir,2.6*(1-smooth(clamp((t-.18)/.22)))).multiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),dir));
    const push=smooth(clamp((t-HIT)/.12));rod.position.x=-.4+.24*push;liq.position.x=-.4+.12*push}
  return undo}
addEventListener('keydown',e=>{if(!e.repeat&&window.SET&&SET.code(e)=='KeyQ')use()});
addEventListener('pointerdown',e=>{if(e.target.id=='stim')use()});
return{use,tick,pose,reset,get active(){return t>=0},get speed(){return boost>0?1.2:1}}})();
