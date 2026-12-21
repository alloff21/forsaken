import {falling} from './fall';
import {uniforms} from './uniform';
import {factoryGrid,navigate} from './navigation';
import {Ray,Vector3,Color3,DynamicTexture,MeshBuilder,Scene,ShadowGenerator,StandardMaterial,TransformNode} from '@babylonjs/core';
import {createTraffic,type SessionConfig} from './session';

export interface Figure {
 root:TransformNode;
 reset(team:string):void;
 follow(position:Vector3,yaw:number,low:number,lean:number,grounded:boolean):void;
 collapse(dt:number):void;
 update(bot:Traffic['bots'][number],dt?:number):void;
}
type Traffic=ReturnType<typeof createTraffic>;
export function createPatrol(scene:Scene,shadows:ShadowGenerator,custom?:(index:number,team:string)=>Figure){
 function fabric(name:string,color:string){
  const m=new StandardMaterial(name,scene);
  m.diffuseColor=Color3.FromHexString(color);
  m.specularColor=new Color3(.07,.07,.07);
  return m;
 }
 const tailor=custom?null:uniforms(scene,shadows);
 // Custom road shader does not sample the dynamic shadow map.
 const falloff=new DynamicTexture('boot contact',64,scene,false);
 const ctx=falloff.getContext();
 const gradient=ctx.createRadialGradient(32,32,0,32,32,32);
 gradient.addColorStop(0,'rgba(0,0,0,.62)');
 gradient.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);falloff.update();falloff.hasAlpha=true;
 const shade=fabric('patrol contact','#000000');
 shade.disableLighting=true;shade.diffuseTexture=falloff;shade.useAlphaFromDiffuseTexture=true;
 function figure(index:number){
  const root=new TransformNode('patrol '+index,scene);
  const contact=MeshBuilder.CreateGround('footprint',{width:.88,height:1.08},scene);
  contact.material=shade;contact.parent=root;contact.position.y=.012;contact.isPickable=false;
  function joint(parent:TransformNode,x:number,y:number,z=0){
   const pivot=new TransformNode('joint',scene);
   pivot.parent=parent;pivot.position.set(x,y,z);
   return pivot;
  }
  const suit=tailor!(index);
  const trunk=joint(root,0,.91);
  const neck=suit.torso(trunk);
  trunk.scaling.x=[1,.94,1.08,.97,1.04][index%5];
  let gait=0,clock=index,forward=1,lateral=0,air=0;
  const limbs=[-1,1].map(side=>{
   const hip=joint(trunk,side*.102,0);
   const knee=joint(hip,0,-.415);
   const shoulder=joint(trunk,side*.232,.505);
   const elbow=joint(shoulder,0,-.306);
   suit.limb(side,hip,knee,shoulder,elbow);
   return {side,hip,knee,shoulder,elbow};
  });
  let duck=0;
  function stance(low:number,motion:number,stride:number,run:boolean,engaged=false){
   duck=low;
   const swing=motion*Math.sin(stride);
   trunk.position.y=.91-.024*swing*swing-.415*duck+.006*Math.sin(clock*2.6)*(1-motion);
   neck.rotation.y=-trunk.rotation.y+.21*(1-motion)*Math.sin(clock*1.6)*Number(!engaged);
   neck.rotation.x=-.14*duck+.04*Math.cos(clock*2.3);
   trunk.rotation.x=.22*duck+(run ? .13:.025)*motion;
   trunk.rotation.y=.095*motion*Math.cos(stride);
   trunk.position.z=-.12*duck;
   for(const {side,hip,knee,shoulder,elbow} of limbs){
    const lift=Math.max(0,side*Math.cos(stride))*motion;
    hip.rotation.x=-(run ? .65:.42)*side*swing*forward-.36*lift-1.28*duck;
    hip.rotation.z=side*(.04+swing*lateral*.44);
    hip.rotation.x-=air*(.37+side*.21);
    knee.rotation.x=air*.61+.045+(run?1.12:.72)*lift+2.03*duck;
    const ready=engaged||side===1;
    shoulder.rotation.x=ready ? -.38+.12*swing-.18*duck:.35*side*swing-.16;
    shoulder.rotation.z=ready?-.1*side:side*.09;
    elbow.rotation.y=ready?-.33*side:0;
    elbow.rotation.x=engaged?-1.46:ready?-1.03:run?-1.24:-.7;
   }
  }
  const meshes=root.getChildMeshes();
  let fall:ReturnType<typeof falling>|null=null;
  root.setEnabled(false);
  return {
   root,
   reset(team:string){
    fall=null;trunk.rotationQuaternion=null;contact.position.x=0;air=gait=lateral=0;forward=1;
    for(const mesh of meshes)mesh.isVisible=index!==0;
    trunk.rotation.setAll(0);trunk.position.set(0,.91,0);
    contact.position.z=0;contact.scaling.z=1;
    for(const {hip,knee,shoulder,elbow} of limbs){
     for(const joint of [hip,knee,shoulder,elbow])joint.rotationQuaternion=null;
     hip.rotation.setAll(0);knee.rotation.setAll(0);shoulder.rotation.setAll(0);
    }
    stance(0,0,0,false);
    suit.dress(team);
   },
   follow(position:Vector3,yaw:number,low:number,lean:number,grounded:boolean){
    air=grounded?0:1;
    stance(low,0,0,false);trunk.rotation.z=-lean*.23;
    root.position.copyFrom(position).y-=.85;
    root.rotation.y=yaw;
   },
   collapse(dt:number){
    if(!fall){
     for(const mesh of meshes)mesh.isVisible=true;
     fall=falling(scene,root,trunk,limbs,index+Math.floor(clock*10));
     contact.scaling.z=2;
    }
    fall(dt);
    contact.position.x=trunk.position.x;contact.position.z=trunk.position.z;
   },
   update(bot:Traffic['bots'][number],dt=0){

    if(!bot.member.hp)return;
    const {x,z,yaw,travel}=bot.pose;
    root.position.set(x,bot.ground+bot.lift+(Math.min(Math.abs(x),Math.abs(z))<6.5 ? .05:.02),z);
    const facing=bot.facing??yaw,delta=facing-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(dt?Math.min(1,dt*14):1);
    air=Math.min(1,bot.lift*3);
    const low=bot.target>=0&&!bot.walking&&index%2===0?1:bot.landing*.34;
    const blend=Math.min(1,dt*10);
    clock+=dt;gait+=(Number(bot.walking)-gait)*blend;
    forward+=(Math.cos(yaw-root.rotation.y)-forward)*blend;
    lateral+=(Math.sin(yaw-root.rotation.y)-lateral)*blend;
    stance(duck+(low-duck)*Math.min(1,dt*7),gait,travel*3.77+index,bot.running,bot.target>=0);
    neck.rotation.y+=Math.max(-.55,Math.min(.55,Math.sin(delta)*.65));
   }
  };
 }
 // Index zero is the first-person model, hidden while alive.
 const actors:Figure[]=[];
 let grid:ReturnType<typeof factoryGrid>|undefined;
 // Some interior collision boxes are created after their glTF assets load.
 scene.onNewMeshAddedObservable.add(mesh=>{
  if(grid&&mesh.name==='prop collision'){
   mesh.computeWorldMatrix(true);
   grid.add(mesh.getBoundingInfo().boundingBox);
  }
 });
 function start(config:SessionConfig|null){

  const traffic=config?createTraffic(config):null;
  if(traffic)for(const [i,p] of traffic.players.entries()){
   if(custom){
    actors[i]?.root.setEnabled(false);
    actors[i]=custom(i,p.team);
   }else actors[i]??=figure(i);
  }
  for(const [i,actor] of actors.entries()){
   actor.root.setEnabled(!!traffic?.players[i]);
   if(!traffic?.players[i])continue;
   actor.reset(traffic.players[i].team);
   if(i)actor.update(traffic.bots[i-1]);
  }
  if(traffic&&config){
   const bounds=scene.meshes.filter(m=>m.checkCollisions).map(m=>{
    m.computeWorldMatrix(true);
    return m.getBoundingInfo().boundingBox;
   });
   grid=factoryGrid(bounds);
   traffic.advance=navigate(traffic,config,grid);
  }
  return traffic;
 }
 return {start,update(traffic:Traffic,position:Vector3,yaw:number,dt:number,low:number,lean:number,grounded=true){
  if(traffic.players[0].hp)actors[0].follow(position,yaw,low,lean,grounded);
  for(const bot of traffic.bots)actors[bot.index].update(bot,dt);
 },falls(traffic:Traffic,dt:number){
  for(const [i,p] of traffic.players.entries())if(!p.hp)actors[i].collapse(dt);
 }};
}
