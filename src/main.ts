import {createPatrol} from './patrol';
import {spawn,levels,type SessionConfig} from './session';
import {daylight,skyDome} from './daylight';
import './style.css';
import {Engine,Scene,UniversalCamera,Vector3,Color4,Color3,MeshBuilder,Ray,ShaderMaterial} from '@babylonjs/core';
import {addPuddles} from './puddles';
import {buildFactory} from './map';
const canvas=document.querySelector<HTMLCanvasElement>('#world')!;
const menu=document.querySelector<HTMLElement>('#menu')!;
const status=document.querySelector<HTMLElement>('#status')!;
const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true});
const scene=new Scene(engine);scene.clearColor=new Color4(.55,.65,.69,1);scene.ambientColor=new Color3(.35,.38,.36);scene.collisionsEnabled=true;scene.gravity=new Vector3(0,-.18,0);scene.fogMode=Scene.FOGMODE_EXP2;scene.fogDensity=.003;scene.fogColor=new Color3(.55,.65,.69);
const camera=new UniversalCamera('player',new Vector3(0,1.8,-18),scene);camera.setTarget(new Vector3(0,1.8,10));camera.minZ=.025;camera.maxZ=450;camera.speed=.55;camera.inertia=.15;camera.angularSensibility=3000;camera.checkCollisions=false;camera.applyGravity=false;camera.ellipsoid=new Vector3(.35,.85,.35);camera.ellipsoidOffset=new Vector3(0,-.8,0);camera.keysUp=[87];camera.keysDown=[83];camera.keysLeft=[65];camera.keysRight=[68];
const shadows=daylight(scene);
buildFactory(scene,shadows);
skyDome(scene);
addPuddles(scene);
// Diagnostic switch for distinguishing texture artifacts from shadow acne.
const groundShadows=document.querySelector<HTMLInputElement>('#ground-shadows')!;
function updateGroundShadows(){
 for(const mat of scene.materials)if(mat instanceof ShaderMaterial&&['pilot nonperiodic terrain','permanent meadow'].includes(mat.name))mat.setFloat('shadeStrength',Number(groundShadows.checked));
 for(const mesh of scene.meshes)if(mesh.name.startsWith('ground '))mesh.receiveShadows=groundShadows.checked;}
groundShadows.addEventListener('change',updateGroundShadows);updateGroundShadows();
// The camera follows an independent collision body; no camera gravity or movement input.
const body=MeshBuilder.CreateBox('player-body',{size:1},scene);
body.isVisible=false;body.isPickable=false;
body.position.set(-5,.85,12);
camera.setTarget(new Vector3(-16,1.8,20));
body.ellipsoid=new Vector3(.40,.85,.40);
body.ellipsoidOffset=Vector3.Zero();
camera.position.copyFrom(body.position.add(new Vector3(0,.78,0)));
let active=false, verticalVelocity=0, grounded=false, jumpBuffer=0, groundGrace=0;
const keys=new Set<string>();
const quality=document.querySelector<HTMLSelectElement>('#quality')!;
function applyQuality(){const scale=Number(quality.value);engine.setHardwareScalingLevel([1,1.25,1.6].includes(scale)?scale:1.25);}
quality.addEventListener('change',applyQuality);applyQuality();
const patrol=createPatrol(scene,shadows);
const mode=document.querySelector<HTMLSelectElement>('#mode')!;
const side=document.querySelector<HTMLSelectElement>('#side')!;
const level=document.querySelector<HTMLSelectElement>('#level')!;
const resume=document.querySelector<HTMLButtonElement>('#resume')!;
const start=document.querySelector<HTMLButtonElement>('#start')!;
const match=document.querySelector<HTMLElement>('#match')!;
const error=document.querySelector<HTMLElement>('#error')!;
for(const [id,title] of Object.entries(levels))level.add(new Option(title,id));
level.value='normal';
let current:SessionConfig|null=null;
let traffic:ReturnType<typeof patrol.start>=null;
let elapsed=0;
let pending:SessionConfig|null|undefined;
function describe(){
 const explore=mode.value==='explore';
 document.querySelector<HTMLElement>('#sideRow')!.hidden=mode.value!=='team';
 document.querySelector<HTMLElement>('#levelRow')!.hidden=explore;
 start.textContent=explore?'Исследовать завод':'Начать тренировку';
 document.querySelector('#description')!.textContent=explore?'Свободная прогулка по заводу без ботов.':
  (mode.value==='team'?'Вы, 4 союзника и 5 соперников. ':'Вы и 9 независимых соперников. ')+
  'Проверка расстановки без боя. Сложность меняет скорость патрулей.';
}
mode.onchange=describe;describe();
function lockFailed(){
 pending=undefined;
 error.textContent='Не удалось захватить мышь. Нажмите кнопку ещё раз.';
}
function enter(){
 error.textContent='';
 canvas.requestPointerLock()?.catch(lockFailed);
}
start.onclick=()=>{
 pending=mode.value==='explore'?null:{
  mode:mode.value==='team'?'team':'royale',side:side.value==='ct'?'ct':'t',
  difficulty:level.value as SessionConfig['difficulty']
 };
 enter();
};
resume.onclick=()=>{pending=undefined;enter();};
document.addEventListener('pointerlockchange',()=>{
 active=document.pointerLockElement===canvas;
 menu.hidden=active;
 for(const id of ['hud','cross'])document.getElementById(id)!.hidden=!active;
 keys.clear();jumpBuffer=0;accumulator=0;
 if(active&&pending!==undefined){
  current=pending;pending=undefined;elapsed=0;
  traffic=patrol.start(current);
  const point=current?spawn(current):{x:-5,z:12,yaw:Math.atan2(-11,8)};
  body.position.set(point.x,.85,point.z);body.computeWorldMatrix(true);
  camera.rotation.set(0,point.yaw,0);
  grounded=false;groundGrace=0;verticalVelocity=0;
  match.hidden=!current;
  resume.hidden=false;
  resume.textContent='Продолжить · '+(current?(current.mode==='team'?'5 × 5 · '+current.side.toUpperCase():'Каждый за себя'):'Исследование');
 }
});
document.addEventListener('pointerlockerror',lockFailed);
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
// Babylon leaves a small clearance above a surface after a collision.
const FLOOR_CLEARANCE=Engine.CollisionsEpsilon*10*body.ellipsoid.y+1e-5;
let accumulator=0;
function step(dt:number){
 const yaw=camera.rotation.y;
 const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
 const right=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
 const length=Math.hypot(forward,right)||1;
 const speed=keys.has('ShiftLeft')||keys.has('ShiftRight')?10:6.5;
 const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*right)/length*speed*dt;
 const dz=(Math.cos(yaw)*forward-Math.sin(yaw)*right)/length*speed*dt;
 const horizontal=new Vector3(dx,0,dz);
 traffic?.move(body.position,horizontal);
 body.moveWithCollisions(horizontal);
 traffic?.advance(body.position,dt);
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
 // Reapplying gravity across this gap made the camera bounce every four ticks.
 // Probe after horizontal movement so slopes and ledges still use the solver.
 if(grounded&&supported&&normal.y>.99999&&Math.abs(floor.distance-body.ellipsoid.y)<=FLOOR_CLEARANCE)return;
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
 if(active){
  accumulator+=Math.min(engine.getDeltaTime()/1000,.05);
  while(accumulator>=FIXED_DT){step(FIXED_DT);elapsed+=FIXED_DT;accumulator-=FIXED_DT;}
  if(current&&traffic){
   patrol.update(traffic);
   const name=current.mode==='team'?'5 × 5 · '+current.side.toUpperCase():'Каждый за себя';
   match.textContent=name+' · '+levels[current.difficulty]+' · '+Math.floor(elapsed/60)+':'+String(Math.floor(elapsed%60)).padStart(2,'0');
  }
 }else accumulator=0;
 camera.position.copyFrom(body.position.add(new Vector3(0,.78,0)));
 scene.render();
 document.querySelector('#fps')!.textContent=`${Math.round(engine.getFps())} FPS`;
 status.textContent=active?'V0.3.1 · '+(keys.has('ShiftLeft')||keys.has('ShiftRight')?'Бег':'Ходьба'):'V0.3.1';
});
window.addEventListener('resize',()=>engine.resize());
