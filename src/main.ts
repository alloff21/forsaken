import {betaWeapons} from './betaWeapons';
import {controls} from './interface';
import {viewmodel} from './viewmodel';
import {createArena} from './arena';
import {Round,clock,victorySeconds} from './round';
import {createPatrol} from './patrol';
import {Match} from './match';
import {size,callsigns,spawn,levels,type SessionConfig} from './session';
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
function applyQuality(){
 const scale=Number(quality.value);
 engine.setHardwareScalingLevel([1,1.25,1.6].includes(scale)?scale:1.25);
 const shadowMap=shadows.getShadowMap();
 if(shadowMap)shadowMap.refreshRate=scale===1?1:scale===1.6?3:2;
}
quality.addEventListener('change',applyQuality);applyQuality();
const beta=document.documentElement.hasAttribute('data-beta');
const version=beta?'V0.7.0 β':'V0.5.15';
let models:Awaited<ReturnType<typeof import('./beta').loadBeta>>|undefined;
const patrol=createPatrol(scene,shadows,beta?(i,team)=>models!.create(i,team):undefined);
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
let round:Round|null=null;
const ui=controls(scene,beta?betaWeapons:undefined),hands=viewmodel(scene,camera);
const arena=createArena(scene,camera,id=>{
 if(!models)hands.pulse(id);
 models?.view.pulse();
},beta?i=>models!.fire(i):undefined);
if(beta){
 error.textContent='Загрузка бойцов и оружия…';
 import('./beta').then(m=>m.loadBeta(scene,camera,shadows)).then(result=>{
  models=result;start.disabled=false;error.textContent='';
 }).catch(e=>{
  console.error(e);error.textContent='Не удалось загрузить бойцов и оружие. Обновите страницу.';
 });
}
let low=0,lean=0,toggled=false;
function view(){
 camera.position.copyFrom(body.position).y+=.78-low*.44;
 camera.rotation.z=lean*.105;
 if(Math.abs(lean)>.005){
  const dir=new Vector3(Math.cos(camera.rotation.y)*Math.sign(lean),0,-Math.sin(camera.rotation.y)*Math.sign(lean));
  const reach=.26*Math.abs(lean);
  if(!scene.pickWithRay(new Ray(camera.position,dir,reach+.05),m=>m.checkCollisions,true)?.hit)camera.position.addInPlace(dir.scale(reach));
 }
}
let game:ReturnType<typeof arena.start>|null=null;
let held=false,clicked=false;
document.addEventListener('mousedown',e=>{
 if(!active)return;
 const busy=ui.busy;
 ui.click(e.button,true);
 if(!busy&&e.button===0&&round?.phase==='playing')held=clicked=true;
});
document.addEventListener('mouseup',e=>{ui.click(e.button,false);if(e.button===0)held=false;});
canvas.oncontextmenu=e=>e.preventDefault();
const timer=document.getElementById('timer')!;
const ready=document.getElementById('ready')!;
const count=document.getElementById('count')!;
const results=document.getElementById('results')!;
const setup=document.getElementById('setup')!;
function title(config:SessionConfig){
 return (config.mode==='team'?size(config)/2+' × '+size(config)/2+' · '+config.side.toUpperCase():'Каждый за себя')+' · '+levels[config.difficulty];
}
const victory=document.getElementById('victory')!;
const returnTime=document.getElementById('returnTime')!;
let victoryStart:number|null=null;
let series:Match|null=null,continuing=false,free=false;
const flight=Vector3.Zero();
const nextRound=document.getElementById('next')!;
nextRound.onclick=()=>{if(series&&!series.complete){pending=series.next();continuing=true;enter();}};
function showResults(){
 if(!round||!current||!game)return;
 if(!series||!traffic)return;
 const result=game.result();
 series.record(traffic.players,result.winner);
 nextRound.hidden=series.complete;
 const ranked=series.ranking;
 const wins=series.totals.map(p=>p.wins);
 const best=Math.max(...wins);
 const leaders=wins.flatMap((w,i)=>w===best?[callsigns[i]]:[]);
 const summary=current.mode==='team'?'Ваш состав '+wins[0]+' : '+wins.at(-1)+' соперники':
   best?'По победам · '+leaders.join(', ')+' ('+best+')':'Нет победителей';
 document.getElementById('series')!.textContent=(series.complete?'Итог матча':'После раунда '+series.played)+' · '+summary+
  (ranked[0].damage?' · MVP '+callsigns[ranked[0].i]:'');
 document.getElementById('stats')!.textContent=['Позывной   Очки  Урон  Точность',...ranked.map(p=>
  callsigns[p.i].padEnd(10)+String(p.score).padStart(4)+String(p.damage).padStart(6)+
  (p.shots?Math.round(p.hits*100/p.shots)+'%':'—').padStart(9))].join('\n');
 const final=series.complete&&series.played>1;
 const top=current.mode==='team'?wins[0]===wins.at(-1):leaders.length>1;
 const outcome=top?'Ничья':wins[0]===best?'Победа':'Поражение';
 document.getElementById('outcome')!.textContent=final?outcome+' в матче':result.outcome;
 document.getElementById('score')!.textContent=(final?'Раунд '+series.played+' · '+result.outcome+' · ':'')+result.detail;
 menu.hidden=false;
 resume.hidden=true;
 setup.hidden=true;
 results.hidden=false;
 document.getElementById('summary')!.textContent=title(current);
 document.getElementById('duration')!.textContent=clock(round.elapsed);
 document.getElementById('distance')!.textContent=Math.round(round.distance)+' м';
}
document.getElementById('repeat')!.onclick=()=>{continuing=false;pending=series?.initial;enter();};
document.getElementById('back')!.onclick=()=>{
 results.hidden=true;setup.hidden=false;error.textContent='';
};
let pending:SessionConfig|null|undefined;
const select=(id:string)=>document.querySelector<HTMLSelectElement>('#'+id)!;
const bots=select('bots'),seconds=select('seconds'),rounds=select('rounds');
function describe(){
 const explore=mode.value==='explore',team=mode.value==='team';
 for(const id of ['sideRow','swapRow'])document.getElementById(id)!.hidden=!team;
 for(const id of ['rules','levelRow'])document.getElementById(id)!.hidden=explore;
 start.textContent=explore?'Исследовать завод':'Начать тренировку';
 const n=Number(bots.value)+1;
 document.querySelector('#description')!.textContent=explore?'Свободная прогулка по заводу без ботов.':
  (team?n/2+' × '+n/2:'Каждый за себя · '+n+' участников')+'   /   '+rounds.value+' × '+clock(Number(seconds.value))+
  (beta&&team?'. Старт с разных сторон завода. ':'. ')+'Побеждает '+(team?'последняя команда':'последний участник')+', по таймеру — лидер среди выживших.';
}
function choices(){
 const n=Number(bots.value)||9;
 bots.replaceChildren();
 for(let i=1;i<=9;i+=mode.value==='team'?2:1)bots.add(new Option(String(i),String(i)));
 bots.value=String(mode.value==='team'?n|1:n);describe();
}
mode.onchange=choices;bots.onchange=seconds.onchange=rounds.onchange=describe;choices();
function lockFailed(){
 pending=undefined;continuing=false;
 error.textContent='Не удалось захватить мышь. Нажмите кнопку ещё раз.';
}
function enter(){
 (models??hands).audioStart();
 error.textContent='';
 canvas.requestPointerLock()?.catch(lockFailed);
}
start.onclick=()=>{
 continuing=false;
 pending=mode.value==='explore'?null:{
  perimeter:beta,mode:mode.value==='team'?'team':'royale',side:side.value==='ct'?'ct':'t',
  bots:Number(bots.value),rounds:Number(rounds.value),seconds:Number(seconds.value),swap:document.querySelector<HTMLInputElement>('#swap')!.checked,
  difficulty:level.value as SessionConfig['difficulty']
 };
 enter();
};
resume.onclick=()=>{pending=undefined;enter();};
document.addEventListener('pointerlockchange',()=>{
 active=document.pointerLockElement===canvas;
 menu.hidden=active;
 for(const id of ['hud','cross'])document.getElementById(id)!.hidden=!active;
 held=clicked=false;keys.clear();jumpBuffer=0;accumulator=0;
 if(active&&pending!==undefined){
  current=pending;pending=undefined;
  if(!continuing)series=current?new Match(current):null;
  continuing=false;free=false;
  if(current)current={...current,seed:Math.floor(Math.random()*65536)};
  round=current?new Round(current.seconds):null;
  results.hidden=true;setup.hidden=false;
  traffic=patrol.start(current);
  const inv=ui.reset(current,traffic);
  if(beta)inv.index=1;
  toggled=false;low=lean=0;body.ellipsoid.y=.85;body.ellipsoidOffset.y=0;
  game=current&&traffic?arena.start(current,traffic,inv):null;
  const point=current?spawn(current):{x:-5,z:12,yaw:Math.atan2(-11,8)};
  body.position.set(point.x,.85,point.z);body.computeWorldMatrix(true);
  camera.rotation.set(0,point.yaw,0);
  grounded=false;groundGrace=0;verticalVelocity=0;
  match.hidden=!current;
  resume.hidden=false;
  match.textContent=current&&series?title(current)+' · '+(series.played+1)+'/'+current.rounds:'';
  resume.textContent='Продолжить · '+(current?title(current):'Исследование');
 }
 if(active)round?.resume(performance.now());
 else{
  arena.hide();ui.hide();(models?.view??hands).hide();
  round?.pause(performance.now());
  ready.hidden=timer.hidden=true;
  if(round?.phase==='finished'){
   if(game?.result().outcome==='Победа'){
    victoryStart=performance.now();
    menu.hidden=true;
    victory.hidden=false;
   }else showResults();
  }
 }
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&active)document.exitPointerLock();
});
document.addEventListener('pointerlockerror',lockFailed);
document.addEventListener('mousemove',e=>{
 if(!active)return;
 if(!Number.isFinite(e.movementX)||!Number.isFinite(e.movementY))return;
 if(ui.mouse(e.movementX,e.movementY))return;
 camera.rotation.y+=e.movementX*.002;
 camera.rotation.x=Math.max(-1.45,Math.min(1.45,camera.rotation.x+e.movementY*.002));
});
window.addEventListener('keydown',e=>{
 if(!active)return;
 if(e.metaKey||e.altKey)return;
 if(e.code==='KeyG'&&traffic&&!traffic.players[0].hp&&!e.repeat){
  free=!free;flight.copyFrom(camera.position);return;
 }
 const move=['Space','KeyW','KeyA','KeyS','KeyD','ShiftLeft','ShiftRight','ControlLeft','ControlRight','KeyQ','KeyE'];
 if(!move.includes(e.code)&&!['Tab','KeyV','KeyB','KeyM','KeyF','KeyR','KeyC','Enter'].includes(e.code)&&!/^Digit[1-6]$|^Arrow/.test(e.code))return;
 e.preventDefault();
 if(e.repeat)return;
 ui.key(e.code,true,body.position);
 if(ui.busy){held=clicked=false;keys.clear();jumpBuffer=0;return;}
 if(e.code==='KeyC')toggled=!toggled;
 if(!move.includes(e.code))return;
 keys.add(e.code);if(e.code==='Space'&&round?.phase!=='ready')jumpBuffer=.18;
});
window.addEventListener('keyup',e=>{
 keys.delete(e.code);
 if(active)ui.key(e.code,false,body.position);
});
window.addEventListener('blur',()=>{held=clicked=false;keys.clear();jumpBuffer=0;ui.close();});
const FIXED_DT=1/120;
// Babylon leaves a small clearance above a surface after a collision.
const FLOOR_CLEARANCE=Engine.CollisionsEpsilon*10*body.ellipsoid.y+1e-5;
let accumulator=0;
function step(dt:number){
 if(traffic&&!traffic.players[0].hp){
  if(free){
   const f=Number(keys.has('KeyW'))-Number(keys.has('KeyS')),s=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
   const up=Number(keys.has('Space'))-Number(keys.has('ControlLeft')||keys.has('ControlRight'));
   const a=camera.rotation.y;
   flight.addInPlaceFromFloats(dt*10*(Math.sin(a)*f+Math.cos(a)*s),dt*10*up,dt*10*(Math.cos(a)*f-Math.sin(a)*s));
   flight.y=Math.max(-3.8,Math.min(50,flight.y));
   for(const axis of ['x','z'] as const)flight[axis]=Math.max(-174,Math.min(174,flight[axis]));
  }
  traffic.advance(body.position,dt);
  return;
 }
 const yaw=camera.rotation.y;
 const crouch=toggled||keys.has('ControlLeft')||keys.has('ControlRight');
 const target=Number(crouch);
 if(low!==target){
  const blocked=!crouch&&scene.pickWithRay(new Ray(body.position,Vector3.Up(),.91),m=>m.checkCollisions,true)?.hit;
  if(!blocked)low=Math.max(0,Math.min(1,low+(crouch?1:-1)*dt*6));
  body.ellipsoid.y=.85-.21*low;body.ellipsoidOffset.y=-.21*low;
 }
 lean+=(Number(keys.has('KeyE'))-Number(keys.has('KeyQ'))-lean)*dt*13;
 const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
 const right=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
 const length=Math.hypot(forward,right)||1;
 const speed=low>.05?3:keys.has('ShiftLeft')||keys.has('ShiftRight')?10:6.5;
 const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*right)/length*speed*dt;
 const dz=(Math.cos(yaw)*forward-Math.sin(yaw)*right)/length*speed*dt;
 if(!dx&&!dz&&grounded&&!jumpBuffer){
  traffic?.advance(body.position,dt);
  return;
 }
 const horizontal=new Vector3(dx,0,dz);
 traffic?.move(body.position,horizontal);
 const {x,z}=body.position;
 body.moveWithCollisions(horizontal);
 if(round)round.distance+=Math.hypot(body.position.x-x,body.position.z-z);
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
 if(grounded&&supported&&normal.y>.99999&&Math.abs(floor.distance-.85)<=FLOOR_CLEARANCE)return;
 verticalVelocity=Math.max(-25,verticalVelocity-18*dt);
 const before=body.position.y, dy=verticalVelocity*dt;
 body.moveWithCollisions(new Vector3(0,dy,0));
 body.computeWorldMatrix(true);
 const actual=body.position.y-before;
 if(dy<0&&actual>dy+.0001){grounded=true;verticalVelocity=0;groundGrace=.10;}
 else {grounded=false;if(dy>0&&actual<dy-.0001)verticalVelocity=0;}
 if(body.position.y<-10){body.position.set(0,.85,-18);verticalVelocity=0;grounded=false;groundGrace=0;jumpBuffer=0;}
}
const fps=document.querySelector<HTMLElement>('#fps')!;
const frameSamples:number[]=[];
let previousFrame=performance.now(),lastMeter=0,lastMenuFrame=0;
engine.runRenderLoop(()=>{
 const now=performance.now();
 const frameTime=(now-previousFrame)/1000;
 previousFrame=now;
 if(victoryStart!==null){
  const seconds=victorySeconds(victoryStart,now);
  returnTime.textContent='До итогов · '+seconds+' с';
  if(!seconds){
   victoryStart=null;
   victory.hidden=true;
   showResults();
  }
 }
 if(active){
  const dt=round?round.advance(now):engine.getDeltaTime()/1000;
  accumulator+=Math.min(dt,.05);
  while(accumulator>=FIXED_DT){step(FIXED_DT);accumulator-=FIXED_DT;}
  view();
  if(round&&traffic&&game){
   const alive=traffic.players[0].hp>0;
   patrol.update(traffic,body.position,camera.rotation.y,dt,low,lean,grounded);
   if(alive&&ui.preview>=0)(models?.view??hands).preview(ui.preview,now);
   else if(alive&&!ui.busy)(models?.view??hands).update(ui.inv,Math.min(.05,dt),ui.zoom,['KeyW','KeyS','KeyA','KeyD'].some(k=>keys.has(k)));
   else (models?.view??hands).hide();
   if(round.phase==='playing'&&game.update(dt,body.position,!ui.busy&&(held||clicked),low,free))round.finish();
   if(free)camera.position.copyFrom(flight);
   clicked=false;

   ready.hidden=round.phase!=='ready';
   timer.hidden=round.phase!=='playing';
   if(!ready.hidden)count.textContent=String(round.seconds);
   if(!timer.hidden){
    timer.textContent=clock(round.seconds);
    timer.classList.toggle('urgent',round.seconds<=10);
   }
   if(round.phase==='finished'){
    active=false;
    document.exitPointerLock();
   }
  }
  ui.tick(body.position,camera.rotation.y,dt);
 }else accumulator=0;
 if(traffic&&(active||round?.phase==='finished'))patrol.falls(traffic,frameTime);

 if(!beta||models&&(active||victoryStart!==null||now-lastMenuFrame>600)){
  scene.render();lastMenuFrame=now;
 }
 if(active&&frameTime>0&&frameSamples.length<512)frameSamples.push(frameTime*1000);
 if(!active)frameSamples.length=0;
 if(now-lastMeter>=1000&&frameSamples.length){
  frameSamples.sort((a,b)=>a-b);
  const p95=frameSamples[Math.ceil(frameSamples.length*.95)-1];
  fps.textContent=Math.round(engine.getFps())+' FPS · p95 '+p95.toFixed(1)+' мс';
  lastMeter=now;frameSamples.length=0;
 }
 status.textContent=active?version+' · '+(low>.5?'Присед':keys.has('ShiftLeft')||keys.has('ShiftRight')?'Бег':'Ходьба'):version;
});
window.addEventListener('resize',()=>engine.resize());
