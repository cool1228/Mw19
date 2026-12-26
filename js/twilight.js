// Tileable cloud density. Build once, then sample the same field in the sky and ocean.
window.Twilight=(()=>{
  const N=512,pixels=new Uint8Array(N*N*4),field=new Float32Array(N*N)
  let seed=9137
  const random=()=>((seed=seed*16807%2147483647)/2147483647)-.5
  for(let grid=8,weight=.54;grid<=N;grid*=2,weight*=.57){
    const a=Float32Array.from({length:grid*grid},random)
    for(let y=0;y<N;y++){
      const v=y*grid/N,j=Math.floor(v),q=v-j,b=q*q*(3-2*q),k=(j+1)%grid
      for(let x=0;x<N;x++){
        const u=x*grid/N,i=Math.floor(u),p=u-i,t=p*p*(3-2*p),l=(i+1)%grid
        field[y*N+x]+=weight*((1-b)*((1-t)*a[j*grid+i]+t*a[j*grid+l])+b*((1-t)*a[k*grid+i]+t*a[k*grid+l]))
      }
    }
  }
  for(let i=0;i<field.length;i++){
    pixels[i*4]=Math.min(255,Math.max(0,128+field[i]*320))
    pixels[i*4+3]=255
  }
  const cloud=new THREE.DataTexture(pixels,N,N)
  cloud.wrapS=cloud.wrapT=THREE.RepeatWrapping
  cloud.minFilter=THREE.LinearMipmapLinearFilter;cloud.magFilter=THREE.LinearFilter
  cloud.generateMipmaps=true;cloud.needsUpdate=true
  const uniforms={uCloud:{value:cloud},uTier:{value:0},uHaze:{value:0},uDrift:{value:0}}
  const glsl=`
    uniform sampler2D uCloud;
    uniform float uTier,uHaze,uDrift;
    vec3 dusk(vec3 ray){
      float h=max(0.,ray.y);
      vec3 lightDir=normalize(vec3(-.47,.115,1.));
      float sunDot=max(0.,dot(ray,lightDir));
      float glow=pow(sunDot,8.);
      vec3 edge=mix(vec3(.67,.62,.70),vec3(1.,.71,.52),glow);
      vec3 sky=mix(edge,vec3(.35,.43,.61),smoothstep(.0,.37,h));
      sky=mix(sky,vec3(.105,.19,.34),smoothstep(.28,1.,h));
      vec2 uv=ray.xz*vec2(.196,.27)/(h+.095)+vec2(uDrift,.08);
      float base=texture2D(uCloud,uv).r;
      float density=base;
      if(uTier>0.5)density+=.27*(texture2D(uCloud,uv*3.17-vec2(.22,uDrift)).r-.5);
      if(uTier>1.5){
        float streaks=texture2D(uCloud,uv*vec2(.68,1.95)+vec2(.1,.57)).r;
        sky+=vec3(.25,.17,.16)*smoothstep(.48,.79,streaks);
        density+=.12*(texture2D(uCloud,uv*7.3).r-.5);
      }
      float mask=smoothstep(.42,.64,density)*smoothstep(.015,.19,h);
      float rim=1.-smoothstep(.43,.72,density);
      if(uTier>2.5){
        float shade=0.;
        for(int i=1;i<=5;i++)shade+=texture2D(uCloud,uv+lightDir.xz*(.003*float(i))).r;
        rim=clamp(rim+.95*(density-shade*.2),0.,1.);
      }
      vec3 shadeColor=mix(vec3(.29,.30,.43),vec3(.18,.24,.38),h);
      vec3 lit=mix(vec3(.61,.59,.69),vec3(1.,.63,.44),glow+.15);
      vec3 bank=mix(shadeColor,lit,rim*.85+.10);
      sky+=vec3(1.,.56,.28)*(.29*pow(sunDot,80.)+.11*glow*uHaze+.6*smoothstep(.99989,.99998,sunDot));
      return mix(sky,bank,mask*.89);
    }`
  function create(){
    const sky=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),new THREE.ShaderMaterial({
      uniforms,side:THREE.BackSide,depthWrite:false,fog:false,
      vertexShader:`varying vec3 dir;void main(){
        dir=position;vec4 clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=clip.xyww;
      }`,
      fragmentShader:glsl+'varying vec3 dir;void main(){gl_FragColor=vec4(dusk(normalize(dir)),1.);}'
    }))
    sky.renderOrder=1000;sky.frustumCulled=false
    return sky
  }
  return {create,uniforms,glsl}
})()
