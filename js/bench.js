// Scoped to the lobby iframe. All content comes from the live Gunsmith draft.
window.WeaponBench=`
<style>
#gsm{--gold:#efc576;--quiet:#9daeb7;--line:#aec4d32e;position:fixed;inset:0;z-index:10000;display:grid;grid-template:clamp(44px,8vh,74px) minmax(0,1fr) auto / minmax(0,1fr) clamp(210px,27vw,400px);background:#090f14!important;color:#f0f4f5;font:clamp(11px,1vw,16px)/1.3 Saira,Arial,sans-serif;letter-spacing:.05em;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);text-transform:uppercase}
#gsm *{box-sizing:border-box}
#gsm button{font:inherit;letter-spacing:.07em;color:inherit;text-transform:uppercase;cursor:pointer;border:0;background:none;text-align:left;transition:background .12s,color .12s}
#gsm button:hover,#gsm button:focus-visible{background:#cdeaff19;color:white;outline:1px solid #b6d6e777;outline-offset:-1px}
#gsm .bar,#gsm .board,#gsm .tray,#gsm .metrics{position:relative;inset:auto;transform:none;height:auto;width:auto;min-height:0;min-width:0;margin:0;overflow:hidden}
#gsm .bar{grid-column:1/3;display:flex;align-items:stretch;border-bottom:1px solid var(--line);background:#0b1116}
#gsm .bar strong{align-self:center;font-size:1.4em;letter-spacing:.13em;padding:0 2vw;border-left:1px solid var(--line)}
#gsm .bar button{padding:0 1.65vw;font-weight:600}
#gsm .bar button.on{color:var(--gold);box-shadow:inset 0 -2px var(--gold)}
#gsm .bar .reset{margin-left:auto;color:#c5cdd0}
#gsm .bar .save{background:var(--gold);color:#181912;font-weight:800}
#gsm .board{display:grid;grid-template-rows:auto auto minmax(0,1fr) auto;padding:2vh 2.5vw;background:radial-gradient(ellipse at 54% 51%,#465561,#1c2932 53%,#0c141b 98%)!important}
#gsm .board:before{content:'';position:absolute;inset:0;pointer-events:none;opacity:.16;background-image:linear-gradient(#b4dafa35 1px,transparent 1px),linear-gradient(90deg,#b4dafa35 1px,transparent 1px);background-size:48px 48px;mask-image:linear-gradient(135deg,#000,transparent 55%,#000)}
#gsm .idline{display:flex;align-items:center;gap:1.2em;position:relative;margin-bottom:1.8vh}
#gsm .idline strong{font-size:clamp(23px,3.6vw,58px);line-height:1.05;letter-spacing:.01em;font-weight:800}
#gsm .idline small,#gsm .count,#gsm .tray small{display:block;font-size:.86em;color:var(--quiet);letter-spacing:.09em}
#gsm .count{margin-left:auto;text-align:right;color:var(--gold)}
#gsm .count b{display:block;margin-top:4px;letter-spacing:.18em}
#gsm .row{display:flex;justify-content:space-around;gap:1vw;position:relative;z-index:1}
#gsm .node{position:relative;flex:1;max-width:23%;background:#0b141cc4;border-top:1px solid #a6bbc099;min-height:45px;padding:.65em .8em;display:grid;grid-template-columns:auto 1fr;gap:0 .6em;align-items:center}
#gsm .node:after{content:'';position:absolute;top:100%;height:clamp(9px,4vh,48px);left:50%;border-left:1px solid #d2e3ee66}
#gsm .lower .node:after{top:auto;bottom:100%}
#gsm .node em{grid-row:1/3;color:var(--quiet);font:normal 1.5em Arial}
#gsm .node small{font-size:.8em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:0;color:var(--quiet);text-transform:none}
#gsm .node.set{border-color:var(--gold)}
#gsm .node.set em,#gsm .node.set small{color:var(--gold)}
#gsm .node.on{background:#e7c381;color:#10191c;border-color:#fff1cd}
#gsm .node.on em,#gsm .node.on small{color:#192127}
#gsm .stage{position:relative;min-height:0}
#gsm .stage canvas{position:absolute;inset:0;width:100%;height:100%;background:transparent!important;touch-action:none;cursor:grab;filter:drop-shadow(0 14px 10px #0006)}
#gsm .stage canvas:active{cursor:grabbing}
#gsm .fit{position:absolute;bottom:2px;right:0;display:flex;flex-wrap:wrap;justify-content:flex-end}
#gsm .fit button{padding:.55em .8em;background:#080e14c9;font-size:.86em}
#gsm .tray{display:flex;flex-direction:column;background:#10181f;border-left:1px solid var(--line);grid-column:2;grid-row:2/4}
#gsm .tray .heading{padding:1.4em 1.3em;border-bottom:1px solid var(--line);font-weight:700;font-size:1.17em;letter-spacing:.1em}
#gsm .heading small{font-weight:400;font-size:.68em;margin-top:.5em;color:var(--gold)}
#gsm .tray aside{display:block;position:static;margin:0;padding:0;height:auto;width:100%;min-height:0;overflow:auto;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:#52616b transparent}
#gsm aside button{display:grid;grid-template-columns:29% minmax(0,1fr);align-items:center;gap:.85em;text-align:left;width:100%;padding:1em;min-height:4.3em;border-bottom:1px solid var(--line);font-weight:600}
#gsm aside button.on{box-shadow:inset 3px 0 var(--gold);background:#efc57615;color:var(--gold)}
#gsm aside img{width:100%;height:3.6em;object-fit:contain;filter:brightness(1.32)}
#gsm aside img:not([src]){visibility:hidden}
#gsm aside small{font-size:.86em;font-weight:400;text-transform:none;letter-spacing:0;margin:.24em 0}
#gsm i{display:inline-block;font:normal .83em Saira,Arial;text-transform:none;letter-spacing:0;margin-right:.6em}
#gsm .up{color:#80d8b0}#gsm .dn{color:#ff9482}
#gsm .metrics{display:grid;grid-template-columns:repeat(5,1fr);padding:1.6vh 2.5vw 2vh;gap:1.8vw;border-top:1px solid var(--line);background:#0b1218}
#gsm .metrics span{display:block;color:var(--quiet);font-size:.84em}
#gsm .metrics b{font-size:1.34em;margin-right:.45em}
#gsm .metrics u{display:block;position:relative;height:3px;background:#303b43;margin-top:4px}
#gsm .metrics u i{display:block;background:#c0cdd4;height:100%}
#gsm .metrics u:after{content:'';position:absolute;top:-2px;height:7px;left:50%;border-left:1px solid var(--gold)}
#gsm output:not(:empty){position:absolute;bottom:0;left:0;padding:8px;color:#ffcf95;background:#10171b}
@media(max-height:510px),(max-width:850px){
#gsm{font-size:10px;grid-template-columns:1fr max(195px,27vw);grid-template-rows:40px minmax(0,1fr) auto}
#gsm .board{padding:1.5vh 2vw}#gsm .node{padding:4px;min-height:38px;max-width:25%;gap:0 4px}
#gsm .node em{font-size:1.15em}#gsm .node small{font-size:9px}#gsm .tray .heading{padding:9px}
#gsm aside button{padding:7px;min-height:44px}#gsm .metrics{padding:7px 2vw 9px}
#gsm .idline{margin-bottom:1.4vh}#gsm .idline strong{font-size:22px}
#gsm .bar strong{font-size:12px}#gsm .metrics span{font-size:9px}
}
@media(max-width:690px){#gsm .bar strong,#gsm .node em{display:none}#gsm .node{display:block;overflow:hidden}#gsm .node small{display:block}#gsm .count{font-size:8px}}
</style>
<div class="bar"><button data-k="x">‹ Back</button><strong>Gunsmith</strong><button data-k="s:primary">Weapon</button><button data-k="s:camo">Finish</button><button class="reset" data-k="reset">Reset build</button><button class="save" data-k="save">Save loadout</button></div>
<div class="board"><div class="idline"></div><div class="row upper"></div><div class="stage"><canvas></canvas><div class="fit"></div><output role="status"></output></div><div class="row lower"></div></div>
<div class="tray"><div class="heading"></div><aside></aside></div><div class="metrics"></div>`
