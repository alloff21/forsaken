import {Color3,DynamicTexture,Mesh,MeshBuilder,StandardMaterial,TransformNode,type Scene,type UniversalCamera} from '@babylonjs/core';
import {kits,type Inventory} from './equipment';

// First-person equipment uses an independent depth group so nearby walls cannot cut through it.
export function viewmodel(scene:Scene,camera:UniversalCamera){
 const rig=new TransformNode('hands',scene);rig.parent=camera;
 function material(hex:string){
  const m=new StandardMaterial(hex,scene);
  m.diffuseColor=Color3.FromHexString(hex);m.specularColor=new Color3(.23,.23,.23);
  return m;
 }
 const rubber=material('#191e22'),steel=material('#515d63'),shell=material('#353e41'),inlay=material('#b88a4c'),glow=material('#000000'),cloth=material('#3d4948');
 const finish=new DynamicTexture('brushed finish',256,scene,true);
 const ctx=finish.getContext();ctx.fillStyle='#b9babc';ctx.fillRect(0,0,256,256);
 for(let i=0;i<1200;i++){
  ctx.fillStyle=i%3?'#1a1b2314':'#ffffff41';
  ctx.fillRect((i*93)%256,(i*17+i*i)%256,3+i%49,1);
 }
 finish.update();steel.diffuseTexture=shell.diffuseTexture=finish;
 function box(m:StandardMaterial,x:number,y:number,z:number,w:number,h:number,l:number,round=0){
  const o=round?MeshBuilder.CreateCylinder('chassis',{diameterTop:w,diameterBottom:h,height:l,tessellation:round},scene):
   MeshBuilder.CreateBox('plate',{width:w,height:h,depth:l},scene);
  if(round)o.rotation.x=Math.PI/2;
  o.material=m;o.position.set(x,y,z);o.isPickable=false;o.renderingGroupId=2;
  pieces.push(o);return o;
 }
 const pieces:Mesh[]=[];
 let last=-1,kick=0,aim=0,phase=0,equip=0;
 function build(id:number){
  for(const m of rig.getChildMeshes())m.dispose();
  const {group,shape,color}=kits[id];
  const len=[.24,.32,.46,.39,.52,.36][shape],w=[.068,.095,.075,.09,.08,.105][shape];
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
  // Cuffs and gloved hands.
  box(cloth,.037,-.145,-.024,.104,.13,.19,10).rotation.x=-.57;
  box(rubber,0,-.083,.049,.105,.087,.134,10);
  box(cloth,-.13,-.138,.065,.09,.13,.32,10).rotation.set(1.23,.69,0);
  box(rubber,-.047,-.053,.183,.092,.109,.126,10);
  for(let i=0;i<4;i++)box(rubber,-.04,-.026,.14+i*.023,.068,.025,.019).rotation.z=.38;
  // Batch the rigid assembly by material once on each selection.
  for(const mat of [steel,rubber,shell,inlay,glow,cloth]){
   const batch=Mesh.MergeMeshes(pieces.filter(m=>m.material===mat),true);
   if(batch){
    batch.parent=rig;batch.material=mat;batch.renderingGroupId=2;batch.isPickable=false;
   }
  }
  pieces.length=0;last=id;equip=.3;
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
  rig.setEnabled(true);
  if(loading!==!!inv.loading){loading=!!inv.loading;sound(loading?400:900,.1);}
  aim+=(Number(zoom&&!loading)-aim)*Math.min(1,dt*14);
  kick=Math.max(0,kick-dt*7);equip=Math.max(0,equip-dt);
  if(moving)phase+=dt*12;
  const sway=moving ? .006*(1-aim):0;
  const dip=Math.sin(inv.loading/inv.kit.charge*Math.PI);
  rig.position.set(.131-.117*aim+sway*Math.sin(phase),-.121+(inv.kit.zoom>=1.6?-.006:.033)*aim-.1*dip-equip*.38+sway*Math.cos(phase*2),.34-.028*kick+.04*aim);
  rig.rotation.set(-.043*kick+.34*dip,-.105+.094*aim,.51*dip);
  camera.fov=.8/(1+(inv.kit.zoom-1)*aim);
 }
 return {update,audioStart,pulse(id:number){kick=1;sound(490+id*39,.18);},
  hide(){rig.setEnabled(false);camera.fov=.8;aim=0;kick=0;}};
}
