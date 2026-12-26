(()=>{
const css=document.createElement('style');css.textContent=`#ammo,#bar,#info,#stimhud,#knifehud{visibility:hidden!important}
#mh{position:fixed;pointer-events:none;z-index:15;color:#eef0f1;font:600 11px Saira,system-ui,sans-serif;text-shadow:0 1px 2px #000;display:none;inset:0;letter-spacing:1px}
#mh>div{position:absolute;background:linear-gradient(90deg,#0000,#0008);padding:4px 10px}
#mh .w{right:calc(12px + env(safe-area-inset-right,0px));top:8px;text-align:right;min-width:150px}#mh .w b{font-size:26px}#mh .w b.low{color:#e8715f}#mh .w img{display:block;height:30px;margin-left:auto}
#mh .hp{left:50%;transform:translateX(-50%);bottom:8px;width:180px;background:none}#mh .hp u{display:block;height:4px;background:#0007}#mh .hp i{display:block;height:4px;background:#e8eaec}
#mh .eq{right:calc(176px + env(safe-area-inset-right,0px));top:8px}`;document.head.appendChild(css);
const h=document.createElement('div');h.id='mh';h.innerHTML='<div class="w"><img alt=""><span></span><br><b></b> <small></small></div><div class="eq"></div><div class="hp"><span></span><u><i></i></u></div>';document.body.appendChild(h);
h.insertAdjacentHTML('beforeend','<button id="swp" style="position:absolute;right:calc(176px + env(safe-area-inset-right,0px));top:54px;pointer-events:auto;font:inherit;color:inherit;background:#0009;border:1px solid #ffffff44;padding:8px 14px">⇄ SWAP</button>');
const go=()=>window.GS&&GS.swap().then(()=>pic='');h.querySelector('#swp').addEventListener('pointerdown',e=>{e.stopPropagation();go()});addEventListener('keydown',e=>{if(!e.repeat&&e.code=='Digit2'&&window.UI&&UI.mode=='game')go()});
const q=s=>h.querySelector(s),t=id=>document.getElementById(id)?.textContent||'';let pic='';
setInterval(()=>{const on=window.UI&&UI.mode=='game';h.style.display=on?'block':'none';if(!on){pic='';return}
  const [am,wp='']=t('ammo').split('|').map(x=>x.trim()),[cur,res='']=am.split('/').map(x=>x.trim());
  if(!pic&&window.GS){pic=GS.gunShot();q('img').src=pic}
  q('.w span').textContent=wp.toUpperCase();const b=q('.w b');b.textContent=cur;b.className=+cur<=8?'low':'';q('.w small').textContent=res;
  const stim=t('stimhud'),hp=+(stim.match(/HP (\d+)/)||[0,100])[1];q('.hp span').textContent='HEALTH '+hp;q('.hp i').style.width=hp+'%';
  q('.eq').innerHTML='STIM '+((stim.match(/×(\d+)/)||[])[1]??'–')+'<br>KNIFE '+((t('knifehud').match(/×(\d+)/)||[])[1]??'–')},150)})();
