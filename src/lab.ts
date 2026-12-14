import {Engine,Scene,ArcRotateCamera,Vector3,Color4,Color3,MeshBuilder,StandardMaterial,HemisphericLight,GaussianSplattingMesh,SceneLoader} from '@babylonjs/core';
import '@babylonjs/loaders/SPLAT';
const MAX=64*1024*1024;
type Mode='a'|'b'|'c';
export function createLab(engine:Engine,canvas:HTMLCanvasElement,game:Scene){
 const panel=document.querySelector<HTMLElement>('#lab-panel')!,msg=document.querySelector<HTMLElement>('#lab-message')!,stats=document.querySelector<HTMLElement>('#lab-stats')!,picker=document.querySelector<HTMLInputElement>('#lab-file')!,modeSelect=document.querySelector<HTMLSelectElement>('#lab-mode')!;
 let scene:Scene|null=null,scan:GaussianSplattingMesh|null=null, camera:ArcRotateCamera|null=null, floor:ReturnType<typeof MeshBuilder.CreateGround>|null=null, wall:ReturnType<typeof MeshBuilder.CreateBox>|null=null, mode:Mode='a',busy=false,active=false, token=0,loadMs=0;
 let frames=0,total=0,worst=0,started=0,samples:number[]=[];
 function reset(){frames=0;total=0;worst=0;samples=[];started=performance.now();stats.textContent='Измерение…';}
 function apply(){
  if(!scan||!floor||!wall)return;
  scan.setEnabled(mode!=='a');floor.setEnabled(mode==='c');wall.setEnabled(mode==='c');reset();
 }
 function open(){active=true;panel.hidden=false;mode='a';modeSelect.value='a';reset();}
 function close(){active=false;token++;busy=false;picker.value='';panel.hidden=true;camera?.detachControl();scene?.dispose();scene=null;scan=null;camera=null;floor=null;wall=null;mode='a';}
 function init(){
  if(scene)return scene;
  scene=new Scene(engine);scene.clearColor=new Color4(.57,.65,.7,1);
  camera=new ArcRotateCamera('scan orbit',-Math.PI/2,Math.PI/2.5,8,Vector3.Zero(),scene);
  camera.lowerRadiusLimit=.2;camera.upperRadiusLimit=100;camera.minZ=.025;camera.maxZ=300;camera.attachControl(canvas,true);
  new HemisphericLight('lab sky',Vector3.Up(),scene);
  const m=new StandardMaterial('lab proxy',scene);m.diffuseColor=new Color3(.36,.38,.35);
  floor=MeshBuilder.CreateGround('collision proxy',{width:20,height:20},scene);floor.material=m;floor.position.y=-.02;
  wall=MeshBuilder.CreateBox('proxy wall',{width:4,height:2.5,depth:.3},scene);wall.position.set(0,1.25,4);wall.material=m;
  floor.setEnabled(false);wall.setEnabled(false);
  return scene;
 }
 // Validate before allocating GPU resources. SPLAT is a fixed 32-byte record:
 // 3 float positions, 3 float scales, RGBA and quaternion bytes.
 async function load(file:File){
  if(busy)return;busy=true;const generation=++token;const t=performance.now();
  try{
   if(!/\.splat$/i.test(file.name)||file.size<32||file.size>MAX||file.size%32!==0)throw Error('Нужен файл .splat до 64 МиБ, с целыми 32-байтными записями.');
   const bytes=await file.arrayBuffer();if(!active||generation!==token)return;
   const view=new DataView(bytes);
   for(let i=0;i<bytes.byteLength;i+=32)for(let k=0;k<6;k++){
    const v=view.getFloat32(i+k*4,true);
    if(!Number.isFinite(v)||Math.abs(v)>100000||(k>=3&&v<=0))throw Error('Некорректные координаты или масштаб SPLAT.');
   }
   const s=init();scan?.dispose();scan=null;
   const local=new File([bytes],'validated.splat',{type:'application/octet-stream'});
   try{
    const result=await SceneLoader.ImportMeshAsync('', '',local,s,undefined,'.splat');
    if(!active||generation!==token){for(const m of result.meshes)m.dispose();return;}
    scan=result.meshes.find((m):m is GaussianSplattingMesh=>m instanceof GaussianSplattingMesh)??null;
    if(!scan)throw Error('В файле не найдена Gaussian Splatting модель.');
    scan.computeWorldMatrix(true);
    const b=scan.getBoundingInfo().boundingBox,center=b.centerWorld.clone(),extent=b.extendSizeWorld;
    const size=Math.max(extent.x,extent.y,extent.z);
    if(!Number.isFinite(size)||size<=0)throw Error('Некорректные границы модели.');
    camera!.setTarget(center);camera!.radius=Math.min(100,Math.max(.5,size*2.7));camera!.upperRadiusLimit=Math.max(100,size*8);
    floor!.position.set(center.x,b.minimumWorld.y-.02,center.z);
    wall!.position.set(center.x,b.minimumWorld.y+1.25,center.z+Math.min(size,4));
    loadMs=performance.now()-t;mode='b';modeSelect.value='b';apply();
    msg.textContent='Модель загружена: '+Math.round(file.size/1024/1024*10)/10+' МиБ; '+(file.size/32).toLocaleString('ru-RU')+' элементов. Мышь — вращение, колесо — приближение.';
   }finally{/* no URL or external network access */}
  }catch(e){if(active&&generation===token)msg.textContent=e instanceof Error?e.message:'Ошибка загрузки модели';}
  finally{if(generation===token)busy=false;}
 }
 picker.addEventListener('change',()=>{const file=picker.files?.[0];if(file)void load(file);});
 modeSelect.addEventListener('change',()=>{
  const v=modeSelect.value;if(v!=='a'&&v!=='b'&&v!=='c')return;
  if(v!=='a'&&!scan){modeSelect.value='a';msg.textContent='Сначала выберите локальный .splat файл.';return;}
  mode=v;apply();reset();
 });
 document.querySelector('#lab-open')!.addEventListener('click',open);
 document.querySelector('#lab-close')!.addEventListener('click',close);
 document.querySelector('#lab-reset')!.addEventListener('click',reset);
 return {get active(){return active;},render(){
  if(!active)return false;
  const target=mode==='a'?game:scene;if(!target)return false;
  target.render();const dt=engine.getDeltaTime();
  if(document.visibilityState==='visible'&&Number.isFinite(dt)&&dt>0&&performance.now()-started>1000&&samples.length<1800){
   frames++;total+=dt;worst=Math.max(worst,dt);samples.push(dt);
   if(frames%30===0){const sorted=[...samples].sort((a,b)=>a-b),p95=sorted[Math.floor((sorted.length-1)*.95)];stats.textContent='Средний FPS: '+(1000*frames/total).toFixed(1)+' | P95: '+p95.toFixed(1)+' мс | кадры: '+frames+(mode==='a'?'':' | загрузка: '+(loadMs/1000).toFixed(2)+' с');}
  }
  return true;
 }};
}
