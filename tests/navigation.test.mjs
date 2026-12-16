import test from 'node:test';
import assert from 'node:assert/strict';
import {factoryGrid,navigate} from '../src/navigation.ts';
import {createTraffic,levels} from '../src/session.ts';

const config={mode:'team',side:'ct',difficulty:'normal'};
const wall={minimumWorld:{x:-.2,y:0,z:-5},maximumWorld:{x:.2,y:4,z:5}};
const player={x:0,y:.85,z:-45};
test('routes pass around walls and respect overhead clearance',()=>{
 const grid=factoryGrid([wall,{...wall,minimumWorld:{x:-12,y:3,z:-5}}]);
 const a={x:-6,z:0},b={x:6,z:0};
 assert.ok(grid.free(a.x,a.z));
 assert.ok(!grid.clear(a,b));
 const path=grid.path(a,b);
 assert.deepEqual(path.at(-1),b);
 assert.ok(path.some(p=>Math.abs(p.z)>=6));
 assert.ok(path.every(p=>grid.free(p.x,p.z)));
 assert.deepEqual(grid.path({x:-90,z:0},{x:90,z:0}).at(-1),{x:90,z:0});
});

test('team splits up, enters halls and maintains spacing',()=>{
 const t=createTraffic(config);
 const advance=navigate(t,config,factoryGrid([]));
 const visited=new Set();
 for(let i=0;i<120*30;i++){
  advance(player,1/120);
  for(const b of t.bots){
   const {x,z}=b.pose;
   if(Math.abs(x)>39&&Math.abs(z)>40)visited.add(Math.sign(x)+','+Math.sign(z));
   for(const a of t.bots)if(a!==b)assert.ok(Math.hypot(x-a.pose.x,z-a.pose.z)>=.69);
  }
 }
 assert.equal(visited.size,4);
});

test('visibility, reaction delay and loss of contact on each difficulty',()=>{
 let previous=Infinity;
 for(const difficulty of Object.keys(levels)){
  const settings={...config,difficulty};
  const t=createTraffic(settings);
  const bot=t.bots[4];
  for(const b of t.bots)if(b!==bot)b.member.hp=0;
  Object.assign(bot.pose,{x:6,z:0});
  const advance=navigate(t,settings,factoryGrid([wall]));
  const visitor={x:9,y:.85,z:0};
  let ticks=0;
  while(bot.target<0&&ticks<240){advance(visitor,1/120);ticks++;}
  assert.equal(bot.target,0);
  assert.ok(ticks<previous);previous=ticks;
  visitor.x=-5;
  for(let i=0;i<120;i++)advance(visitor,1/120);
  assert.equal(bot.target,-1);
 }
});

test('late interior geometry closes old paths without blocking a doorway',()=>{
 const grid=factoryGrid([]);
 const a={x:-3,z:0},b={x:3,z:0};
 assert.ok(grid.clear(a,b));
 grid.add(wall);
 assert.ok(!grid.clear(a,b));
 assert.ok(grid.clear({x:-3,z:7},{x:3,z:7}));
});
test('solo participants react to each other, eliminated actors stay still',()=>{
 const solo={...config,mode:'royale'};
 const t=createTraffic(solo);
 const advance=navigate(t,solo,factoryGrid([]));
 const idle=t.bots[1];
 idle.member.hp=0;
 const start=idle.pose;
 for(let i=0;i<240;i++)advance({x:0,y:.85,z:0},1/120);
 assert.ok(t.bots.some(b=>b.target>0));
 assert.ok(t.bots.every(b=>b.target!==idle.index));
 assert.equal(idle.pose,start);
});
