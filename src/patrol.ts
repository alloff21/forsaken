import {uniforms} from './uniform';
import {factoryGrid,navigate} from './navigation';
import {Ray,Vector3,Color3,DynamicTexture,MeshBuilder,Scene,ShadowGenerator,StandardMaterial,TransformNode} from '@babylonjs/core';
import {createTraffic,type SessionConfig} from './session';

type Traffic=ReturnType<typeof createTraffic>;
export function createPatrol(scene:Scene,shadows:ShadowGenerator){
 function fabric(name:string,color:string){
  const m=new StandardMaterial(name,scene);
  m.diffuseColor=Color3.FromHexString(color);
  m.specularColor=new Color3(.07,.07,.07);
  return m;
 }
 const tailor=uniforms(scene,shadows);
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
  const suit=tailor(index);
  const trunk=joint(root,0,.91);
  suit.torso(trunk);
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
   trunk.position.y=.91-.024*swing*swing-.415*duck;
   trunk.rotation.x=.22*duck+(run ? .13:.025)*motion;
   trunk.rotation.y=.095*motion*Math.cos(stride);
   trunk.position.z=-.12*duck;
   for(const {side,hip,knee,shoulder,elbow} of limbs){
    const lift=Math.max(0,side*Math.cos(stride))*motion;
    hip.rotation.x=-(run ? .65:.42)*side*swing-.36*lift-1.28*duck;
    knee.rotation.x=.045+(run?1.12:.72)*lift+2.03*duck;
    const ready=engaged||side===1;
    shoulder.rotation.x=ready ? -.38+.12*swing-.18*duck:.35*side*swing-.16;
    shoulder.rotation.z=ready?-.1*side:side*.09;
    elbow.rotation.y=ready?-.33*side:0;
    elbow.rotation.x=engaged?-1.46:ready?-1.03:run?-1.24:-.7;
   }
  }
  const meshes=root.getChildMeshes();
  let fall:number|null=null,drop=0;
  root.setEnabled(false);
  return {
   root,
   reset(team:string){
    fall=null;drop=0;
    for(const mesh of meshes)mesh.isVisible=index!==0;
    trunk.rotation.setAll(0);trunk.position.set(0,.91,0);
    contact.position.z=0;contact.scaling.z=1;
    for(const {hip,knee,shoulder} of limbs){
     hip.rotation.setAll(0);knee.rotation.setAll(0);shoulder.rotation.setAll(0);
    }
    stance(0,0,0,false);
    suit.dress(team);
   },
   follow(position:Vector3,yaw:number,low:number,lean:number){
    stance(low,0,0,false);trunk.rotation.z=-lean*.23;
    root.position.copyFrom(position).y-=.85;
    root.rotation.y=yaw;
   },
   collapse(dt:number){
    if(fall===null){
     fall=0;
     if(!index){
      const floor=scene.pickWithRay(new Ray(root.position.add(Vector3.Up().scale(.85)),Vector3.Down(),5),m=>m.checkCollisions);
      if(floor?.pickedPoint)drop=Math.max(0,root.position.y-floor.pickedPoint.y);
      for(const mesh of meshes)mesh.isVisible=true;
     }
    }
    if(fall>=1)return;
    const previous=fall;
    fall=Math.min(1,fall+dt/.84);
    root.position.y-=drop*(fall*fall-previous*previous);
    // Fold the knees first, then settle the hips and shoulders on the ground.
    const t=fall*fall*(3-2*fall);
    const bend=Math.sin(Math.PI*t);
    const lean=t*Math.PI/2;
    trunk.position.set(0,.19+(.72-.415*duck)*Math.cos(lean)-.1*bend,-.79*Math.sin(lean));
    trunk.rotation.set(-lean,0,0);
    contact.position.z=trunk.position.z;
    contact.scaling.z=1+1.4*t;
    for(const {side,hip,knee,shoulder,elbow} of limbs){
     hip.rotation.set(-.58*bend-.11*t,0,side*.15*t);
     knee.rotation.x=.92*bend+.17*t;
     elbow.rotation.x=-.19*t;elbow.rotation.y=0;
     shoulder.rotation.set(.08*t,0,side*(.66+.08*side)*t);
    }
   },
   update(bot:Traffic['bots'][number],dt=0){

    if(!bot.member.hp)return;
    const {x,z,yaw,travel}=bot.pose;
    root.position.set(x,bot.ground+(Math.min(Math.abs(x),Math.abs(z))<6.5 ? .05:.02),z);
    const facing=bot.facing??yaw,delta=facing-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(dt?Math.min(1,dt*14):1);
    const low=bot.target>=0&&!bot.walking&&index%2===0?1:0;
    stance(duck+(low-duck)*Math.min(1,dt*7),Number(bot.walking),travel*4.3+index,bot.running,bot.target>=0);
   }
  };
 }
 // Index zero is the first-person model, hidden while alive.
 const actors:ReturnType<typeof figure>[]=[];
 let grid:ReturnType<typeof factoryGrid>|undefined;
 // Some interior collision boxes are created after their glTF assets load.
 scene.onNewMeshAddedObservable.add(mesh=>{
  if(grid&&mesh.name==='prop collision'){
   mesh.computeWorldMatrix(true);
   grid.add(mesh.getBoundingInfo().boundingBox);
  }
 });
 function start(config:SessionConfig|null){
  if(config&&!actors.length)for(let i=0;i<10;i++)actors.push(figure(i));
  const traffic=config?createTraffic(config):null;
  for(const [i,actor] of actors.entries()){
   actor.root.setEnabled(!!traffic);
   if(!traffic)continue;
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
 return {start,update(traffic:Traffic,position:Vector3,yaw:number,dt:number,low:number,lean:number){
  if(traffic.players[0].hp)actors[0].follow(position,yaw,low,lean);
  for(const bot of traffic.bots)actors[bot.index].update(bot,dt);
 },falls(traffic:Traffic,dt:number){
  for(const [i,p] of traffic.players.entries())if(!p.hp)actors[i].collapse(dt);
 }};
}
