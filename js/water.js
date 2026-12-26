// Ocean on Rebirth: flowing ripples from procedural noise, a planar mirror reflection and dancing caustic light
window.WATER=(()=>{
const time={value:0};
const glsl=`
vec2 cHash(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float cell(vec2 p,float t){vec2 i=floor(p),f=fract(p);float a=8.0,b=8.0;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=0.5+0.4*sin(t+6.2831*cHash(i+g));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}
  return b-a;}
float caustic(vec2 p,float t){float c=1.0-smoothstep(0.0,0.22,cell(p*0.55+vec2(t*0.12,0.0),t));c*=1.0-smoothstep(0.0,0.35,cell(p*0.8-vec2(0.0,t*0.09),t*1.3));return c;}`;
let mesh,target,mirror,level=0,size=0;
const matrix=new THREE.Matrix4(),mat=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,
  uniforms:{uT:time,uMap:{value:null},uM:{value:matrix},uOn:{value:0},uFog:{value:new THREE.Color()},uDen:{value:0}},
  vertexShader:`uniform mat4 uM;varying vec4 rc;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.0);w=p.xyz;rc=uM*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`uniform float uT,uOn,uDen;uniform sampler2D uMap;uniform vec3 uFog;varying vec4 rc;varying vec3 w;${glsl}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(cHash(i).x,cHash(i+vec2(1,0)).x,f.x),mix(cHash(i+vec2(0,1)).x,cHash(i+vec2(1,1)).x,f.x),f.y);}
  float wave(vec2 p){vec2 flow=vec2(uT*0.9,uT*0.35);return noise((p-flow)*0.45)*0.6+noise((p-flow*1.6)*1.3+7.0)*0.3+noise((p+flow*0.5)*3.1)*0.1;}
  void main(){
    vec3 V=cameraPosition-w;float dist=length(V);V/=dist;
    float e=0.15,h=wave(w.xz),bump=0.9/(1.0+dist*0.02);
    vec3 n=normalize(vec3((h-wave(w.xz+vec2(e,0)))*bump/e,1.0,(h-wave(w.xz+vec2(0,e)))*bump/e));
    float fres=0.04+0.96*pow(1.0-clamp(dot(n,V),0.0,1.0),5.0);
    vec3 R=reflect(-V,n),sky=mix(vec3(0.48,0.59,0.67),vec3(0.07,0.19,0.45),pow(max(R.y,0.0),0.6));
    vec3 refl=uOn>0.5?texture2DProj(uMap,vec4(rc.xy+n.xz*rc.w*0.035,rc.zw)).rgb:sky;
    vec3 col=mix(vec3(0.004,0.055,0.065),refl,clamp(fres+0.06,0.0,1.0));
    col+=vec3(0.25,0.45,0.42)*caustic(w.xz+n.xz*1.5,uT)*0.5/(1.0+dist*0.025);
    col+=vec3(1.0,0.9,0.7)*pow(max(dot(R,normalize(vec3(0.33,0.77,0.54))),0.0),180.0);
    col=mix(col,uFog,1.0-exp(-uDen*uDen*dist*dist));
    gl_FragColor=vec4(col,mix(0.82,1.0,clamp(fres*3.0,0.0,1.0)));
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`});
function init(m){mesh=m;mesh.material=mat;mesh.castShadow=mesh.receiveShadow=false;level=new THREE.Box3().setFromObject(mesh).max.y;mirror=new THREE.PerspectiveCamera()}
let updated=-Infinity
function quality(px){if(px===size)return;updated=-Infinity;size=px;mat.uniforms.uMap.value=null;mat.uniforms.uOn.value=px?1:0;target&&target.dispose();target=null;if(px){target=new THREE.WebGLRenderTarget(px,px);mat.uniforms.uMap.value=target.texture}}
const pos=new THREE.Vector3(),dir=new THREE.Vector3(),up=new THREE.Vector3(),plane=new THREE.Plane(),clip=new THREE.Vector4(),q=new THREE.Vector4();
function render(){if(!mesh)return;time.value=performance.now()*.001%3600;mat.uniforms.uFog.value.copy(scene.fog.color);mat.uniforms.uDen.value=scene.fog.density;
  if(!size||cam.position.y<=level)return
  const now=performance.now()
  if(now-updated<(size>256?65:110))return
  updated=now
  cam.updateMatrixWorld();
  // the camera mirrored in the water plane
  pos.setFromMatrixPosition(cam.matrixWorld);pos.y=2*level-pos.y;cam.getWorldDirection(dir);dir.y=-dir.y;up.set(0,1,0).applyQuaternion(cam.quaternion);up.y=-up.y;
  mirror.position.copy(pos);mirror.up.copy(up);mirror.lookAt(dir.add(pos));mirror.far=cam.far;mirror.updateMatrixWorld();mirror.projectionMatrix.copy(cam.projectionMatrix);
  matrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
  // tilt the near plane onto the water so nothing below it shows up in the mirror
  plane.set(up.set(0,1,0),-level).applyMatrix4(mirror.matrixWorldInverse);clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const p=mirror.projectionMatrix.elements;q.set((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14]);clip.multiplyScalar(2/clip.dot(q));p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1;p[14]=clip.w;
  const shadows=R.shadowMap.needsUpdate;R.shadowMap.needsUpdate=false;mesh.visible=false;const prior=R.getRenderTarget()
  try{MAP.cull(mirror,false);R.setRenderTarget(target);R.render(scene,mirror)}
  finally{R.setRenderTarget(prior);mesh.visible=true;R.shadowMap.needsUpdate=shadows}
}
return{time,glsl,init,quality,render,get level(){return level}}})();
