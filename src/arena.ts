import type {Inventory} from './equipment';
import {Color3,MeshBuilder,Ray,Vector3,type Scene,type UniversalCamera} from '@babylonjs/core';
import {callsigns,type Zone,hit,standings,type createTraffic,type SessionConfig} from './session';

type Traffic=ReturnType<typeof createTraffic>;
const names:Record<Zone,string>={head:'Голова',chest:'Грудь',abdomen:'Живот',leg:'Нога',arm:'Рука'};
const pace={beginner:2.6,easy:2.2,normal:1.8,hard:1.5,expert:1.2};

export function createArena(scene:Scene,camera:UniversalCamera,onPulse:(i:number)=>void,botFire?:(i:number)=>boolean){
 const panel=document.getElementById('vitals')!;
 const notice=document.getElementById('notice')!;
 const damage=document.getElementById('damage')!;
 const cross=document.getElementById('cross')!;
 const traces=Array.from({length:10},(_,i)=>{
  const line=MeshBuilder.CreateLines('pulse '+i,{points:[Vector3.Zero(),Vector3.Up()],updatable:true},scene);
  line.isPickable=false;
  line.setEnabled(false);
  return line;
 });
 function hide(){
  panel.hidden=notice.hidden=damage.hidden=true;
  cross.classList.remove('hit');
  for(const line of traces)line.setEnabled(false);
 }
 function start(config:SessionConfig,traffic:Traffic,inv:Inventory){
  const {players,bots}=traffic,me=players[0];
  const team=config.mode==='team';
  const next=players.map((_,i)=>i?1+i*.27:0);
  const until=players.map(()=>0);
  const turns=players.map((_,i)=>(i+(config.seed??0))%8);
  const positions=players.map(()=>Vector3.Zero());
  let time=0,flash=0,marker=0,message=0;
  let board=standings(players);
  function label(i:number){return callsigns[i];}
  function scores(){
   if(!team)return 'В игре · '+board.remaining+' / '+players.length;
   const ct=board.teams.get('ct')!,t=board.teams.get('t')!;
   return 'CT '+ct.score+' — '+t.score+' T  ·  В игре '+ct.alive+' : '+t.alive;
  }
  function report(text:string){
   notice.textContent=text;message=time+1.4;
  }
  // The closest surface wins, including scenery and protected teammates.
  function pulse(i:number,origin:Vector3,dir:Vector3,range:number){
   players[i].shots++;
   // Avoid evaluating a whole articulated rig for a ray that misses its bounds.
   const candidates=positions.map((center,j)=>{
    if(i===j||!players[j].hp)return false;
    const offset=center.subtract(origin);
    const along=Math.max(0,Math.min(range,Vector3.Dot(offset,dir)));
    return offset.subtractInPlace(dir.scale(along)).lengthSquared()<2.25;
   });
   const pick=scene.pickWithRay(new Ray(origin,dir,range),mesh=>{
    if(mesh.checkCollisions)return true;
    const id=mesh.metadata?.actor;
    if(!candidates[id]||!mesh.isEnabled())return false;
    mesh.computeWorldMatrix(true);
    return true;
   });
   const mesh=pick?.pickedMesh;
   const target:number=mesh?.metadata?.actor??-1;
   const length=pick?.hit?pick.distance:range;
   const end=origin.add(dir.scale(length));
   const line=traces[i];
   until[i]=time+.09;
   line.color=Color3.FromHexString(i===0?inv.kit.color:players[i].team===me.team?'#61ceff':'#ff743a');
   const from=origin.add(new Vector3(0,i?0:-.16,0));
   MeshBuilder.CreateLines(line.name,{points:[from,end],instance:line},scene);
   line.setEnabled(!config.perimeter);
   if(target<0)return;
   const victim=players[target];
   let zone:Zone=mesh!.metadata.zone;

   if(!hit(players[i],victim,zone)){
    if(!i)report('Союзник');
    return;
   }
   if(!target)flash=time+.32;
   if(!i){marker=time+.18;report(names[zone]+' · '+victim.hp+' HP');}
   if(!victim.hp){
    board=standings(players);
    report(label(i)+'  ›  '+label(target)+(i?'':' · '+names[zone]+'   +1'));
   }
  }
  function update(dt:number,body:Vector3,fire:boolean,low:number,free:boolean){
   inv.tick(dt);
   time+=dt;
   positions[0].copyFrom(body).y-=low*.4;
   for(const b of bots)positions[b.index].set(b.pose.x,.97+b.ground+b.lift,b.pose.z);
   for(const [i,p] of players.entries()){
    if(board.finished)break;
    const bot=bots[i-1];
    if(!p.hp||time<next[i])continue;
    if(!i){
     if(!fire||!inv.fire())continue;
     onPulse(inv.index);
     camera.getViewMatrix(true);
     pulse(0,camera.position,camera.getForwardRay().direction,inv.kit.range);
     continue;
    }
    const origin=positions[i].add(new Vector3(0,.35,0));
    const enemy=bot.target;
    if(enemy<0||!players[enemy].hp)continue;
    const closest=Vector3.Distance(origin,positions[enemy]);
    if(closest>32)continue;
    // Vary the point on the visible figure across successive bot turns.
    const aim=positions[enemy].subtract(origin);
    aim.y+=[.31,.1,-.28,.4,.03,.24,-.44,.7][turns[i]++%8];
    const variance={beginner:.75,easy:.54,normal:.36,hard:.22,expert:.12}[config.difficulty]*
     (1+Number(bot.running)*.25+bot.lift+Math.max(0,closest-16)*.014);
    aim.x+=Math.sin(turns[i]*11.6+i)*variance;
    aim.z+=Math.cos(turns[i]*3.7-i)*variance;
    const direction=aim.normalize();
    bot.facing=Math.atan2(direction.x,direction.z);
    if(botFire&&!botFire(i))continue;
    next[i]=time+pace[config.difficulty];
    pulse(i,origin,direction,closest+.8);
   }
   for(const [i,line] of traces.entries()){
    if(i>=until.length||time>=until[i])line.setEnabled(false);
   }
   const ally=!free&&!me.hp&&bots.find(b=>b.member.hp&&b.member.team===me.team);
   if(!free&&!me.hp&&!ally){
    camera.position.copyFrom(body).addInPlaceFromFloats(0,2.1,0);
    camera.rotation.x=1.35;
   }
   if(ally)camera.position.copyFrom(positions[ally.index]).addInPlaceFromFloats(0,1.3,0);
   panel.hidden=false;
   const line=(me.hp?me.hp+' HP':free?'Полёт · G':'Камера · G')+'   ·   Очки '+me.score+'   ·   '+scores();
   if(panel.textContent!==line)panel.textContent=line;
   panel.classList.toggle('low',me.hp<=30);
   damage.hidden=time>=flash;
   cross.hidden=!me.hp;
   cross.classList.toggle('hit',time<marker);
   if(ally&&time>=message)notice.textContent='Наблюдение · '+label(ally.index);
   notice.hidden=!ally&&time>=message;
   return board.finished;
  }
  function result(){
   return {winner:board.winner,outcome:board.outcome,detail:scores()+' · Ваши очки '+me.score};
  }
  return {update,result};
 }
 return {start,hide};
}
