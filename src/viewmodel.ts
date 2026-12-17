import {Color3,DynamicTexture,Mesh,MeshBuilder,StandardMaterial,TransformNode,type Scene,type UniversalCamera} from '@babylonjs/core';
import {kits,type Inventory} from './equipment';

// First-person equipment uses an independent depth group so nearby walls cannot cut through it.
export function viewmodel(scene:Scene,camera:UniversalCamera){
 const rig=new TransformNode('hands',scene);rig.parent=camera;
 function material(hex:string){
  const m=new StandardMaterial(hex,scene);
  m.diffuseColor=Color3.FromHexString(hex);m.specularColor=new Color3(.23,.23,.23);
  m.emissiveColor=m.diffuseColor.scale(.28);
  return m;
 }
 const rubber=material('#191e22'),steel=material('#515d63'),shell=material('#353e41'),inlay=material('#b88a4c'),glow=material('#000000'),cloth=material('#3d4948');
 const finish=new DynamicTexture('brushed finish',256,scene,true);
 const ctx=finish.getContext();ctx.fillStyle='#b9babc';ctx.fillRect(0,0,256,256);
 for(let i=0;i<1200;i++){
  ctx.fillStyle=i%3?'#1a1b2314':'#ffffff41';
  ctx.fillRect((i*93)%256,(i*17+i*i)%256,3+i%49,1);
 }
 finish.update();steel.diffuseTexture=shell.diffuseTexture=cloth.diffuseTexture=finish;
 function box(m:StandardMaterial,x:number,y:number,z:number,w:number,h:number,l:number,round=0){
  const o=round?MeshBuilder.CreateCylinder('chassis',{diameterTop:w,diameterBottom:h,height:l,tessellation:round},scene):
   MeshBuilder.CreateBox('plate',{width:w,height:h,depth:l},scene);
  if(round)o.rotation.x=Math.PI/2;
  o.material=m;o.position.set(x,y,z);o.isPickable=false;o.renderingGroupId=2;
  pieces.push(o);return o;
 }
 const pieces:Mesh[]=[];
 const serial=material('#e2e7da'),stamp=new DynamicTexture('serial',{width:256,height:64},scene,true);
 serial.diffuseTexture=stamp;
 const gloves=new TransformNode('gloves',scene);gloves.parent=rig;
 const flare=MeshBuilder.CreateSphere('pulse corona',{diameter:.1,segments:8},scene);
 flare.parent=camera;flare.material=glow;flare.isPickable=false;flare.renderingGroupId=2;flare.setEnabled(false);
 let muzzle=0;
 let last=-1,kick=0,aim=0,phase=0,equip=0;
 function build(id:number){
  for(const m of rig.getChildMeshes())m.dispose();
  const {group,shape,color}=kits[id];
  const len=[.24,.32,.46,.39,.52,.36,.28,.35,.42,.34,.49,.41,.26,.38,.43,.45,.54,.33][id],w=[.068,.095,.075,.09,.08,.105][shape];
  shell.diffuseColor=Color3.FromHexString(['#394448','#42504c','#474151'][group]);
  inlay.diffuseColor=Color3.FromHexString(color);glow.emissiveColor=inlay.diffuseColor;
  box(rubber,0,-.045,.06,w*.75,.09,.145);
  box(shell,0,0,len/2,w,w,len,8);
  box(steel,0,0,.005,w*1.04,w*1.1,.022,8);
  box(rubber,0,0,-.01,w*.9,w*.95,.014,8);
  box(glow,0,0,-.019,w*.6,.005,.003);
  box(rubber,0,.035,len*.5,w*.55,.014,len*.86);
  for(let i=0;i<6;i++)box(steel,0,.044,len*.24+i*.016,w*.62,.006,.009);
  for(const s of [-1,1]){
   box(inlay,s*w*.47,.005,len*.46,.007,.023,len*.75);
   for(let j=0;j<5;j++)box(rubber,s*w*.51,.005,.047+j*.019,.006,.028,.009).rotation.x=.26;
   box(steel,s*.024,.055,.032,.009,.035,.024);
   box(glow,s*.024,.074,.032,.006,.005,.01);
   if(group===1)box(steel,s*w*.55,-.024,len*.65,.024,.024,len*.74,8);
   if(group===2)box(inlay,s*w*.63,.014,len*.74,.015,.068,len*.4).rotation.z=s*.28;
  }
  for(let i=0;i<shape+2;i++)box(i%2?steel:rubber,0,0,len-.035+i*.021,w*1.05,w*1.05,.018,10);
  box(glow,0,.052,len-.02,.006,.025,.006);
  if(shape===1||shape===5)box(shell,0,-.069,.145,w*.93,.096,.088);
  if(shape===2||shape===4){
   box(rubber,0,.075,.16,.069,.069,.17,12);
   box(steel,0,.075,.075,.081,.081,.02,12);
   box(glow,0,.075,.063,.055,.055,.004,12);
  }
  muzzle=len+(shape+1)*.021-.035;
  stamp.drawText('FK  /  '+String(id+1).padStart(2,'0')+'   '+kits[id].name,8,45,'bold 28px monospace','#ece4ca','#202628',false);
  for(const s of [-1,1]){
   box(serial,s*w*.555,.002,len*.65,.004,.026,.105);
   box(steel,s*w*.365,-.028,len*.46,.018,.021,len*.72,8);
   box(steel,s*.024,-.095,.053,.006,.078,.038).rotation.x=.17;
   for(let j=0;j<4;j++)box(shell,s*.027,-.072-j*.014,.049,.004,.006,.042).rotation.x=.17;
   for(const z of [.026,len*.81])box(steel,s*w*.54,.008,z,.012,.012,.008,8).rotation.y=Math.PI/2;
  }
  box(rubber,0,-.093,.043,.05,.13,.06).rotation.x=.17;
  const radius=.035+.006*group;
  switch(shape){
   case 0:box(steel,0,-.083,.11,.015,.013,.105).rotation.x=-.5;break;
   case 1:box(steel,0,-.082,.14,.13,.13,.092,16);break;
   case 2:for(const s of [-1,1])box(steel,s*.034,-.04,.34,.015,.014,.23).rotation.y=s*.15;break;
   case 3:box(shell,0,.082,.14,.044,.024,.18);for(const z of [.06,.22])box(steel,0,.06,z,.027,.05,.018);break;
   case 4:box(steel,0,0,len-.05,.12,.08,.105,12);break;
   case 5:for(const s of [-1,1])box(shell,s*.049,0,len-.025,.056,.067,.2,8);break;
  }
  for(const s of [-1,1]){
   if(group===1)box(steel,s*.043,.048,len*.64,radius,.022,len*.39,12);
   if(group===2)for(let j=0;j<3;j++)box(shell,s*.055,.034,.1+j*.05,.01,.067,.029).rotation.x=.36;
   for(let j=0;j<=shape;j++)box(glow,s*w*.42,.028,.034+j*.012,.007,.008,.005);
  }
  function batch(parent:TransformNode){
   for(const mat of new Set(pieces.map(m=>m.material))){
    const merged=Mesh.MergeMeshes(pieces.filter(m=>m.material===mat),true);
    if(merged){merged.parent=parent;merged.material=mat;merged.renderingGroupId=2;merged.isPickable=false;}
   }
   pieces.length=0;
  }
  batch(rig);
  // Cuffs and gloved hands.
  box(cloth,.037,-.145,-.024,.104,.13,.19,10).rotation.x=-.57;
  box(rubber,0,-.083,.049,.105,.087,.134,10);
  box(cloth,-.13,-.138,.065,.09,.13,.32,10).rotation.set(1.23,.69,0);
  box(rubber,-.047,-.053,.183,.092,.109,.126,10);
  for(let i=0;i<4;i++)box(rubber,-.04,-.026,.14+i*.023,.068,.025,.019).rotation.z=.38;
  for(let i=0;i<4;i++){
   box(rubber,-.035,-.106+i*.019,.07,.058,.02,.021,8).rotation.set(.15,1.15,.08);
   box(cloth,-.068,-.04,.136+i*.023,.025,.022,.018,8);
  }
  box(rubber,-.075,-.016,.134,.03,.033,.075,10).rotation.x=1.86;
  batch(gloves);
  last=id;equip=.3;
 }
 rig.setEnabled(false);
 let audio:AudioContext|undefined;
 function audioStart(){
  if(!window.AudioContext)return;
  audio??=new AudioContext();void audio.resume().catch(()=>{});
 }
 function sound(freq:number,duration:number){
  if(audio?.state!=='running')return;
  const tone=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
  tone.type='triangle';tone.frequency.value=freq;
  tone.frequency.exponentialRampToValueAtTime(freq*.22,now+duration);
  gain.gain.value=.12;gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  tone.connect(gain);gain.connect(audio.destination);tone.start();tone.stop(now+duration);
 }
 let loading=false;
 function update(inv:Inventory,dt:number,zoom:boolean,moving:boolean){
  if(last!==inv.index)build(inv.index);
  rig.setEnabled(true);gloves.setEnabled(true);
  flare.setEnabled(kick>.52);
  const width=kick*(.48+inv.kit.shape*.1);
  flare.scaling.set(width,width,width*(1+inv.kit.group*.7));
  if(loading!==!!inv.loading){loading=!!inv.loading;sound(loading?400:900,.1);}
  aim+=(Number(zoom&&!loading)-aim)*Math.min(1,dt*14);
  kick=Math.max(0,kick-dt*7);equip=Math.max(0,equip-dt);
  if(moving)phase+=dt*12;
  const sway=moving ? .006*(1-aim):0;
  const dip=Math.sin(inv.loading/inv.kit.charge*Math.PI);
  rig.position.set(.131-.117*aim+sway*Math.sin(phase),-.121+(inv.kit.zoom>=1.6?-.006:.033)*aim-.1*dip-equip*.38+sway*Math.cos(phase*2),.34-.028*kick+.04*aim);
  rig.rotation.set(-.043*kick+.34*dip,-.105+.094*aim,.51*dip);
  gloves.position.set(-dip*.026,-dip*.039,-dip*.034);
  flare.position.copyFrom(rig.position).addInPlaceFromFloats(Math.sin(rig.rotation.y)*muzzle,.01,muzzle);
  camera.fov=.8/(1+(inv.kit.zoom-1)*aim);
 }
 function preview(id:number,now:number){
  if(last!==id)build(id);
  rig.setEnabled(true);gloves.setEnabled(false);flare.setEnabled(false);camera.fov=.8;aim=kick=0;
  const a=1.57+now*.00068;
  const z=Math.max(.94,1.88/camera.getEngine().getAspectRatio(camera));
  rig.rotation.set(.16,a,-.12);
  rig.position.set(z*.175*camera.getEngine().getAspectRatio(camera)-Math.sin(a)*muzzle*.5,.045,z-Math.cos(a)*muzzle*.5);
 }
 return {update,preview,audioStart,pulse(id:number){kick=1;sound(490+id*39,.14+kits[id].shape*.023);sound(103+id*6,.13+kits[id].group*.08);},
  hide(){flare.setEnabled(false);rig.setEnabled(false);camera.fov=.8;aim=0;kick=0;}};
}
