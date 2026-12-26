// Warzone-style loadout picker, added on top of the lobby page
window.ARMORY=w=>{window.SFX=window.SFX||SFX;const d=w.document,css=d.createElement('style');
css.textContent=`.card.ok{opacity:1!important;cursor:pointer;filter:none!important}.card.ok::before,.card.ok::after,.card.ok svg.lock{display:none!important}
.mid div.card.ok{opacity:1!important}.mid div.card.ok>.ic:last-child{display:none!important}
.mid div.card.ok{border-color:#8a93a0}.mid div.card.ok small{color:#fff}
#arm{position:fixed;inset:0;z-index:9999;background:#07090cf5;color:#fff;display:flex;flex-direction:column;font-family:inherit;padding:env(safe-area-inset-top) env(safe-area-inset-right) 8px env(safe-area-inset-left)}
#arm h2{margin:0;padding:10px 16px;border-bottom:1px solid #333;font-size:18px;letter-spacing:2px;display:flex;justify-content:space-between}
#arm .b{display:flex;flex:1;min-height:0;gap:12px;padding:10px 16px}#arm .l{width:36%;overflow:auto}#arm .r{flex:1;text-align:center;overflow:auto}
#arm button{font:inherit;color:#fff;background:#151a21;border:1px solid #39414d;padding:10px 14px}#arm .l button{display:block;width:100%;text-align:left;margin-bottom:6px}
#arm button.on{border-color:#ffc23d;background:#2a2410}#arm .r svg{width:80%;max-height:42vh;height:auto}
#arm .s{display:flex;gap:10px;align-items:center;max-width:380px;margin:5px auto;font-size:12px}#arm .s span{width:80px;text-align:left}#arm .s i{flex:1;height:6px;background:#333}#arm .s b{display:block;height:100%;background:#ddd}`;
css.textContent+=`
#page .mid .card.ok{background:#101920eb;border:0;border-left:2px solid #cba561;text-align:left;padding:12px}
#page .mid .card.ok b{font-size:clamp(12px,2vw,21px);letter-spacing:1px}
#page .mid .card.ok small{color:#c9b582;text-transform:uppercase}
#page .lo [data-l]{border-radius:0;letter-spacing:1px}
#page .lo .sel{box-shadow:inset 3px 0 #e3bb69}`
d.head.appendChild(css);
const mark=()=>d.querySelectorAll('.card').forEach(c=>{if(/^\s*(Primary weapon|Lethal|Tactical)/i.test(c.textContent)&&!c.classList.contains('ok'))c.classList.add('ok')});
new w.MutationObserver(mark).observe(d.body,{childList:true,subtree:true});mark();
// real-model renders in place of the silhouettes
const pics=()=>{if(w.__off||d.querySelector("#gsm"))return;for(const c of d.querySelectorAll('.card')){const t=c.textContent.trim(),g=/^Primary weapon/i.test(t),op=/^(Operator|Royal)/i.test(t);if(/^Secondary weapon/i.test(t)&&window.GS){
    const detail=c.querySelector('small')
    const secondary=GS.gun==='sten'?'MP5':'Sten Mk II'
    if(detail&&detail.textContent!==secondary+' · Swap in match'){
      detail.textContent=secondary+' · Swap in match'
      c.style.opacity='1'
      c.querySelectorAll('svg').forEach(icon=>icon.remove())
    }
  }
  if(!g&&!op)continue;
  if(g&&window.GS){
    const title=c.querySelector('b'),name=WEAPONS.mp5.name+' · '+SKINS[GS.skin].name
    if(title&&title.textContent!==name)title.textContent=name
  }
  const box=c.querySelector('.sil')||c;if(box.querySelector('img.gs'))continue;const u=window.GS&&(g?GS.gunShot():GS.opShot());if(!u)continue;
  if(box!==c)box.innerHTML='';const i=d.createElement('img');i.className='gs';i.src=u;i.style.cssText='width:100%;max-height:90px;object-fit:contain';box.appendChild(i)}};
w.setInterval(pics,700);
// the lobby's own gunsmith slot buttons open the real attachment list
const SLOTS={Muzzle:'muzzle',Barrel:'barrel',Laser:'laser',Optic:'optic',Stock:'stock',Underbarrel:'under',Ammunition:'mag'};
d.addEventListener('click',e=>{if(e.target.closest('[data-w="Gunsmith"]')){e.preventDefault();e.stopPropagation();return GS.open(d,null,'optic')}
const p=e.target.closest&&e.target.closest('[data-slot]'),s=p&&SLOTS[p.dataset.slot];if(!s||!window.GS)return;e.stopPropagation();e.preventDefault();GS.open(d,null,s)},true);
function open(kind){
  if(kind==='Primary weapon')return GS.open(d)
  d.querySelector('#arm')?.remove()
  const o=d.createElement('div')
  o.id='arm'
  o.innerHTML=`<h2>${kind}<button>Back</button></h2><div class="b"><div class="r">${kind==='Lethal'?'<h3>Throwing Knife</h3><p>Fast silent throw. Pick it back up after it lands.</p>':'<h3>Stim</h3><p>Heals you and gives a short speed boost. 2 per life.</p>'}</div></div>`
  d.body.appendChild(o)
  o.querySelector('button').onclick=()=>o.remove()
}
d.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('.card.ok');if(!c)return;e.stopPropagation();e.preventDefault();
  open(/Lethal/i.test(c.textContent)?'Lethal':/Tactical/i.test(c.textContent)?'Tactical':'Primary weapon')},true)};
