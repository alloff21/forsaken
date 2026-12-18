import {DirectionalLight,Engine,Scene,UniversalCamera,Vector3 as V,Color3,Color4,MeshBuilder,TransformNode,
 SceneLoader,Material,PBRMaterial,Matrix,Quaternion,Mesh,ImageProcessingConfiguration,
 MirrorTexture,Plane,StandardMaterial,DynamicTexture,Texture} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import {daylight,skyDome} from './daylight';
import {surface} from './materials';
import {industrialProps} from './industrialProps';
import {studyActor} from './studyActor';
import {verges} from './studyGround';
import './study.css';

const canvas=document.querySelector('canvas')!;
const dialog=document.querySelector('dialog')!;
const load=document.querySelector<HTMLElement>('#load')!;
const footer=document.querySelector('footer')!;
const meter=document.querySelector('output')!;
const help=document.querySelector('#help')!;
const motion=document.querySelector<HTMLButtonElement>('#motion')!;
const views=Array.from(document.querySelectorAll<HTMLButtonElement>('[data-view]'));
const base=import.meta.env.BASE_URL;
const pi=Math.PI;
async function study(){
 const engine=new Engine(canvas,true,{stencil:true});
 const scene=new Scene(engine);
 scene.useRightHandedSystem=true;
 scene.clearColor=new Color4(.59,.68,.75,1);
 const camera=new UniversalCamera('Field camera',new V(0,1.56,3.6),scene);
 camera.minZ=.015;camera.maxZ=450;camera.fov=.84;
 const shadows=daylight(scene);
 const sun=shadows.getLight() as DirectionalLight;
 sun.direction=new V(-.76,-1,-.52);sun.position=new V(18,24,13);
 sun.shadowMaxZ=80;sun.shadowFrustumSize=32;
 shadows.normalBias=.011;shadows.bias=.00018;
 sun.diffuse=new Color3(1,.84,.62);sun.intensity=4.3;
 scene.environmentIntensity=.47;
 scene.imageProcessingConfiguration.toneMappingEnabled=true;
 scene.imageProcessingConfiguration.toneMappingType=ImageProcessingConfiguration.TONEMAPPING_ACES;
 scene.imageProcessingConfiguration.exposure=1.12;
 skyDome(scene);
 const stone=surface(scene,'concrete',Color3.White());
 const rust=surface(scene,'rust',Color3.White());
 const steel=surface(scene,'steel',Color3.White());
 const ground=MeshBuilder.CreateGround('Apron',{width:40,height:40},scene);
 const road=surface(scene,'asphalt',Color3.White());
 for(const t of road.getActiveTextures())if(t instanceof Texture)t.uScale=t.vScale=7;
 ground.material=road;ground.receiveShadows=true;
 const solids:number[][]=[];
 function box(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:Material,solid=false){
  const o=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);
  o.position.set(x,y,z);o.material=m;o.receiveShadows=true;
  if(solid){solids.push([x,z,w/2,d/2]);shadows.addShadowCaster(o);}
  return o;
 }
 const props=industrialProps(scene,shadows,box,steel,rust,steel,stone);
 props.container(-6.4,-3.5,0,6.06);
 props.container(8.2,-6,1,6.06);
 for(const side of [-1,1]){
  box('Retaining wall',side*19.8,1,0,.4,2,40,stone,true);
  box('Retaining wall',0,1,side*19.8,40,2,.4,stone,true);
 }
 for(const m of scene.meshes)if(m.name.startsWith('transport lettering'))m.rotation.y+=pi;
 const model=(name:string)=>SceneLoader.ImportMeshAsync('',base+'study/',name+'.glb',scene);
 const asset=(id:string)=>SceneLoader.ImportMeshAsync('',base+'assets/models/'+id+'/','model.gltf',scene);
 const [works,agent,gun,arms,grass,bush,crate]=await Promise.all([
  model('works'),model('scout'),model('walnut'),model('support'),
  asset('grass_medium_01'),asset('shrub_02'),asset('wooden_crate_01')]);
 function cast(root:TransformNode){
  for(const m of root.getChildMeshes())if(m.getTotalVertices()){m.receiveShadows=true;shadows.addShadowCaster(m,false);}
 }
 const facade=works.meshes[0];
 for(const [x,z,angle] of [[0,-11,0],[-11,-1,pi/2],[14,0,-pi/2],[0,17,pi]]){
  const wall=x===0&&z<0?facade:facade.clone('Factory',null)!;
  wall.rotationQuaternion=null;wall.rotation.y=angle;wall.position.set(x,0,z);cast(wall);
  const across=Math.abs(x)>0;
  box('Interior',x+Math.sign(x)*3,4.58,z+Math.sign(z)*3,across?5:18,9.16,across?18:5,stone,true);
  solids.push([x,z,across?.3:9,across?9:.3]);
 }
 const crates=crate.meshes[0];
 for(const [i,[x,z]] of [[-3.2,-1.3],[-4.4,-1.5],[3.8,-4.8],[5.1,-3.9]].entries()){
  const c=i?crates.clone('Crate',null)!:crates;c.scaling.setAll(.85);
  c.position.set(x,0,z);c.rotationQuaternion=null;c.rotation.y=i*.37;cast(c);solids.push([x,z,.6,.6]);
 }
 let seed=23;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(const [pack,count,height] of [[grass,19,.52],[bush,6,1.02]] as const){
  const matrices:number[]=[];
  for(let i=0;i<count;i++){
   const cluster=i%5;
   const [cx,cz]=[[-2.55,-1.1],[3.15,-3.1],[-5,-2],[3,-8],[-4,5]][cluster];
   const s=height*(.55+rand()*.85),at=new V(cx+(rand()-.5)*2.6,-.03,cz+(rand()-.5)*1.45);
   matrices.push(...Matrix.Compose(new V(s,s,s),Quaternion.RotationYawPitchRoll(rand()*6.28,0,0),at).asArray());
  }
  const {min,max}=pack.meshes[0].getHierarchyBoundingVectors();
  let variant=0;
  const center=min.add(max).scale(.5);center.y=min.y;
  const scale=1/(max.y-min.y);
  for(const m of pack.meshes)if(m instanceof Mesh&&m.getTotalVertices()){
   const mat=m.computeWorldMatrix(true).clone().multiply(Matrix.Translation(-center.x,-center.y,-center.z)).multiply(Matrix.Scaling(scale,scale,scale));
   m.parent=null;m.position.setAll(0);m.scaling.setAll(1);m.rotationQuaternion=null;m.rotation.setAll(0);
   m.makeGeometryUnique();m.bakeTransformIntoVertices(mat);
   if(m.material instanceof PBRMaterial){m.material.backFaceCulling=false;m.material.twoSidedLighting=true;}
   const stride=pack===grass?4:2;
   const transforms=[];
   for(let j=variant++%stride;j<count;j+=stride)transforms.push(...matrices.slice(j*16,j*16+16));
   m.thinInstanceSetBuffer('matrix',new Float32Array(transforms),16,true);m.receiveShadows=true;
  }
 }
 verges(scene,rand);
 for(const m of scene.materials)if(m instanceof PBRMaterial){
  if(m.name==='Field gloves'){
   const cloth=new DynamicTexture('Glove fabric',512,scene,true);
   const brush=cloth.getContext();
   brush.fillStyle='#bab5a6';brush.fillRect(0,0,512,512);
   for(let j=0;j<512;j+=3){
    brush.fillStyle='#473e3352';brush.fillRect(j,0,1,512);brush.fillRect(0,j,512,1);
   }
   for(let j=0;j<5000;j++){brush.fillStyle=rand()<.5?'#43392549':'#ffe6c534';brush.fillRect(rand()*512,rand()*512,2,2);}
   cloth.update(false);cloth.uScale=cloth.vScale=2;
   m.backFaceCulling=false;m.twoSidedLighting=true;m.albedoTexture=cloth;m.albedoColor.set(.155,.146,.104);
  }
  if(m.name==='camo')m.albedoColor.set(5.2,5.7,5.1);
  if(m.name==='rubber'||m.name==='leather')m.albedoColor.set(.062,.063,.058);
  if(m.name==='Smoked glass')m.albedoColor.set(.054,.082,.087);
 }
 const water=new StandardMaterial('Rain',scene);
 const mirror=new MirrorTexture('Reflection',512,scene,true);
 mirror.mirrorPlane=new Plane(0,-1,0,.006);mirror.refreshRate=2;
 mirror.renderList=scene.meshes.filter(m=>m.name==='sky dome'||m.name.startsWith('container')||m.isDescendantOf(facade)||m.isDescendantOf(agent.meshes[0]));
 water.reflectionTexture=mirror;water.diffuseColor=new Color3(.08,.09,.1);water.alpha=.65;
 const mask=new DynamicTexture('Rain edge',512,scene,false);
 const ctx=mask.getContext();ctx.fillStyle='white';ctx.beginPath();
 for(let i=0;i<=96;i++){
  const a=i*pi/48,r=190+22*Math.sin(5*a)+12*Math.cos(a*9)+rand()*16;
  ctx.lineTo(256+Math.sin(a)*r,256+Math.cos(a)*r);
 }
 ctx.fill();mask.update();mask.hasAlpha=true;water.opacityTexture=mask;
 const rain=MeshBuilder.CreateGround('Rain pool',{width:3.4,height:2.2},scene);rain.material=water;rain.position.set(1.72,.006,-.96);
 const man=agent.meshes[0];man.position.set(-.65,0,0);man.rotationQuaternion=null;man.rotation.y=.24;
 const ao=new DynamicTexture('Contact',128,scene,false);
 const g=ao.getContext(),fade=g.createRadialGradient(64,64,0,64,64,64);
 fade.addColorStop(0,'rgba(0,0,0,.86)');fade.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=fade;g.fillRect(0,0,128,128);ao.update();ao.hasAlpha=true;
 const shade=new StandardMaterial('Contact',scene);shade.diffuseTexture=ao;shade.useAlphaFromDiffuseTexture=true;shade.disableLighting=true;
 const contacts:TransformNode[]=[];
 for(const x of [-.14,.14]){
  const foot=MeshBuilder.CreateGround('Contact',{width:.56,height:.77},scene);foot.parent=man;
  foot.position.set(x,.004,.07);foot.material=shade;contacts.push(foot);
 }
 cast(man);
 const carried=gun.meshes[0].clone('Carry',null)!;
 const gloves=arms.meshes[0].clone('Hands',carried)!;
 for(const m of gloves.getChildMeshes())if(m.name.includes('Forearms'))m.dispose();
 const actor=studyActor(man,carried,contacts);
 cast(carried);
 const rig=new TransformNode('First person',scene);rig.parent=camera;
 gun.meshes[0].parent=arms.meshes[0].parent=rig;
 for(const m of rig.getChildMeshes()){m.renderingGroupId=2;m.isPickable=false;}
 const keys=new Set<string>();
 for(const m of rig.getChildMeshes())m.layerMask=0x10000000;
 scene.clearColor=new Color4(.072,.096,.109,1);
 let view=0,angle=0,pitch=0,zoom=1;
 function pose(){
  if(view===1){
   const center=man.position.add(new V(0,.92+.94*Math.max(0,1-zoom),0));
   camera.position.copyFrom(center.add(new V(Math.sin(angle),pitch,Math.cos(angle)).scale(2.8*zoom)));
   camera.setTarget(center);
  }
  if(view===2){
   rig.position.set(0,0,-Math.max(.94,1.67/engine.getAspectRatio(camera))*zoom);
   rig.rotation.set(0,angle,pitch);
  }
 }
 function setView(i:number){
  view=i;keys.clear();pitch=0;angle=i===1?.26:0;zoom=1;
  camera.position.set(0,1.56,3.6);camera.setTarget(new V(.04,1.12,0));
  camera.layerMask=i===2?0x10000000:0x1fffffff;
  scene.shadowsEnabled=i!==2;
  scene.renderTargetsEnabled=i!==2;
  motion.hidden=i===2;
  if(i===2&&actor.stride.requested)toggle();
  rig.setEnabled(i!==1);arms.meshes[0].setEnabled(i===0);
  rig.position.set(.136,-.127,-.525);rig.rotation.set(.024,pi/2+.13,-.028);
  views.forEach((e,n)=>e.setAttribute('aria-pressed',String(n===i)));
  help.textContent=i?'Перетащите для вращения  ·  Колесо — масштаб':'WASD — идти  ·  Мышь с зажатой кнопкой — осмотр  ·  H — убрать меню';
  pose();
 }
 function toggle(){
  actor.stride.requested=!actor.stride.requested;
  motion.textContent=actor.stride.requested?'Ⅱ Стоп':'▶ Шаг';
 }
 views.forEach((e,i)=>e.onclick=()=>setView(i));
 motion.onclick=toggle;
 document.querySelector('#info')!.addEventListener('click',()=>{keys.clear();dialog.showModal();});
 document.querySelector('#close')!.addEventListener('click',()=>dialog.close());
 canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
 canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return;
  if(!view){
   camera.rotation.y-=e.movementX*.004;
   camera.rotation.x=Math.min(1.35,Math.max(-1.35,camera.rotation.x+e.movementY*.004));
  }else{angle-=e.movementX*.009;pitch=Math.min(.8,Math.max(-.8,pitch+e.movementY*.005));pose();}
 };
 canvas.onwheel=e=>{if(view){zoom=Math.min(2,Math.max(.46,zoom*Math.exp(e.deltaY*.001)));pose();}};
 window.onkeydown=e=>{
  if(dialog.open||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  if(/^Digit[123]$/.test(e.code))setView(Number(e.code.slice(-1))-1);
  if(e.code==='Space'&&view!==2){e.preventDefault();toggle();}
  if(e.code==='KeyH')document.body.classList.toggle('clean');
  keys.add(e.code);
 };
 window.onkeyup=e=>keys.delete(e.code);window.onblur=()=>keys.clear();
 window.onresize=()=>{engine.resize();pose();};
 setView(0);
 await scene.whenReadyAsync();
 load.hidden=true;footer.hidden=false;
 let stamp=0,phase=0,gait=0;
 const velocity=V.Zero();
 const blocked=(x:number,z:number)=>Math.max(Math.abs(x),Math.abs(z))>=19.3||
  Math.hypot(man.position.x-x,man.position.z-z)<=.62||
  solids.some(([a,b,w,h])=>Math.abs(x-a)<w+.32&&Math.abs(z-b)<h+.32);
 engine.runRenderLoop(()=>{
  const dt=Math.min(.06,engine.getDeltaTime()/1000);
  if(!dialog.open&&view!==2)actor.update(dt);
  if(view===1)pose();
  if(view||dialog.open){velocity.setAll(0);gait=0;}
  else{
   const d=camera.getForwardRay().direction;d.y=0;d.normalize();
   const f=Number(keys.has('KeyW'))-Number(keys.has('KeyS')),r=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
   const desired=new V(d.x*f-d.z*r,0,d.z*f+d.x*r).normalize().scale(2.15);
   V.LerpToRef(velocity,desired,1-Math.exp(-dt*13),velocity);
   const p=camera.position,x=p.x,z=p.z;
   if(!blocked(x+velocity.x*dt,z))p.x+=velocity.x*dt;
   if(!blocked(p.x,z+velocity.z*dt))p.z+=velocity.z*dt;
   const distance=Math.hypot(p.x-x,p.z-z);
   phase+=distance*pi/.72;
   gait+=(Math.min(1,distance/Math.max(.001,dt*2.15))-gait)*(1-Math.exp(-dt*15));
   const breath=Math.sin(performance.now()*.0025);
   p.y=1.56+.018*gait*Math.sin(phase*2);
   rig.position.set(.137+.012*gait*Math.sin(phase),-.125+.002*breath-.012*gait*Math.sin(phase*2-.5),-.55);
   rig.rotation.set(.02+.012*gait*Math.cos(phase*2),pi/2+.143+.015*gait*Math.sin(phase),-.052+.018*gait*Math.sin(phase));
  }
  scene.render();
  if(performance.now()-stamp>900){stamp=performance.now();meter.textContent=(engine.getFps()<1?'<1':Math.round(engine.getFps()))+' FPS';}
 });
}
study().catch(error=>{console.error(error);load.textContent='Не удалось загрузить полигон. Обновите страницу.';});
