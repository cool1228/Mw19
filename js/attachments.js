window.Attachments=(()=>{
// slot: [position in gun space, length in metres]
const SLOT={optic:[[-.0034,1.675,.40],.09],muzzle:[[-.0034,1.625,.70],.13],barrel:[[-.0034,1.62,.56],.19],under:[[-.0034,1.56,.53],.1],laser:[[.03,1.625,.55],.08],mag:[[-.0034,1.50,.44],.17],stock:[[-.0034,1.61,.13],.22]};
// id, name, file, stat changes (multipliers; mag is rounds)
const A={
optic:[['rd222','RD222 Red Dot','rd222x1',{ads:1.03,adsZoom:.97}],['rd999','RD999 Red Dot','rd999x1',{ads:1.05,adsSpread:.9}],['rds','Red Dot Sight','red_dot_sightx1',{ads:1.04}],['s187','1P87 Sight','sight1p87_x1_5',{ads:1.08,adsZoom:.72}],['holo','Holographic 1.5x','modern_holographic',{ads:1.09,adsZoom:.72}]],
muzzle:[['sup0','MP5SD Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'MP5SD_0'],['sup1','Ti-RANT45 Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Ti-RANT45_1'],['sup2','Sec9mm Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Sec9mm_2'],['sup3','PBS5 Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'PBS5_3'],['sup4','Socom Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Socom_4'],['sup5','PBS01 Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'PBS01_5'],['sup6','Black45s Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Black45s_6'],['sup7','MG3 Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'MG3_7'],['sup8','INS9mm Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'INS9mm_8'],['sup9','Salvo Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Salvo_9'],['sup10','Cloth Wrapped Suppressor','suppressors_10_pac',{range:1.15,v:.92,ads:1.08,damage:.96},'Cloth Wrapped_10'],['comp','Compensator','compensator',{v:.82,ads:1.04}],['ak','7.62 Muzzle Brake','ak_7_62x39_muzzle_',{h:.75,v:.93,spread:1.06}],['heart','Flash Hider','heart_rifle_flash_',{h:.88}],['hux','HUXWRX Hider','huxwrx_flash_hider',{v:.9,range:1.04}]],
barrel:[['mlok','MLOK Handguard','ar15_stngr_mlok_ha',{spread:.93,ads:.97}],['timber','Timber Creek Handguard','timber_creek_style',{v:.93,ads:1.02}],['quad','10.5" Quad Rail','10_5_quad_rail_fde',{range:1.25,spread:.88,ads:1.1,adsMove:.93}]],
under:[['fore','Vertical Foregrip','foregrip',{v:.88,h:.92,ads:1.06}],['afg','AFG-2 Angled Grip','afg_2_angled_foreg',{ads:.9,h:.93}],['light','Light Grip','light_grip',{ads:.94,adsMove:1.08}],['mgrip','Magpul Grip','magpul_grip',{v:.86,ads:1.05}]],
laser:[['peq','PEQ-15','peq_15',{spread:.7,ads:.97}],['h3lg','H3L-G Laser','pistol_attachment_',{spread:.72}],['sbal','SBAL-PL Laser','laser_sight_sbal_p',{spread:.75}],['perst','PERST-4 Laser','zenitco_perst_4_la',{spread:.65,ads:.96,adsMove:.96}]],
mag:[['drum','X-FAL Drum (60)','308_x_fal_drum',{mag:60,reload:1.45,ads:1.15,adsMove:.85}],['pmag','PMAG 30','magpul_pmag_30',{reload:.85},'AR_Pmag'],['stanag','STANAG 40','stanag_magazine',{mag:40,reload:1.1,ads:1.05,adsMove:.95}]],
stock:[['none','No Stock',null,{ads:.9,v:1.12}],['ubr','UBR Gen2 Stock','magpul_ubr_gen2_st',{v:.85,h:.9,ads:1.08}],['skel','Skeleton Stock','skeletonized_polym',{ads:.88,adsMove:1.1,v:1.08}]]};
const PRE={optic:'optic',muzzle:'muzzle',barrel:'barrel',under:'under',laser:'laser',mag:'mag',stock:'stock'};

const entries=new Map()
for(const [category,options] of Object.entries(A)){
 for(const [id,name,file,effects,node] of options){
   if(entries.has(id))throw Error('Duplicate attachment '+id)
   entries.set(id,{
     id,name,category,effects,node,
     file:file?PRE[category]+'_'+file:null,
     replaces:['mag','barrel','stock'].includes(category),
     weapons:['mag','barrel','stock'].includes(category)?['mp5']:['mp5','sten'],
     length:SLOT[category][1],anchor:SLOT[category][0],
     description:{
       optic:'Replaces the iron sight view',
       muzzle:'Fits over the barrel tip',
       under:'Support hand grip',
       stock:id==='none'?'Removes the shoulder stock':'Replaces the shoulder stock',
       mag:'Replaces the factory magazine',
       laser:'Side rail aiming module',
       barrel:'Replaces the factory handguard'
     }[category]
   })
 }
}
function mesh(scene,option){
 const node=entries.get(option[0]).node
 if(!node)return scene
 const name=THREE.PropertyBinding.sanitizeNodeName(node)
 let part
 scene.traverse(o=>{if(!part&&o.name.startsWith(name))part=o})
 if(!part)throw Error('Missing attachment node '+name)
 return part
}
return {A,SLOT,entries,mesh}
})()
