import {Color3,Mesh,MeshBuilder,PBRMaterial,TransformNode,type Scene} from '@babylonjs/core';

// Model space is in metres, with the origin inside the firing hand and +Z down the barrel.
export function rangeWeapon(scene:Scene,long:boolean){
 const root=new TransformNode(long?'Carbine':'Sidearm',scene);
 function finish(name:string,hex:string,metallic:number,roughness:number){
  const m=new PBRMaterial(name,scene);
  m.albedoColor=Color3.FromHexString(hex).toLinearSpace();
  m.metallic=metallic;m.roughness=roughness;return m;
 }
 const steel=finish('Parkerized steel','#4d555b',.78,.39),grip=finish('Grip','#242324',.08,.78);
 const black=finish('Oxide','#16191b',.52,.55),frame=finish('Receiver',long?'#978364':'#4a5348',.27,.59);
 const lens=finish('Coated glass','#427278',.56,.12);
 const pieces:Mesh[]=[];
 function part(m:PBRMaterial,x:number,y:number,z:number,w:number,h:number,l:number,round=false){
  const o=round?MeshBuilder.CreateCylinder('tube',{diameter:w,height:l,tessellation:24},scene):
   MeshBuilder.CreateBox('frame',{width:w,height:h,depth:l},scene);
  if(round)o.rotation.x=Math.PI/2;
  o.material=m;o.position.set(x,y,z);pieces.push(o);return o;
 }
 part(grip,0,-.009,0,.036,.121,.052).rotation.x=.21;
 part(black,0,-.067,-.013,.04,.009,.059).rotation.x=.12;
 for(let i=0;i<8;i++)part(black,0,-.05+i*.011,-.01+i*.0023,.038,.004,.053);
 part(black,0,.005,.057,.012,.006,.068);
 part(black,0,.022,.087,.012,.038,.006);
 part(steel,0,.026,.047,.009,.029,.008).rotation.x=-.33;
 if(long){
  part(frame,0,.064,.064,.058,.069,.237);
  part(black,0,.035,.127,.05,.05,.078);
  part(grip,0,-.047,.14,.04,.156,.071).rotation.x=-.16;
  for(let i=0;i<5;i++)part(black,0,-.114+i*.024,.15-i*.004,.042,.005,.074).rotation.x=-.16;
  part(black,0,.078,-.14,.038,0,.206,true);
  part(frame,0,.066,-.207,.049,.054,.109);
  part(grip,0,.027,-.259,.049,.134,.026).rotation.x=.08;
  part(frame,0,.014,-.21,.036,.023,.117).rotation.x=-.65;
  part(steel,0,.071,.328,.024,0,.35,true);
  part(black,0,.071,.494,.033,0,.059,true);
  part(frame,0,.073,.28,.052,.061,.23);
  for(const s of [-1,1]){
   part(black,s*.029,.08,.079,.003,.018,.114);
   part(steel,s*.031,.08,.04,.012,.008,.02);
   for(let i=0;i<11;i++)part(black,s*.026,.072,.189+i*.018,.003,.026,.009).rotation.x=-.34;
  }
  part(black,0,.105,.168,.032,.01,.45);
  for(let i=0;i<35;i++)part(steel,0,.114,-.048+i*.0128,.038,.009,.008);
  part(black,0,.13,.039,.042,.03,.065);
  part(black,0,.163,.039,.063,0,.1,true);
  part(lens,0,.163,.04,.05,0,.101,true);
  for(const z of [-.01,.089])part(steel,0,.163,z,.067,0,.009,true);
 }else{
  part(frame,0,.042,.059,.036,.026,.185);
  part(steel,0,.072,.06,.037,.037,.202);
  part(black,0,.068,.162,.018,0,.009,true);
  part(black,0,.094,.145,.005,.01,.009);
  for(const s of [-1,1]){
   part(black,s*.011,.094,-.022,.009,.01,.015);
   for(let i=0;i<8;i++)part(black,s*.0188,.07,-.031+i*.005,.002,.029,.0025).rotation.x=.25;
  }
  part(black,0,.089,.062,.026,.005,.049);
  part(black,0,.026,.127,.028,.009,.052);
 }
 const merged=Mesh.MergeMeshes(pieces,true,true,undefined,false,true)!;
 merged.parent=root;
 return root;
}
