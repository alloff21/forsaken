import './style.css';
import {Engine,Scene,UniversalCamera,Vector3,HemisphericLight,DirectionalLight,ShadowGenerator,Color4,Color3,Ray} from '@babylonjs/core';
import {buildFactory} from './map';
const canvas=document.querySelector<HTMLCanvasElement>('#world')!;
const menu=document.querySelector<HTMLElement>('#menu')!;
const status=document.querySelector<HTMLElement>('#status')!;
const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true});
const scene=new Scene(engine);scene.clearColor=new Color4(.55,.65,.69,1);scene.ambientColor=new Color3(.35,.38,.36);scene.collisionsEnabled=true;scene.gravity=new Vector3(0,-.18,0);scene.fogMode=Scene.FOGMODE_EXP2;scene.fogDensity=.003;scene.fogColor=new Color3(.55,.65,.69);
const camera=new UniversalCamera('player',new Vector3(0,1.8,-18),scene);camera.setTarget(new Vector3(0,1.8,10));camera.minZ=.08;camera.maxZ=450;camera.speed=.55;camera.inertia=.15;camera.angularSensibility=3000;camera.checkCollisions=true;camera.applyGravity=false;camera.ellipsoid=new Vector3(.35,.85,.35);camera.ellipsoidOffset=new Vector3(0,-.8,0);camera.keysUp=[87];camera.keysDown=[83];camera.keysLeft=[65];camera.keysRight=[68];
const ambient=new HemisphericLight('sky',new Vector3(0,1,0),scene);ambient.intensity=.8;const sun=new DirectionalLight('sun',new Vector3(-.6,-1,.4),scene);sun.position=new Vector3(90,120,-80);sun.intensity=2;const shadows=new ShadowGenerator(1024,sun);shadows.usePercentageCloserFiltering=true;
buildFactory(scene,shadows);
let active=false;
const quality=document.querySelector<HTMLSelectElement>('#quality')!;
function applyQuality(){engine.setHardwareScalingLevel(Number(quality.value));}quality.addEventListener('change',applyQuality);applyQuality();
document.querySelector<HTMLButtonElement>('#start')!.onclick=()=>{canvas.requestPointerLock();};
document.addEventListener('pointerlockchange',()=>{active=document.pointerLockElement===canvas;menu.hidden=active;if(active)camera.attachControl(canvas,true);else camera.detachControl();});
document.addEventListener('pointerlockerror',()=>{status.textContent='Не удалось захватить мышь. Повторите запуск.'});
// Vertical movement uses the same collision resolver as horizontal camera movement.
let verticalVelocity=0;
let jumpRequested=false;
window.addEventListener('keydown',e=>{
 if(active && e.code==='Space'){e.preventDefault();if(!e.repeat)jumpRequested=true;}
});
document.addEventListener('pointerlockchange',()=>{jumpRequested=false;});
scene.onBeforeRenderObservable.add(()=>{
 const dt=Math.min(engine.getDeltaTime()/1000,.033);
 const feet=camera.position.y+camera.ellipsoidOffset.y-camera.ellipsoid.y;
 const ray=new Ray(camera.position.clone(),new Vector3(0,-1,0),2);
 const hit=scene.pickWithRay(ray,mesh=>mesh.checkCollisions);
 const grounded=!!(hit?.hit && hit.pickedPoint && feet-hit.pickedPoint.y<=.08 && verticalVelocity<=0);
 if(grounded){verticalVelocity=0;if(active&&jumpRequested)verticalVelocity=5.2;}
 jumpRequested=false;
 verticalVelocity-=18*dt;
 // Camera collision input is applied by Babylon during camera update.
 camera.cameraDirection.y+=verticalVelocity*dt;
 if(camera.position.y<-10){camera.position.set(0,1.8,-18);verticalVelocity=0;}
});
engine.runRenderLoop(()=>{scene.render();document.querySelector('#fps')!.textContent=`${Math.round(engine.getFps())} FPS`;});window.addEventListener('resize',()=>engine.resize());