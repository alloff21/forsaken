import {factoryGrid,navigate} from './navigation';
import {Ray,Vector3,Color3,DynamicTexture,MeshBuilder,Scene,ShadowGenerator,StandardMaterial,TransformNode} from '@babylonjs/core';
import {createTraffic,type Zone,type SessionConfig} from './session';

type Traffic=ReturnType<typeof createTraffic>;
export function createPatrol(scene:Scene,shadows:ShadowGenerator){
 function fabric(name:string,color:string){
  const m=new StandardMaterial(name,scene);
  m.diffuseColor=Color3.FromHexString(color);
  m.specularColor=new Color3(.07,.07,.07);
  return m;
 }
 const boots=fabric('rubber','#20262a'),cloth=fabric('workwear','#424b50');
 const trim=fabric('reflector','#eedfc1');
 const blue=fabric('blue jacket','#368ac1'),orange=fabric('amber jacket','#d27532');
 const neutral=fabric('olive jacket','#848851');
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
  function part(zone:Zone,parent:TransformNode,y:number,w:number,h:number,d:number,mat:StandardMaterial,z=0){
   const mesh=MeshBuilder.CreateSphere('uniform',{segments:4,diameterX:w,diameterY:h,diameterZ:d},scene);
   mesh.parent=parent;mesh.position.set(0,y,z);mesh.material=mat;
   mesh.metadata={actor:index,zone};
   mesh.isPickable=false;mesh.receiveShadows=true;
   shadows.addShadowCaster(mesh);
   return mesh;
  }
  const trunk=joint(root,.0,.91);
  part('abdomen',trunk,.04,.39,.29,.28,cloth);
  const coat=part('chest',trunk,.33,.47,.65,.31,neutral);
  part('abdomen',trunk,.16,.43,.09,.3,boots);
  part('chest',trunk,.46,.452,.083,.301,trim);
  part('head',trunk,.725,.23,.31,.25,boots);
  const helmet=part('head',trunk,.81,.276,.19,.31,neutral);
  part('head',trunk,.736,.245,.07,.15,cloth,.075);
  const limbs=[-1,1].map(side=>{
   const hip=joint(trunk,side*.102,0);
   part('leg',hip,-.196,.19,.50,.215,cloth);
   const knee=joint(hip,0,-.415);
   part('leg',knee,-.18,.15,.46,.173,cloth);
   part('leg',knee,-.388,.166,.149,.303,boots,.048);
   const shoulder=joint(trunk,side*.24,.535);
   const sleeve=part('arm',shoulder,-.13,.151,.407,.18,neutral);
   const elbow=joint(shoulder,0,-.306);
   elbow.rotation.x=-.48;
   part('arm',elbow,-.135,.121,.34,.14,cloth);
   part('arm',elbow,-.315,.11,.17,.126,boots);
   return {side,hip,knee,shoulder,sleeve};
  });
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
    const material=team==='ct'?blue:team==='t'?orange:neutral;
    coat.material=helmet.material=material;
    for(const limb of limbs)limb.sleeve.material=material;
   },
   follow(position:Vector3,yaw:number){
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
    trunk.position.set(0,.16+.75*Math.cos(lean)-.1*bend,-.79*Math.sin(lean));
    trunk.rotation.set(-lean,0,0);
    contact.position.z=trunk.position.z;
    contact.scaling.z=1+1.4*t;
    for(const {side,hip,knee,shoulder} of limbs){
     hip.rotation.set(-.58*bend-.11*t,0,side*.15*t);
     knee.rotation.x=.92*bend+.17*t;
     shoulder.rotation.set(.16*t,0,side*(.66+.08*side)*t);
    }
   },
   update(bot:Traffic['bots'][number]){

    if(!bot.member.hp)return;
    const {x,z,yaw,travel}=bot.pose;
    root.position.set(x,.05,z);
    root.rotation.y=bot.facing??yaw;
    const stride=travel*4.3+index;
    const motion=Number(bot.walking);
    trunk.position.y=.91-.032*motion*Math.sin(stride)**2;
    trunk.rotation.y=.095*motion*Math.cos(stride);
    for(const {side,hip,knee,shoulder} of limbs){
     const swing=motion*side*Math.sin(stride);
     const lift=Math.max(0,motion*side*Math.cos(stride));
     hip.rotation.x=-.4*swing-.32*lift;
     knee.rotation.x=.06+.7*lift;
     shoulder.rotation.x=.37*swing;
    }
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
 return {start,update(traffic:Traffic,position:Vector3,yaw:number){
  if(traffic.players[0].hp)actors[0].follow(position,yaw);
  for(const bot of traffic.bots)actors[bot.index].update(bot);
 },falls(traffic:Traffic,dt:number){
  for(const [i,p] of traffic.players.entries())if(!p.hp)actors[i].collapse(dt);
 }};
}
