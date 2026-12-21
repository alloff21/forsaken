import type {Order} from './orders';
export type Mode = 'team' | 'royale';
export type Difficulty = 'beginner'|'easy'|'normal'|'hard'|'expert';
export interface SessionConfig { perimeter?:boolean; mode: Mode; difficulty: Difficulty; side: 'ct'|'t'; bots?:number; seconds?:number; rounds?:number; swap?:boolean; seed?:number; }
export interface Participant { id: string; human: boolean; team: string; hp:number; score:number; shots:number; hits:number; damage:number; }
export const callsigns=['Вы','Иней','Ястреб','Норд','Рысь','Филин','Гром','Искра','Кедр','Вихрь'];
export function size(config:SessionConfig){
 const n=config.bots??9;
 if(!Number.isInteger(n)||n<1||n>9)return 10;
 return n+1-(config.mode==='team'&&n%2===0?1:0);
}
export function roster(config: SessionConfig): Participant[] {
 return Array.from({length:size(config)},(_,i)=>({hp:100,shots:0,hits:0,damage:0,score:0,id:i===0?'player':`bot-${i}`,human:i===0,team:config.mode==='royale'?`solo-${i}`:i<size(config)/2?config.side:config.side==='ct'?'t':'ct'}));
}
export const levels = {
 beginner:'Новичок', easy:'Лёгкая', normal:'Средняя', hard:'Сложная', expert:'Эксперт'
};
const speeds:Record<Difficulty,number>={beginner:1.15,easy:1.4,normal:1.65,hard:1.9,expert:2.15};

// The east and west approaches are separated by the factory halls.
// Solo starts alternate between far ends before filling in the perimeter.
export function deployment(config:SessionConfig,index:number){
 if(config.mode==='royale'){
  const [x,z]=[[-150,-46],[150,46],[40,-148],[-40,110],[-145,88],[145,-106],
   [-43,-148],[80,108],[-150,18],[150,-25]][index];
  return {x,z,yaw:Math.atan2(-x,-z)};
 }
 const half=size(config)/2,slot=index%half;
 const west=(index<half)===(config.side==='ct');
 const flank=(config.seed??0)%2?1:-1;
 return {x:(west?-1:1)*(slot?146-2*(slot%2):159),
  z:flank*46+[0,-3,3,-6,6][slot],yaw:(west?1:-1)*Math.PI/2};
}
export function spawn(config:SessionConfig){
 if(config.perimeter)return deployment(config,0);
 if(config.mode==='royale')return {x:0,z:0,yaw:0};
 return config.side==='ct'?{x:0,z:-45,yaw:0}:{x:0,z:45,yaw:Math.PI};
}

// Each patrol stays in its own lane on one arm of the factory crossroads.
// Evaluate from simulation time so a pause or render-rate change cannot shift a route.
export function patrol(config:SessionConfig,index:number,seconds:number){
 const solo=config.mode==='royale';
 if(!solo&&index>=size(config)/2)index+=5-size(config)/2;
 const slot=solo?Math.floor(index/4):index%5;
 const arm=solo?index%4:Number((index<5)===(config.side==='t'));
 const lane=solo?slot*3-3:[0,-4,2,4,-2][slot];
 const start=solo?13+slot*8:33+slot;
 const travel=seconds*speeds[config.difficulty]*(1+slot*.045);
 const span=solo?35:30;
 const phase=(start-7+(solo?travel:-travel)+span*2)%(span*2);
 const cycle=phase<0?phase+span*2:phase;
 const distance=7+Math.min(cycle,span*2-cycle);
 const outward=(cycle<=span)===solo;
 const angle=[Math.PI,0,Math.PI/2,-Math.PI/2][arm];
 return {
  x:arm<2?lane:arm===2?distance:-distance,
  z:arm>=2?lane:arm===0?-distance:distance,
  yaw:angle+(outward?0:Math.PI),travel
 };
}

// Patrol lanes are flat and separated by at least 2 m. The cylinders stay
// independent of the animated limbs and never become walkable floor meshes.
type Position = {x:number;y:number;z:number};
export const contactDistance=.4+.33; // player radius + bot radius
function overlapsHeight(player:Position){
 return player.y-.85<.05+1.82 && player.y+.85>.05;
}

export function createTraffic(config:SessionConfig){
 const players=roster(config);
 const bots=players.slice(1).map((member,i)=>({
  member,order:null as Order|null,state:'Патруль',lift:0,landing:0,index:i+1,target:-1,speed:speeds[config.difficulty],time:0,pose:config.perimeter?{...deployment(config,i+1),travel:0}:patrol(config,i+1,0),walking:true,ground:0,running:false,facing:null as number|null
 }));
 function move(player:Position,delta:{x:number;z:number}){
  for(const {pose,member,ground} of bots){
   if(player.y-.85>=ground+1.87||player.y+.85<=ground+.05)continue;
   if(!member.hp)continue;
   const x=player.x-pose.x,z=player.z-pose.z;
   const distance=Math.hypot(x,z);
   if(distance>=contactDistance+Math.hypot(delta.x,delta.z)||distance===0)continue;
   // Limit only the inward component. Keep the tangent for sliding past a bot.
   const radial=(x*delta.x+z*delta.z)/distance;
   const limit=Math.min(0,contactDistance-distance);
   if(radial<limit){
    delta.x+=x*(limit-radial)/distance;
    delta.z+=z*(limit-radial)/distance;
   }
  }
 }
 function advance(player:Position,dt:number){
  for(const bot of bots){
   if(!bot.member.hp)continue;
   const next=patrol(config,bot.index,bot.time+dt);
   const blocked=players[0].hp>0&&overlapsHeight(player)&&Math.hypot(player.x-next.x,player.z-next.z)<contactDistance;
   bot.walking=!blocked;
   if(blocked)continue;
   // Pause this route's clock so resuming never teleports through the player.
   bot.time+=dt;
   bot.pose=next;
  }
 }
 const order:Order={kind:4,point:{x:0,z:0},serial:0};
 return {players,bots,move,advance,order};
}

export const damageByZone={head:100,chest:40,abdomen:30,leg:20,arm:15};
export type Zone=keyof typeof damageByZone;
export function hit(source:Participant,target:Participant,zone:Zone){
 if(!source.hp||!target.hp||source.team===target.team)return false;
 source.hits++;source.damage+=Math.min(target.hp,damageByZone[zone]);
 target.hp=Math.max(0,target.hp-damageByZone[zone]);
 if(!target.hp)source.score++;
 return true;
}

export function standings(players:Participant[]){
 const teams=new Map<string,{alive:number;score:number}>();
 for(const p of players){
  const row=teams.get(p.team)??{alive:0,score:0};
  if(p.hp)row.alive++;
  row.score+=p.score;
  teams.set(p.team,row);
 }
 const survivors=[...teams].filter(([,row])=>row.alive>0);
 const best=Math.max(...survivors.map(([,row])=>row.score));
 const leaders=survivors.filter(([,row])=>row.score===best);
 const winner=leaders.length===1?leaders[0][0]:null;
 const outcome=!teams.get(players[0].team)?.alive?'Поражение':
  winner===null?'Ничья':winner===players[0].team?'Победа':'Поражение';
 return {teams,remaining:survivors.length,finished:survivors.length<=1,outcome,winner};
}
