// Loading screen: downloads the game files with a real percentage, runs them in order, then waits for the world.
(async()=>{
const box=document.getElementById('loadbox'),bar=box.querySelector('i'),txt=box.querySelector('p');
let top=0,failed=false,done=false;
const show=(p,t)=>{if(done||failed)return;top=Math.max(top,p);bar.style.width=top+'%';txt.textContent=t+' · '+Math.floor(top)+'%'};
const fail=m=>{if(done||failed)return;failed=true;txt.textContent='Loading failed: '+m+'. Reload to try again.';bar.style.background='#e5484d'};
addEventListener('error',e=>{if(e.message)fail(e.message)});
// Stream the island alongside engine scripts. Arena remains usable offline
// when a server can supply the base game but the island request fails.
window.loadStage=show
const getMap=async prog=>{const url='js/rebirth.glb.gz',size=17111451;let store;
  try{store=await caches.open('maps-v1');const hit=await store.match(url);if(hit){const b=await hit.blob();if(b.size==size)return b}}catch(_){}
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),90000);try{const r=await fetch(url,{signal:abort.signal});if(!r.ok)throw Error('map missing');const rd=r.body.getReader(),parts=[];let n=0;
  for(;;){const{done:end,value}=await rd.read();if(end)break;parts.push(value);n+=value.length;prog(Math.min(1,n/size))}
  const b=new Blob(parts);try{store&&await store.put(url,new Response(b))}catch(_){}return b}finally{clearTimeout(timer)}};
try{
  let mapFraction=0
  const progress=()=>show(45*got.reduce((a,b)=>a+b,0)/total+25*mapFraction,'Downloading game and maps')
  window.MAPFILE=getMap(f=>{mapFraction=f;progress()}).then(blob=>{mapFraction=1;progress();return blob},error=>{console.warn(error);return null})
  const list=[...document.querySelectorAll('script[type="text/x-run"]')],got=list.map(()=>0),size=list.map(s=>+s.dataset.size||0),total=size.reduce((a,b)=>a+b,0);
  const files=await Promise.all(list.map(async(s,i)=>{const src=s.getAttribute('data-src');if(!src)return null;
    const r=await fetch(src);if(!r.ok)throw Error(src+' is missing ('+r.status+')');
    const rd=r.body.getReader(),parts=[];for(;;){const{done:end,value}=await rd.read();if(end)break;parts.push(value);got[i]=Math.min(size[i],got[i]+value.length);
      progress()}
    return URL.createObjectURL(new Blob(parts,{type:'text/javascript'}))}));
  for(let i=0;i<list.length&&!failed;i++){show(70+5*i/list.length,'Starting game');await new Promise(r=>setTimeout(r));
    const s=document.createElement('script');
    if(files[i]){await new Promise((ok,no)=>{s.onload=ok;s.onerror=()=>no(Error('a game file did not run'));s.src=files[i];document.body.appendChild(s)});URL.revokeObjectURL(files[i])}
    else{s.textContent=list[i].textContent;document.body.appendChild(s)}}
  show(76,'Building the world');
  const start=Date.now(),timer=setInterval(()=>{
    const help=document.getElementById('help'),msg=help?help.textContent:'';
    if(/^Could not load/.test(msg)){clearInterval(timer);fail(msg.slice(16))}
    else if(window.UI&&window.lobbyPrepared){clearInterval(timer);show(100,MAP.available?'Ready':'Foundry ready · Rebirth unavailable');done=true;try{localStorage.setItem('loadingMap','0')}catch(_){}setTimeout(()=>box.remove(),MAP.available?180:1600)}
    else{if(Date.now()-start>180000){clearInterval(timer);fail('the world took over 3 minutes')}}},200);
}catch(e){fail(e.message)}
})();
