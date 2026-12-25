// Loading screen: downloads the game files with a real percentage, runs them in order, then waits for the world.
(async()=>{
const box=document.getElementById('loadbox'),bar=box.querySelector('i'),txt=box.querySelector('p');
let top=0,failed=false,done=false;
const show=(p,t)=>{if(done||failed)return;top=Math.max(top,p);bar.style.width=top+'%';txt.textContent=t+' · '+Math.floor(top)+'%'};
const fail=m=>{if(done||failed)return;failed=true;txt.textContent='Loading failed: '+m+'. Reload to try again.';bar.style.background='#e5484d'};
addEventListener('error',e=>{if(e.message)fail(e.message)});
let note='';
try{if(localStorage.getItem('loadingMap')=='1'&&localStorage.getItem('map')=='rebirth'){localStorage.setItem('map','arena');note=' (Rebirth did not finish last time, opening Arena)'}
  localStorage.setItem('loadingMap',localStorage.getItem('map')=='rebirth'?'1':'0')}catch(_){}
window.LOADBAR=(f,t)=>show(75+f*20,t);
try{
  const list=[...document.querySelectorAll('script[type="text/x-run"]')],got=list.map(()=>0),size=list.map(s=>+s.dataset.size||0),total=size.reduce((a,b)=>a+b,0);
  const files=await Promise.all(list.map(async(s,i)=>{const src=s.getAttribute('data-src');if(!src)return null;
    const r=await fetch(src);if(!r.ok)throw Error(src+' is missing ('+r.status+')');
    const rd=r.body.getReader(),parts=[];for(;;){const{done:end,value}=await rd.read();if(end)break;parts.push(value);got[i]=Math.min(size[i],got[i]+value.length);
      show(70*got.reduce((a,b)=>a+b,0)/total,'Downloading'+note)}
    return URL.createObjectURL(new Blob(parts,{type:'text/javascript'}))}));
  for(let i=0;i<list.length&&!failed;i++){show(70+5*i/list.length,'Starting game');await new Promise(r=>setTimeout(r));
    const s=document.createElement('script');
    if(files[i]){await new Promise((ok,no)=>{s.onload=ok;s.onerror=()=>no(Error('a game file did not run'));s.src=files[i];document.body.appendChild(s)});URL.revokeObjectURL(files[i])}
    else{s.textContent=list[i].textContent;document.body.appendChild(s)}}
  show(76,'Building the world');
  const start=Date.now(),timer=setInterval(()=>{
    const help=document.getElementById('help'),msg=help?help.textContent:'';
    if(/^Could not load/.test(msg)){clearInterval(timer);fail(msg.slice(16))}
    else if(typeof mixer!='undefined'&&mixer){clearInterval(timer);show(100,'Ready');done=true;try{localStorage.setItem('loadingMap','0')}catch(_){}setTimeout(()=>box.remove(),300)}
    else{show(Math.min(99,top+.15),'Building the world');if(Date.now()-start>180000){clearInterval(timer);fail('the world took over 3 minutes')}}},200);
}catch(e){fail(e.message)}
})();
