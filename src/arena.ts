import {Color3,MeshBuilder,Ray,Vector3,type Scene,type UniversalCamera} from '@babylonjs/core';
import {hit,standings,type createTraffic,type SessionConfig} from './session';

type Traffic=ReturnType<typeof createTraffic>;
const pace={beginner:2.6,easy:2.2,normal:1.8,hard:1.5,expert:1.2};

export function createArena(scene:Scene,camera:UniversalCamera){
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
 function start(config:SessionConfig,traffic:Traffic){
  const {players,bots}=traffic,me=players[0];
  const team=config.mode==='team';
  const next=players.map((_,i)=>i?1+i*.27:0);
  const positions=players.map(()=>Vector3.Zero());
  let time=0,flash=0,marker=0,message=0;
  let board=standings(players);
  function label(i:number){return i?'Бот '+i:'Вы';}
  function scores(){
   if(!team)return 'В игре · '+board.remaining+' / 10';
   const ct=board.teams.get('ct')!,t=board.teams.get('t')!;
   return 'CT '+ct.score+' — '+t.score+' T  ·  В игре '+ct.alive+' : '+t.alive;
  }
  function report(text:string){
   notice.textContent=text;message=time+1.4;
  }
  // Test finite game-space volumes, then the factory collision geometry.
  function pulse(i:number,origin:Vector3,dir:Vector3,range:number){
   let target=-1,length=range;
   for(const [j,p] of players.entries()){
    if(i===j||!p.hp)continue;
    const diff=positions[j].subtract(origin);
    const along=Vector3.Dot(diff,dir);
    if(along<=0)continue;
    const offset=diff.subtract(dir.scale(along));
    const radius=Math.abs(offset.y)>.54?.18:.32;
    if(Math.abs(offset.y)>.88||Math.hypot(offset.x,offset.z)>radius)continue;
    if(along<length){target=j;length=along;}
   }
   const wall=scene.pickWithRay(new Ray(origin,dir,length),mesh=>mesh.checkCollisions);
   if(wall?.hit&&wall.distance<length){target=-1;length=wall.distance;}
   const end=origin.add(dir.scale(length));
   const line=traces[i];
   line.color=Color3.FromHexString(i===0?'#fff5b0':players[i].team===me.team?'#61ceff':'#ff743a');
   const from=origin.add(new Vector3(0,i?0:-.16,0));
   MeshBuilder.CreateLines(line.name,{points:[from,end],instance:line},scene);
   line.setEnabled(true);
   if(target<0)return;
   const victim=players[target];
   if(!hit(players[i],victim)){
    if(!i)report('Союзник');
    return;
   }
   if(!target)flash=time+.32;
   if(!i){marker=time+.18;report(label(target)+' · '+victim.hp+' HP');}
   if(!victim.hp){
    board=standings(players);
    report(label(i)+'  ›  '+label(target)+(i?'':'   +1'));
   }
  }
  function update(dt:number,body:Vector3,fire:boolean){
   time+=dt;
   positions[0].copyFrom(body);
   for(const b of bots)positions[b.index].set(b.pose.x,.97,b.pose.z);
   for(const [i,p] of players.entries()){
    if(board.finished)break;
    const bot=bots[i-1];
    if(!p.hp||time<next[i]){
     if(bot&&time>next[i]-pace[config.difficulty]+.65)bot.facing=null;
     continue;
    }
    if(!i){
     if(!fire)continue;
     next[0]=time+.2;
     camera.getViewMatrix(true);
     pulse(0,camera.position,camera.getForwardRay().direction,105);
     continue;
    }
    const origin=positions[i].add(new Vector3(0,.35,0));
    let closest=44,enemy=-1;
    for(const [j,other] of players.entries()){
     if(!other.hp||other.team===p.team)continue;
     const d=Vector3.Distance(origin,positions[j]);
     if(d<closest){closest=d;enemy=j;}
    }
    if(enemy<0){next[i]=time+.45;bot.facing=null;continue;}
    const direction=positions[enemy].subtract(origin).normalize();
    bot.facing=Math.atan2(direction.x,direction.z);
    next[i]=time+pace[config.difficulty];
    pulse(i,origin,direction,closest+.01);
   }
   for(const [i,line] of traces.entries()){
    if(time>=next[i]-(i?pace[config.difficulty]:.2)+.09)line.setEnabled(false);
   }
   const ally=!me.hp&&bots.find(b=>b.member.hp&&b.member.team===me.team);
   if(ally)camera.position.copyFrom(positions[ally.index]).addInPlaceFromFloats(0,1.3,0);
   panel.hidden=false;
   panel.textContent=(me.hp?me.hp+' HP':'Вы выбыли')+'   ·   Очки '+me.score+'   ·   '+scores();
   panel.classList.toggle('low',me.hp<=30);
   damage.hidden=time>=flash;
   cross.hidden=!me.hp;
   cross.classList.toggle('hit',time<marker);
   if(ally&&time>=message)notice.textContent='Наблюдение · '+label(ally.index);
   notice.hidden=!ally&&time>=message;
   return board.finished||(!team&&!me.hp);
  }
  function result(){
   return {outcome:board.outcome,detail:scores()+' · Ваши очки '+me.score};
  }
  return {update,result};
 }
 return {start,hide};
}
