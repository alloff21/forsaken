import {Drill,bodyMotion,limits,radius,type Pace} from './rangeMotion';
import {rangeEffects} from './rangeEffects';
import './range.css';
import {equipTeam} from './rangeTeams';
import {ArcRotateCamera,Color3,DirectionalLight,DynamicTexture,Engine,ImageProcessingConfiguration,MeshBuilder,Scene,SceneLoader,StandardMaterial,TransformNode,Vector3 as V} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import {surface} from './materials';
import {daylight,skyDome} from './daylight';
import {rangePose} from './rangePose';
import {arsenal,unarmed} from './rangeWeapons';
import './study.css';

const canvas=document.querySelector('canvas')!,load=document.querySelector<HTMLElement>('#load')!;
async function range(){
 const engine=new Engine(canvas,true);
 const scene=new Scene(engine);scene.useRightHandedSystem=true;
 const camera=new ArcRotateCamera('Inspection',1,1.42,3,V.Up(),scene);
 camera.minZ=.02;camera.fov=.76;camera.lowerRadiusLimit=.58;camera.upperRadiusLimit=4.5;
 camera.lowerBetaLimit=.49;camera.upperBetaLimit=1.77;camera.panningSensibility=0;
 camera.wheelDeltaPercentage=.09;camera.pinchDeltaPercentage=.006;
 camera.attachControl(canvas,true);
 let reverse=false,focus=0,inspecting=false;
 const drill=new Drill(),course=new TransformNode('Course',scene);
 camera.parent=course;
 let current=0;
 function gripRadius(){
  const aspect=engine.getAspectRatio(camera);
  return arsenal[current]?.grip==='pistol'?Math.max(.68,.56/aspect):Math.max(1.17,1.05/aspect);
 }
 const teams=Array.from(document.querySelectorAll<HTMLButtonElement>('#teams button'));
 function showTeam(i:number){
  focus=i;
  teams.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
  reset();
 }
 function inspect(){
  if(drill.down)return;
  if(!focus)showTeam(1);
  camera.inertialAlphaOffset=camera.inertialBetaOffset=camera.inertialRadiusOffset=0;
  camera.alpha=reverse?.32:2.72;
  camera.beta=1.48;
  inspecting=true;camera.radius=gripRadius();
  reverse=!reverse;
 }
 const reset=()=>{
  inspecting=false;reverse=false;
  camera.inertialAlphaOffset=camera.inertialBetaOffset=camera.inertialRadiusOffset=0;
  camera.alpha=focus?2.32:1.83;camera.beta=1.45;
  camera.radius=Math.min(4.45,Math.max(3.96,(focus?1.85:2.58)/engine.getAspectRatio(camera)));
 };
 teams.forEach((b,i)=>b.onclick=()=>showTeam(i));showTeam(0);
 const shadows=daylight(scene);
 const sun=shadows.getLight() as DirectionalLight;
 sun.position.set(-3,5,6);sun.direction=sun.position.negate().normalize();
 sun.shadowFrustumSize=10;sun.shadowMaxZ=20;shadows.normalBias=.004;
 scene.environmentIntensity=.83;
 const fill=new DirectionalLight('Softbox',new V(-.65,-.28,-.63),scene);fill.intensity=1.42;
 scene.imageProcessingConfiguration.toneMappingEnabled=true;
 scene.imageProcessingConfiguration.toneMappingType=ImageProcessingConfiguration.TONEMAPPING_ACES;
 skyDome(scene);
 const floor=MeshBuilder.CreateGround('Concrete',{width:20,height:20},scene);
 floor.receiveShadows=true;floor.material=surface(scene,'slab',Color3.White());
 const wall=surface(scene,'concrete',Color3.White()),steel=surface(scene,'steel',Color3.White());
 for(const m of [floor.material,wall,steel]){
  for(const t of m.getActiveTextures())if('uScale' in t&&'vScale' in t)t.uScale=t.vScale=m===floor.material?7:1.4;
 }
 const paint=new StandardMaterial('Ochre',scene);paint.diffuseColor=new Color3(.9,.46,.086);
 for(let i=0;i<4;i++){
  const side=new TransformNode('Bay',scene);side.rotation.y=i*Math.PI/2;
  for(let n=-2;n<=2;n++){
   const panel=MeshBuilder.CreateBox('Panel',{width:3.98,height:4,depth:.22},scene);
   panel.position.set(4*n,2,-9.1);panel.parent=side;panel.material=wall;
   const pillar=MeshBuilder.CreateBox('Post',{width:.2,height:4.3,depth:.3},scene);
   pillar.position.set(4*n+2,2.15,-8.93);pillar.parent=side;pillar.material=steel;
  }
  const stripe=MeshBuilder.CreateBox('Safety line',{width:20,height:.085,depth:.02},scene);
  stripe.position.set(0,.72,-8.98);stripe.parent=side;stripe.material=paint;
  const number=MeshBuilder.CreatePlane('Sector',{size:1.55},scene);
  number.position.set(-1,2.1,-8.96);number.rotation.y=Math.PI;number.parent=side;
  const stencil=new StandardMaterial('Stencil',scene),tex=new DynamicTexture('Mark',256,scene,false);
  tex.uScale=-1;tex.hasAlpha=true;tex.drawText('0'+(i+1),null,182,'bold 172px sans-serif','#ded9bc','transparent');
  stencil.diffuseTexture=tex;stencil.useAlphaFromDiffuseTexture=true;number.material=stencil;
 }
 const base=import.meta.env.BASE_URL;
 const [model,...models]=await Promise.all(['range/soldier.glb',...arsenal.map(w=>w.file)].map(file=>SceneLoader.LoadAssetContainerAsync(base,file,scene)));
 const spacing=.66;
 for(const r of [radius-spacing,radius+spacing]){
  const line=MeshBuilder.CreateTorus('Course marking',{diameter:2*r,thickness:.012,tessellation:192},scene);
  line.material=paint;
 }
 const fighters=[-spacing,spacing].map((x,i)=>{
  const stand=new TransformNode('Team '+i,scene);stand.parent=course;stand.position.x=x;
  const actor=model.instantiateModelsToScene(name=>name,true,{doNotInstantiate:true});
  for(const root of actor.rootNodes)root.parent=stand;
  const equip=equipTeam(stand.getChildMeshes(),i===1);
  const mount=new TransformNode('Handgrips',scene);mount.parent=stand;
  const weapons=models.map((asset,index)=>{
   const gun=asset.instantiateModelsToScene(name=>name,false,{doNotInstantiate:true}).rootNodes[0] as TransformNode;
   gun.parent=mount;
   if(arsenal[index].file==='study/walnut.glb'){
    gun.rotationQuaternion=null;gun.rotation.y=-Math.PI/2;gun.position.set(0,.012,.366);
   }
   return gun;
  });
  const effects=rangeEffects(mount,weapons,i?1:-1);
  for(const mesh of stand.getChildMeshes()){
   // Bind-pose bounds can miss the animated sleeves and cap at close range.
   if(mesh.skeleton)mesh.alwaysSelectAsActiveMesh=true;
   if(mesh.getTotalVertices()&&mesh.isEnabled()){mesh.receiveShadows=true;shadows.addShadowCaster(mesh,false);}
  }
  const idle=actor.animationGroups[0];idle.start(true);idle.goToFrame(i*80);
  const nodes=stand.getChildTransformNodes();
  const pose=rangePose(nodes,mount),body=bodyMotion(nodes,x);
  equip(0);
  let resting=false;
  function animate(){
   if(resting&&drill.down)return;
   if(resting){resting=false;idle.play(true);}
   body.solve(drill);
   if(!drill.down){pose(current,drill);body.remember();}
   effects(drill);
   if(drill.fall>=1.7){idle.pause();resting=true;}
  }
  return {stand,weapons,animate,equip};
 });
 const menu=document.querySelector('nav')!;
 const choices=[...arsenal,{key:'0',label:'Без оружия'}];
 const buttons=choices.map(({key,label})=>{
  const button=document.createElement('button');
  button.textContent=key+'  '+label;
  menu.append(button);
  return button;
 });

 function select(i:number){
  if(drill.down)return;
  drill.select(i);current=i;
  if(inspecting)camera.radius=gripRadius();
  for(const {weapons} of fighters)weapons.forEach((w,n)=>w.setEnabled(n===i));
  buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i));select(current);
 const dialog=document.querySelector('dialog')!;
 const kit=document.querySelector<HTMLSelectElement>('#kit')!;
 kit.onchange=()=>fighters.forEach(f=>f.equip(kit.selectedIndex));
 const controls=Array.from(document.querySelectorAll<HTMLButtonElement>('#drills button'));
 const counter=document.querySelector('output')!;
 const keys=['KeyX','KeyW','KeyS','KeyC','KeyA','KeyF','KeyR','KeyK'];
 const paces:Pace[]=['idle','walk','run','low'];
 function action(i:number){
  if(i===7){drill.knockDown();reset();if(drill.down)camera.beta=.89;}
  else if(drill.down)return;
  else if(i<4)drill.pace=paces[i];
  else if(i===4&&drill.armed)drill.aiming=!drill.aiming;
  else if(i===5)drill.fire();
  else if(i===6)drill.load();
 }
 controls.forEach((b,i)=>b.onclick=()=>action(i));
 function updateControls(){
  controls.forEach((b,i)=>{
   b.disabled=i<7&&(drill.down||i>=4&&(!drill.armed||i===5&&(!drill.rounds||!!drill.reload)));
   if(i!==5)b.setAttribute('aria-pressed',String(i<4?drill.pace===paces[i]:i===4?drill.aiming:i===6?!!drill.reload:drill.down));
  });
  const text=drill.down?'Поднять':'Падение';
  if(controls[7].textContent!==text)controls[7].textContent=text;
  for(const b of buttons)b.disabled=drill.down;
  const status=drill.down?'Выбыл':!drill.armed?'Без оружия':drill.reload?'Зарядка '+Math.floor(drill.reload*100)+'%':drill.rounds+' / '+limits[current];
  if(counter.textContent!==status)counter.textContent=status;
 }
 document.querySelector('#info')!.addEventListener('click',()=>dialog.showModal());
 document.querySelector('#close')!.addEventListener('click',()=>dialog.close());
 document.querySelector('#grip')!.addEventListener('click',inspect);
 document.querySelector('#reset')!.addEventListener('click',reset);
 window.addEventListener('keydown',e=>{
  if(dialog.open||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
  const key=keys.indexOf(e.code);
  if(key!==-1)action(key);
  const i=choices.findIndex(({key})=>e.code==='Digit'+key);
  if(i>=0)select(i);
  if(e.code==='KeyT')showTeam((focus+1)%3);
  if(e.code==='KeyG')inspect();
  if(e.code==='KeyH')document.body.classList.toggle('clean');
 });
 window.addEventListener('resize',()=>engine.resize());
 scene.onBeforeRenderObservable.add(()=>{
  const dt=Math.min(drill.shot===0?.032:.1,engine.getDeltaTime()/1000);
  if(!dialog.open)drill.step(dt);
  // Solve IK in the unrotated frame, then move the camera and both lanes together.
  course.rotation.y=0;course.position.setAll(0);course.computeWorldMatrix(true);
  fighters.forEach(({stand,animate},i)=>{
   stand.setEnabled(!focus||focus===i+1);
   animate();
  });
  course.rotation.y=drill.angle;
  course.position.set(-radius*Math.cos(drill.angle),0,radius*Math.sin(drill.angle));
  course.computeWorldMatrix(true);
  updateControls();
  const close=Math.min(1,Math.max(0,(2.88-camera.radius)/1.4));
  // Fit both lanes in portrait without backing the camera through the walls.
  const aspect=engine.getAspectRatio(camera);
  const fit=2*Math.atan((focus?.18:.337)/aspect);
  camera.fov=.76+Math.max(0,Math.min(fit,1.72)-.76)*(1-close);
  const height=current===unarmed?1.13:current===0?1.53:1.41;
  const level=.98+(height-.98)*close-(.18+.16*close)*drill.low-.071*drill.travel-.105*close*drill.reloading;
  camera.target.set(focus?fighters[focus-1].stand.position.x:0,level+(.1-level)*drill.collapse,
   (current===unarmed?0:(current===0?.53:.301)*close)-.035*drill.collapse);
 });
 await scene.whenReadyAsync();
 load.hidden=true;document.querySelector('footer')!.hidden=false;
 engine.runRenderLoop(()=>scene.render());
}
range().catch(error=>{console.error(error);load.textContent='Не удалось загрузить бойца. Обновите страницу.'});
