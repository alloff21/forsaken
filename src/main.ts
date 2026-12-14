import './style.css';
import {Engine,Scene,UniversalCamera,Vector3,HemisphericLight,DirectionalLight,ShadowGenerator,Color4,Color3,MeshBuilder,Ray,StandardMaterial,DynamicTexture,Texture} from '@babylonjs/core';
import {createLab} from './lab';
import {addPuddles} from './puddles';
import {buildFactory} from './map';
const canvas=document.querySelector<HTMLCanvasElement>('#world')!;
const menu=document.querySelector<HTMLElement>('#menu')!;
const status=document.querySelector<HTMLElement>('#status')!;
const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true});
const scene=new Scene(engine);scene.clearColor=new Color4(.55,.65,.69,1);scene.ambientColor=new Color3(.35,.38,.36);scene.collisionsEnabled=true;scene.gravity=new Vector3(0,-.18,0);scene.fogMode=Scene.FOGMODE_EXP2;scene.fogDensity=.003;scene.fogColor=new Color3(.55,.65,.69);
const camera=new UniversalCamera('player',new Vector3(0,1.8,-18),scene);camera.setTarget(new Vector3(0,1.8,10));camera.minZ=.025;camera.maxZ=450;camera.speed=.55;camera.inertia=.15;camera.angularSensibility=3000;camera.checkCollisions=false;camera.applyGravity=false;camera.ellipsoid=new Vector3(.35,.85,.35);camera.ellipsoidOffset=new Vector3(0,-.8,0);camera.keysUp=[87];camera.keysDown=[83];camera.keysLeft=[65];camera.keysRight=[68];
const ambient=new HemisphericLight('sky',new Vector3(0,1,0),scene);ambient.intensity=1.0;const sun=new DirectionalLight('sun',new Vector3(-.6,-1,.4),scene);sun.position=new Vector3(90,120,-80);sun.intensity=2.4;const shadows=new ShadowGenerator(2048,sun);shadows.usePercentageCloserFiltering=true;shadows.bias=.0015;shadows.normalBias=.04;
buildFactory(scene,shadows);
// Low-cost sky gradient; genuine HDR environment and SSAO remain separate tasks.
const sky=MeshBuilder.CreateSphere('sky dome',{diameter:820,segments:24},scene);sky.infiniteDistance=true;sky.isPickable=false;sky.checkCollisions=false;
const skyMat=new StandardMaterial('sky gradient',scene);skyMat.backFaceCulling=false;skyMat.disableLighting=true;skyMat.fogEnabled=false;
const skyTex=new DynamicTexture('sky colors',{width:16,height:256},scene,false,Texture.BILINEAR_SAMPLINGMODE);
const skyCtx=skyTex.getContext(),gradient=skyCtx.createLinearGradient(0,0,0,256);
gradient.addColorStop(0,'#506c8b');gradient.addColorStop(.42,'#9bafbd');gradient.addColorStop(.55,'#c2c9c7');gradient.addColorStop(1,'#a1a39b');skyCtx.fillStyle=gradient;skyCtx.fillRect(0,0,16,256);skyTex.update(false);skyMat.emissiveTexture=skyTex;skyMat.diffuseColor=Color3.Black();skyMat.specularColor=Color3.Black();sky.material=skyMat;
addPuddles(scene);
// Diagnostic switch for distinguishing texture artifacts from shadow acne.
const groundShadows=document.querySelector<HTMLInputElement>('#ground-shadows')!;
function updateGroundShadows(){for(const mesh of scene.meshes)if(mesh.name.startsWith('ground '))mesh.receiveShadows=groundShadows.checked;}
groundShadows.addEventListener('change',updateGroundShadows);updateGroundShadows();
// The camera follows an independent collision body; no camera gravity or movement input.
const body=MeshBuilder.CreateBox('player-body',{size:1},scene);
body.isVisible=false;body.isPickable=false;
body.position.set(-5,.85,12);
camera.setTarget(new Vector3(-16,1.8,20));
body.ellipsoid=new Vector3(.40,.85,.40);
body.ellipsoidOffset=Vector3.Zero();
camera.position.copyFrom(body.position.add(new Vector3(0,.78,0)));
const lab=createLab(engine,canvas,scene);
let active=false, verticalVelocity=0, grounded=false, jumpBuffer=0, groundGrace=0;
const keys=new Set<string>();
const quality=document.querySelector<HTMLSelectElement>('#quality')!;
function applyQuality(){const scale=Number(quality.value);engine.setHardwareScalingLevel([1,1.25,1.6].includes(scale)?scale:1.25);}
quality.addEventListener('change',applyQuality);applyQuality();
document.querySelector<HTMLButtonElement>('#start')!.onclick=()=>{canvas.requestPointerLock();};
document.addEventListener('pointerlockchange',()=>{
 active=document.pointerLockElement===canvas;menu.hidden=active;
 keys.clear();jumpBuffer=0;
});
document.addEventListener('pointerlockerror',()=>{status.textContent='Не удалось захватить мышь. Повторите запуск.'});
document.addEventListener('mousemove',e=>{
 if(!active)return;
 if(!Number.isFinite(e.movementX)||!Number.isFinite(e.movementY))return;
 camera.rotation.y+=e.movementX*.002;
 camera.rotation.x=Math.max(-1.45,Math.min(1.45,camera.rotation.x+e.movementY*.002));
});
window.addEventListener('keydown',e=>{
 if(!active)return;
 if(['Space','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(e.code))e.preventDefault();
 if(!['Space','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight'].includes(e.code))return;
 keys.add(e.code);if(e.code==='Space'&&!e.repeat)jumpBuffer=.18;
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{keys.clear();jumpBuffer=0;});
const FIXED_DT=1/120;
let accumulator=0;
function step(dt:number){
 const yaw=camera.rotation.y;
 const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
 const right=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
 const length=Math.hypot(forward,right)||1;
 const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?10:6.5;
 const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*right)/length*speed*dt;
 const dz=(Math.cos(yaw)*forward-Math.sin(yaw)*right)/length*speed*dt;
 body.moveWithCollisions(new Vector3(dx,0,dz));
 body.computeWorldMatrix(true);
 // A short downward probe makes grounding independent of tiny collision displacements.
 const probe=new Ray(body.position.clone(),new Vector3(0,-1,0),.91);
 const floor=scene.pickWithRay(probe,mesh=>mesh!==body&&mesh.checkCollisions);
 const normal=floor?.getNormal(true);
 const supported=verticalVelocity<=0&&!!floor?.hit&&!!normal&&normal.y>.55;
 if(supported||grounded)groundGrace=.10;
 else groundGrace=Math.max(0,groundGrace-dt);
 if(jumpBuffer>0&&groundGrace>0){
  verticalVelocity=6.2;grounded=false;groundGrace=0;jumpBuffer=0;
 }else jumpBuffer=Math.max(0,jumpBuffer-dt);
 verticalVelocity=Math.max(-25,verticalVelocity-18*dt);
 const before=body.position.y, dy=verticalVelocity*dt;
 body.moveWithCollisions(new Vector3(0,dy,0));
 body.computeWorldMatrix(true);
 const actual=body.position.y-before;
 if(dy<0&&actual>dy+.0001){grounded=true;verticalVelocity=0;groundGrace=.10;}
 else {grounded=false;if(dy>0&&actual<dy-.0001)verticalVelocity=0;}
 if(body.position.y<-10){body.position.set(0,.85,-18);verticalVelocity=0;grounded=false;groundGrace=0;jumpBuffer=0;}
}
engine.runRenderLoop(()=>{
 if(lab.active){lab.render();return;}
 if(active){
  accumulator+=Math.min(engine.getDeltaTime()/1000,.05);
  while(accumulator>=FIXED_DT){step(FIXED_DT);accumulator-=FIXED_DT;}
 }else accumulator=0;
 camera.position.copyFrom(body.position.add(new Vector3(0,.78,0)));
 scene.render();
 document.querySelector('#fps')!.textContent=`${Math.round(engine.getFps())} FPS`;
 status.textContent=active?'V0.2.11 · '+(keys.has('ShiftLeft')||keys.has('ShiftRight')?'Бег':'Ходьба'):'V0.2.11';
});
window.addEventListener('resize',()=>engine.resize());
