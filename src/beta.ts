import {betaAudio} from './betaAudio';
import {Mesh,MeshBuilder,Matrix,Quaternion,SceneLoader,TransformNode,Vector3 as V,type Scene,type ShadowGenerator,type UniversalCamera} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import {Drill,bodyMotion,position} from './rangeMotion';
import {rangePose} from './rangePose';
import {rangeEffects} from './rangeEffects';
import {equipTeam} from './rangeTeams';
import {arsenal} from './rangeWeapons';
import type {Inventory} from './equipment';
import type {Figure} from './patrol';
import type {Zone} from './session';

export async function loadBeta(scene:Scene,camera:UniversalCamera,shadows:ShadowGenerator){
 const [model,...guns]=await Promise.all(['range/soldier.glb',...arsenal.map(w=>w.file)].map(
  file=>SceneLoader.LoadAssetContainerAsync(import.meta.env.BASE_URL,file,scene)));
 // Reuse PBR materials within a team. Each actor has independent joints.
 const fabrics=new Map<string,NonNullable<Mesh['material']>>();
 function rig(index:number,light:boolean,first=false){
  const root=new TransformNode(first?'first person':'fighter '+index,scene);
  const mirror=new TransformNode('factory coordinates',scene);
  mirror.parent=root;mirror.scaling.x=-1;
  const frame=new TransformNode('pose space',scene);
  const actor=model.instantiateModelsToScene(n=>n,false,{doNotInstantiate:true});
  // Remove the loader's handedness transform. Solve in the original range
  // frame, then mirror the complete pose once into factory coordinates.
  function attach(node:TransformNode,parent:TransformNode){
   node.rotationQuaternion=null;node.rotation.setAll(0);node.scaling.setAll(1);
   node.parent=parent;
  }
  for(const node of actor.rootNodes)attach(node as TransformNode,frame);
  const skin=frame.getChildMeshes().filter(m=>m.getTotalVertices()>0);
  if(first){
   for(const mesh of skin){
    if(mesh.material?.name==='Mark_Gloves_1')continue;
    if(mesh.material?.name!=='Mark_Kitel_1'||!(mesh instanceof Mesh)){
     mesh.setEnabled(false);continue;
    }
    // Keep only the original sleeves in the camera pass (bind units .1 mm).
    const xyz=mesh.getVerticesData('position')!,indices=mesh.getIndices()!,arms:number[]=[];
    for(let i=0;i<indices.length;i+=3){
     if(Math.abs(xyz[indices[i]*3])>2600)arms.push(indices[i],indices[i+1],indices[i+2]);
    }
    if(!arms.length)mesh.setEnabled(false);
    else{mesh.makeGeometryUnique();mesh.setIndices(arms);}
   }
  }else{
   const key=String(light);
   const firstUniform=!fabrics.has(key+'Mark_Kitel_1');
   for(const mesh of skin){
    const mat=mesh.material;
    if(!mat)continue;
    const id=key+mat.name;
    if(!fabrics.has(id))fabrics.set(id,mat.clone(mat.name)!);
    mesh.material=fabrics.get(id)!;
   }
   equipTeam(skin,light,firstUniform)(index%4);
  }
  const mount=new TransformNode('weapon grip',scene);mount.parent=frame;
  const weapons=guns.map((asset,id)=>{
   const gun=asset.instantiateModelsToScene(n=>n,false,{doNotInstantiate:true}).rootNodes[0] as TransformNode;
   attach(gun,mount);
   if(id===2){gun.rotation.y=-Math.PI/2;gun.position.set(0,.012,.366);}
   return gun;
  });
  const fx=rangeEffects(mount,weapons,index%2?1:-1);
  for(const mesh of frame.getChildMeshes()){
   mesh.isPickable=false;
   if(mesh.skeleton)mesh.alwaysSelectAsActiveMesh=true;
   if(first)mesh.renderingGroupId=2;
   else if(mesh.getTotalVertices()){
    mesh.receiveShadows=true;
    if(mesh.skeleton&&mesh.getTotalVertices()>2500)shadows.addShadowCaster(mesh,false);
   }
  }
  const idle=actor.animationGroups[0];idle.start(true);idle.pause();
  const nodes=frame.getChildTransformNodes(),direction=new V(0,0,1);
  const pose=rangePose(nodes,mount),body=bodyMotion(nodes,0,direction);
  const d=new Drill();
  let time=index*.31;
  function select(id:number){
   d.select(id);
   weapons.forEach((w,i)=>w.setEnabled(i===id));
  }
  function sample(dt:number,hits?:(()=>void)[]){
   frame.parent=null;
   frame.position.setAll(0);frame.rotation.setAll(0);
   time+=dt;
   idle.goToFrame(idle.from+(time*idle.targetedAnimations[0].animation.framePerSecond)%(idle.to-idle.from));
   if(!first)body.solve(d);
   if(!d.down){pose(d.weapon,d);if(!first)body.remember();}
   fx(d);
   hits?.forEach(move=>move());
   frame.parent=mirror;
  }
  root.setEnabled(false);
  return {root,mirror,frame,skin,mount,nodes,d,direction,select,sample};
 }

 const audio=betaAudio();
 const fp=rig(0,false,true);
 fp.root.parent=camera;
 const hands=fp.d;
 const scope=document.getElementById('scope')!;
 let equip=0,phase=0,previewing=false;
 function update(inv:Inventory,dt:number,zoom:boolean,moving:boolean){
  if(hands.weapon!==inv.index||previewing||!fp.root.isEnabled()){
   fp.select(inv.index);equip=.26;previewing=false;
   for(const m of fp.skin)m.isVisible=true;
  }
  fp.root.setEnabled(true);
  hands.aiming=zoom&&!inv.loading;hands.step(dt);
  hands.reload=inv.loading?1-inv.loading/inv.kit.charge:0;
  fp.sample(dt);
  equip=Math.max(0,equip-dt);
  const {aim,kick,reloading:load}=hands;
  if(moving)phase+=dt*10;
  const sway=moving?.006*(1-aim):0;
  const pistol=inv.index===0;
  fp.frame.rotation.y=(pistol?-.05+.12*aim:-.29+.048*aim)+.08*(1-aim);
  const grip=V.TransformCoordinates(fp.mount.position,Matrix.RotationY(fp.frame.rotation.y));
  const x=.145*(1-aim)+sway*Math.sin(phase);
  const y=-.175+(.175-[.103,.137,.091,.115,.082][inv.index])*aim;
  fp.frame.position.set(-x+.035*load,y+.027*kick-.066*load-.4*equip+sway*Math.cos(2*phase),
   (pistol?.47:.38)+.06*aim-.045*kick-.035*load).subtractInPlace(grip);
  const scoped=inv.index===2&&aim>.89;
  scope.hidden=!scoped;
  fp.mirror.setEnabled(!scoped);
  camera.fov=.8/(1+(inv.kit.zoom-1)*aim);
 }
 function preview(id:number,now:number){
  scope.hidden=true;fp.mirror.setEnabled(true);
  fp.root.setEnabled(true);previewing=true;camera.fov=.8;
  for(const m of fp.skin)m.isVisible=false;
  fp.select(id);hands.aim=0;fp.sample(0);
  fp.mount.rotation.set(.1,1.57+now*.0006,0);
  const z=Math.max(1.18,1.9/scene.getEngine().getAspectRatio(camera));
  fp.mount.position.set(-.18*z*scene.getEngine().getAspectRatio(camera),0,z);
 }
 const view={update,preview,pulse(){hands.shot=0;audio.shot(hands.weapon);},hide(){scope.hidden=true;fp.root.setEnabled(false);hands.aim=0;camera.fov=.8;}};

 function soldier(index:number,light:boolean){
  const {root,mirror:visual,nodes,d,direction,select,sample}=rig(index,light);
  const bone=(name:string)=>nodes.find(n=>n.name.startsWith('CC_Base_'+name+'_'))!;
  // Independent invisible hit volumes move with the animated joints.
  function zone(name:string,type:Zone,width:number,height:number,y:number,depth=width,end?:string){
   const joint=bone(name),tip=end?bone(end):null;
   const box=MeshBuilder.CreateSphere(type,{segments:5,diameterX:width,diameterY:height,diameterZ:depth},scene);
   box.metadata={actor:index,zone:type};box.parent=root;box.isVisible=false;box.isPickable=false;
   return ()=>{
    const p=position(joint);
    if(tip){
     const axis=position(tip).subtract(p);
     p.addInPlace(axis.scale(.5));
     axis.x*=-1;
     box.rotationQuaternion=Quaternion.FromUnitVectorsToRef(V.Up(),axis.normalize(),Quaternion.Identity());
    }
    box.position.set(-p.x,p.y+y,p.z);
   };
  }
  const hits=[zone('Head','head',.245,.29,.075),zone('Spine02','chest',.45,.42,.06,.38),
   zone('Spine01','abdomen',.38,.39,-.07,.34)];
  for(const side of ['L_','R_']){
   hits.push(zone(side+'Upperarm','arm',.18,.33,0,.18,side+'Forearm'),zone(side+'Forearm','arm',.15,.32,0,.15,side+'Hand'),
    zone(side+'Thigh','leg',.21,.51,0,.21,side+'Calf'),zone(side+'Calf','leg',.17,.5,0,.17,side+'Foot'));
  }

  let pending=0,previous=0,alive=true;
  function animate(dt:number){
   sample(dt,hits);
  }
  const figure:Figure={
   root,
   reset(){
    Object.assign(d,new Drill());select([1,1,3,4,2,3,1,2,4,0][index]);
    previous=pending=0;alive=true;visual.setEnabled(index!==0);
   },
   follow(p,yaw,low,lean){
    root.position.copyFrom(p).y-=.85;root.rotation.set(0,yaw,0);
    d.low=low;
    if(d.weapon!==hands.weapon)select(hands.weapon);
    // The local player only needs hit volumes until eliminated.
    for(const i of hits.keys()){
     const box=volumes[i];box.position.copyFrom(neutral[i]);
     box.position.y-=low*(i>=5&&((i-3)%4)>=2?.15:.44);
     box.position.x+=lean*.2;
    }
   },
   update(bot,dt=0){
    if(!bot.member.hp)return;
    const {x,z,yaw,travel}=bot.pose;
    root.position.set(x,bot.ground+bot.lift+.018,z);
    const turn=(bot.facing??yaw)-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(dt?Math.min(1,dt*14):1);
    const delta=yaw-root.rotation.y;
    direction.set(-Math.sin(delta),0,Math.cos(delta));
    d.pace=bot.walking?(bot.running?'run':'walk'):bot.target>=0&&index%2===0?'low':'idle';
    d.aiming=bot.target>=0;
    const cycle=d.cycle+(travel-previous)/(2.85*(.35+.14*d.run));
    previous=travel;d.step(dt);d.cycle=cycle;
    pending+=dt;
    const distance=V.DistanceSquared(root.position,camera.position);
    if(dt&&pending<(distance>3600?.15:distance>400?.066:0))return;
    animate(pending);pending=0;
   },
   collapse(dt){
    if(d.fall>=1.7)return;
    if(alive){visual.setEnabled(true);sample(0);d.knockDown();alive=false;}
    d.step(Math.min(dt,.1));sample(dt);
   }
  };
  const volumes=root.getChildMeshes(true);
  sample(0,hits);
  const neutral=volumes.map(m=>m.position.clone());
  return {figure,d};
 }
 const pool=new Map<string,ReturnType<typeof soldier>>();
 const active:ReturnType<typeof soldier>[]=[];
 function create(i:number,team:string){
  const light=team==='t'||(team.startsWith('solo')&&i%2===1);
  const key=i+'-'+light;
  let actor=pool.get(key);
  if(!actor){actor=soldier(i,light);pool.set(key,actor);}
  active[i]=actor;
  return actor.figure;
 }
 function fire(i:number){
  const {d,figure}=active[i];
  if(d.reload)return false;
  if(!d.rounds){d.load();return false;}
  if(!d.fire())return false;
  audio.shot(d.weapon,V.Distance(camera.position,figure.root.position));
  return true;
 }
 return {create,view,fire,audioStart:audio.start};
}
