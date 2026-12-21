import {destination} from './orders.ts';
import type {SessionConfig,createTraffic} from './session';

type Point={x:number;z:number};
type Traffic=ReturnType<typeof createTraffic>;
export type Bounds={minimumWorld:Point&{y:number};maximumWorld:Point&{y:number}};
const radius=172,width=2*radius+1;
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const cell=(x:number,z:number)=>(z+radius)*width+x+radius;
const center=(id:number)=>({x:id%width-radius,z:Math.floor(id/width)-radius});

// The two raised/lowered paths have a single entrance. Reserve their
// footprint so a route cannot jump sideways between ground and deck.
export function elevation(x:number,z:number){
 if(x>=-64&&x<=-60&&z>=29&&z<=58)return Math.min(3.2,(z-29)*3.2/12);
 if(x>=-110&&x<=-72&&Math.abs(z+132.5)<2)return -Math.max(0,Math.min(4,(x+109.45)*4/21.45));
 return 0;
}
// One metre cells. Inflate by half a cell plus the actor radius, so the
// entire cell is walkable even along a route that cuts across its interior.
export function factoryGrid(bounds:Bounds[]){
 const walls=new Uint8Array(width*width);
 function mark(a:Point,b:Point){
  for(let z=Math.max(-radius,Math.ceil(a.z-.85));z<=Math.min(radius,b.z+.85);z++){
   for(let x=Math.max(-radius,Math.ceil(a.x-.85));x<=Math.min(radius,b.x+.85);x++)walls[cell(x,z)]=1;
  }
 }
 function add({minimumWorld:a,maximumWorld:b}:Bounds){
  if(a.y<1.9&&b.y>.08)mark(a,b);
 }
 for(const box of bounds)add(box);
 if(bounds.length){
  for(let z=29;z<=60;z++)for(let x=-65;x<=-59;x++)
   walls[cell(x,z)]=Number(x<-63||x>-61||z>57);
  for(let z=-140;z<=-125;z++)for(let x=-110;x<=-70;x++)
   walls[cell(x,z)]=Number(z<-134||z>-131||x>-76);
 }
 const index=(p:Point)=>cell(Math.round(p.x),Math.round(p.z));
 function free(x:number,z:number){
  return Math.abs(x)<=radius&&Math.abs(z)<=radius&&!walls[cell(Math.round(x),Math.round(z))];
 }
 function clear(a:Point,b:Point){
  if(Math.abs(elevation(a.x,a.z)-elevation(b.x,b.z))>2)return false;
  const n=Math.max(1,Math.ceil(distance(a,b)*4));
  for(let i=0;i<=n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
  return true;
 }
 const parent=new Int32Array(walls.length),queue=new Int32Array(walls.length);
 const offsets=[1,-1,width,-width];
 function path(a:Point,b:Point,avoid:Point[]=[]){
  if(!free(a.x,a.z))return [];
  parent.fill(-1);
  const start=index(a);
  for(const p of avoid)if(free(p.x,p.z))parent[index(p)]=-2;
  queue[0]=start;parent[start]=start;
  let best=start,minimum=Infinity,tail=1;
  for(let head=0;head<tail;head++){
   const id=queue[head],x=id%width,z=Math.floor(id/width);
   const score=(x-radius-b.x)**2+(z-radius-b.z)**2;
   if(score<minimum){minimum=score;best=id;}
   if(score<=.5)break;
   for(const offset of offsets){
    const next=id+offset;
    if((offset===1&&x===width-1)||(offset===-1&&x===0))continue;
    if(parent[next]!==-1||walls[next])continue;
    parent[next]=id;queue[tail++]=next;
   }
  }
  const route:Point[]=[];
  for(let id=best;id!==start;id=parent[id])route.push(center(id));
  return route.reverse();
 }
 return {free,clear,path,add};
}

type Grid=ReturnType<typeof factoryGrid>;
const halls=[{x:-48,z:-48},{x:50,z:-50},{x:52,z:48},{x:-45,z:45}];
const delays={beginner:.85,easy:.65,normal:.48,hard:.34,expert:.22};

export function navigate(traffic:Traffic,config:SessionConfig,grid:Grid){
 const {bots,players}=traffic;
 const delay=delays[config.difficulty];
 let time=0;
 const minds=bots.map(({index,pose})=>{
  const slot=index%(players.length/2);
  const style=(index+(config.seed??0))%3;
  const first=config.mode==='royale'?index%4:pose.z<0?(slot===1?0:1):(slot===1?3:2);
  const route=[halls[first],halls[(first+(first%2?1:3))%4],{x:pose.x,z:0}];
  if(config.mode==='team'&&slot!==1&&slot!==2)route.unshift({x:pose.x,z:-pose.z});
  if(index===1||index===6)route.push({x:-62,z:49});
  if(index===2||index===7)route.push({x:-81,z:-132});
  if(config.seed&&slot>2&&style===2)route.splice(1,0,{x:pose.x+((config.seed%9)-4)*4,z:pose.z*.4});
  if(config.perimeter){
   const side=Math.sign(pose.x),flank=Math.sign(pose.z);
   const approach=config.mode==='royale'?{x:0,z:0}:
    slot===1||slot===2?halls[flank<0?(side<0?0:1):(side<0?3:2)]:
    {x:-side*14,z:(slot===3?-1:slot===4?1:0)*4};
   route.splice(0,route.length,approach,{x:0,z:0},
    {x:-pose.x,z:pose.z},halls[first],{x:pose.x,z:pose.z});
  }
  return {style,hop:0,leapAfter:0,serial:-1,route,goal:0,smooth:0,scan:index*.035,replan:0,stuck:0,detour:0,points:[] as Point[],
   memory:null as Point|null,forget:0,seen:-1,react:0};
 });
 function advance(player:Point&{y:number},dt:number){
  time+=dt;
  const human=players[0].hp>0&&Math.abs(player.y-.85-elevation(player.x,player.z))<1.6;
  const position=(id:number)=>id?bots[id-1].pose:player;
  for(const bot of bots){
   if(!bot.member.hp)continue;
   const mind=minds[bot.index-1],p=bot.pose;
   if(mind.hop>0){
    mind.hop=Math.max(0,mind.hop-dt);
    bot.lift=8*mind.hop*(.48-mind.hop);
    if(!mind.hop)bot.landing=1;
   }else bot.landing=Math.max(0,bot.landing-5*dt);
   const order=bot.order??traffic.order;
   const directed=config.mode==='team'&&bot.member.team===players[0].team&&order.kind!==4&&players[0].hp>0;
   const serial=directed?order.serial:-1;
   if(mind.serial!==serial){mind.serial=serial;mind.replan=0;mind.stuck=0;mind.points=[];}
   if(time>=mind.scan){
    mind.scan=time+delay*(1+.045*Math.sin(time+bot.index));
    let nearest=32,target=-1;
    for(let i=0;i<players.length;i++){
     if(!players[i].hp||players[i].team===bot.member.team||(!i&&!human))continue;
     const other=position(i),d=distance(p,other);
     const yaw=bot.facing??p.yaw;
     const ahead=(other.x-p.x)*Math.sin(yaw)+(other.z-p.z)*Math.cos(yaw);
     if(d>4&&ahead<d*(.08+delay*.35))continue;
     if(d<nearest&&grid.clear(p,other)){nearest=d;target=i;}
    }
    if(target!==mind.seen){mind.react=time+delay;mind.replan=0;}
    mind.seen=target;
    if(target>=0){
     const {x,z}=position(target);
     mind.memory={x,z};mind.forget=time+4-delay*2;
     for(const friend of bots){
      if(friend===bot||friend.member.team!==bot.member.team||!friend.member.hp||distance(p,friend.pose)>16)continue;
      const peer=minds[friend.index-1];
      if(peer.seen<0&&peer.forget<time){peer.memory={x,z};peer.forget=time+2;peer.replan=0;}
     }
    }
   }
   if(mind.memory&&time>mind.forget){mind.memory=null;mind.replan=0;}
   const visible=mind.seen>=0&&players[mind.seen].hp>0&&(mind.seen!==0||human);
   if(!visible&&mind.seen>=0){mind.seen=-1;mind.replan=0;}
   bot.target=visible&&time>=mind.react?mind.seen:-1;
   bot.facing=visible&&mind.memory?Math.atan2(mind.memory.x-p.x,mind.memory.z-p.z):null;
   bot.walking=false;bot.running=false;
   bot.state=visible?'Контакт':directed?'В пути':mind.memory?'Поиск':'Патруль';
   if(directed&&order.kind===1){bot.state='Удерживает';continue;}
   const goal=directed?destination(order,player,bot.index):null;
   if(goal&&distance(p,goal)<(order.kind===0?1.8:1)){bot.state='На позиции';continue;}
   const holding=!goal&&visible&&mind.memory&&distance(p,mind.memory)<[6,10,14][mind.style];
   if(holding){
    if(mind.style===1||delay>.7)continue;
    // A mobile opponent sidesteps, or backs away at close range.
    const facing=bot.facing??p.yaw;
    const sign=Math.sin(time*1.65+bot.index);
    const yaw=facing+(mind.style===2&&distance(p,mind.memory!)<6?Math.PI:Math.sign(sign)*Math.PI/2);
    const step=dt*bot.speed*.72;
    const x=p.x+Math.sin(yaw)*step,z=p.z+Math.cos(yaw)*step;
    if(grid.free(x,z)&&(!human||Math.hypot(player.x-x,player.z-z)>=.73)&&
     !bots.some(b=>b!==bot&&b.member.hp&&Math.hypot(b.pose.x-x,b.pose.z-z)<.69)){
     bot.walking=true;bot.ground=elevation(x,z);bot.pose={x,z,yaw,travel:p.travel+step};
    }
    mind.replan=0;continue;
   }
   const dest=goal??mind.memory??mind.route[mind.goal];
   if(!goal&&!mind.memory&&distance(p,dest)<1.2){
    mind.goal=(mind.goal+1)%mind.route.length;mind.replan=0;continue;
   }
   if(time>=mind.replan){
    const avoid:Point[]=mind.stuck>.45?bots.filter(b=>b!==bot&&b.member.hp).map(b=>b.pose):[];
    if(mind.stuck>.45&&human)avoid.push(player);
    if(mind.stuck>.45){mind.detour=time+1.2;mind.stuck=0;}
    mind.points=grid.path(p,dest,avoid);
    mind.replan=time+(goal&&order.kind===0 ? .65 : mind.memory&&!goal ? .8 : 5);
    if(!mind.points.length&&!mind.memory&&!goal){mind.goal=(mind.goal+1)%mind.route.length;mind.replan=time+.2;}
   }
   while(mind.points.length&&distance(p,mind.points[0])<.045)mind.points.shift();
   if(!mind.points.length)continue;
   if(mind.stuck===0&&time>mind.detour&&mind.points.length>1&&time>=mind.smooth){
    mind.smooth=time+.1;
    for(let i=Math.min(8,mind.points.length-1);i>0;i--){
     if(grid.clear(p,mind.points[i])){mind.points.splice(0,i);break;}
    }
   }
   const running=(!!goal||!!mind.memory||!!config.perimeter&&distance(p,dest)>45)&&distance(p,dest)>10;
   const q=mind.points[0],step=Math.min(distance(p,q),dt*bot.speed*(running?2.45:1.65));
   let yaw=Math.atan2(q.x-p.x,q.z-p.z);
   let x=p.x+Math.sin(yaw)*step,z=p.z+Math.cos(yaw)*step;
   const blocked=(x:number,z:number)=>!grid.free(x,z)||(human&&Math.hypot(player.x-x,player.z-z)<.73)||
    bots.some(b=>b!==bot&&b.member.hp&&Math.hypot(b.pose.x-x,b.pose.z-z)<.69);
   if(blocked(x,z)){
    mind.stuck+=dt;
    if(mind.stuck>.45)mind.replan=Math.min(mind.replan,time+dt);
    // Slide around a neighbour instead of repeatedly selecting the occupied cell.
    let moved=false;
    for(const angle of [.6,-.6,1.1,-1.1,1.55,-1.55,1.95,-1.95]){
     const dir=yaw+angle;
     x=p.x+Math.sin(dir)*step;z=p.z+Math.cos(dir)*step;
     if(!blocked(x,z)){yaw=dir;moved=true;break;}
    }
    if(!moved)continue;
   }else mind.stuck=0;
   // The scout can hop during an exposed approach. Never skip collision checks.
   if(running&&bot.target>=0&&mind.style===0&&time>mind.leapAfter&&!bot.ground&&
    Math.abs(x)<6&&Math.abs(z)<32){
    mind.hop=.48;mind.leapAfter=time+9;
   }
   bot.running=running;bot.ground=elevation(x,z);bot.time+=dt;bot.walking=true;
   bot.pose={x,z,yaw,travel:p.travel+step};
  }
 }
 return advance;
}
