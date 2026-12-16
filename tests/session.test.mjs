import test from 'node:test';
import assert from 'node:assert/strict';
import {Round,clock,victorySeconds} from '../src/round.ts';
import {hit,standings,createTraffic,contactDistance,levels,patrol,roster,spawn} from '../src/session.ts';

for(const mode of ['team','royale'])for(const side of ['ct','t']){
 test(mode+' / '+side,()=>{
  const config={mode,side,difficulty:'normal'};
  const players=roster(config);
  assert.equal(players.length,10);
  assert.equal(players.filter(p=>p.human).length,1);
  assert.equal(new Set(players.map(p=>p.id)).size,10);
  if(mode==='team'){
   assert.equal(players[0].team,side);
   assert.equal(players.filter(p=>p.team==='ct').length,5);
   assert.equal(players.filter(p=>p.team==='t').length,5);
  }else assert.equal(new Set(players.map(p=>p.team)).size,10);
  const player=spawn(config);
  const bots=players.slice(1).map((_,i)=>patrol(config,i+1,0));
  for(const [i,bot] of bots.entries()){
   assert.ok(Math.hypot(player.x-bot.x,player.z-bot.z)>1);
   if(mode==='team')assert.equal(bot.z*player.z>0,i<4);
  }
  for(const difficulty of Object.keys(levels)){
   let previous;
   for(let tick=0;tick<1500;tick++){
    const positions=bots.map((_,i)=>patrol({...config,difficulty},i+1,tick/10));
    for(const [i,{x,z}] of positions.entries()){
     assert.ok(Math.min(Math.abs(x),Math.abs(z))<=4);
     assert.ok(Math.max(Math.abs(x),Math.abs(z))<=42);
     if(previous)assert.ok(Math.hypot(x-previous[i].x,z-previous[i].z)<.26);
     for(const other of positions.slice(0,i))assert.ok(Math.hypot(other.x-x,other.z-z)>1);
    }
    previous=positions;
   }
  }
 });
}
test('difficulty changes patrol pace',()=>{
 const speeds=Object.keys(levels).map(difficulty=>patrol({mode:'team',side:'ct',difficulty},1,1).travel);
 assert.equal(new Set(speeds).size,5);
 assert.deepEqual(speeds,[...speeds].sort((a,b)=>a-b));
});

for(const mode of ['team','royale'])for(const side of ['ct','t']){
 test('solid patrols / '+mode+' / '+side,()=>{
  const config={mode,side,difficulty:'expert'};
  const dt=1/120;
  for(let i=0;i<9;i++){
   const traffic=createTraffic(config);
   const bot=traffic.bots[i];
   const dx=Math.sin(bot.pose.yaw),dz=Math.cos(bot.pose.yaw);
   const player={x:bot.pose.x+dx*2,y:.85,z:bot.pose.z+dz*2};
   const gap=()=>Math.hypot(player.x-bot.pose.x,player.z-bot.pose.z);
   for(let tick=0;tick<240;tick++)traffic.advance(player,dt);
   assert.equal(bot.walking,false);
   assert.ok(gap()>=contactDistance);
   const stoppedAt=bot.time;
   for(let tick=0;tick<120;tick++){
    const move={x:-dx*10*dt,z:-dz*10*dt};
    traffic.move(player,move);
    player.x+=move.x;player.z+=move.z;
    traffic.advance(player,dt);
    assert.ok(gap()>=contactDistance-1e-8);
   }
   assert.equal(bot.time,stoppedAt);
   const slide={x:dz*.04-dx*.04,z:-dx*.04-dz*.04};
   traffic.move(player,slide);
   assert.ok(Math.abs(slide.x*dz-slide.z*dx-.04)<1e-8);
   player.x+=dz;player.z-=dx;
   traffic.advance(player,dt);
   assert.equal(bot.time,stoppedAt+dt);
  }
 });
}


test('preparation freezes movement and does not consume playing time',()=>{
 const r=new Round();
 r.resume(500);
 assert.equal(r.seconds,3);
 assert.equal(r.advance(3499),0);
 assert.equal(r.seconds,1);
 assert.equal(r.advance(3520),.02);
 assert.equal(r.phase,'playing');
 assert.equal(clock(r.seconds),'5:00');
});

test('pause preserves both preparation and play across long gaps',()=>{
 const r=new Round();
 r.resume(0);
 r.pause(2000);
 assert.equal(r.advance(20000),0);
 assert.equal(r.seconds,1);
 r.resume(20000);
 assert.equal(r.advance(21000),0);
 r.pause(271000);
 assert.equal(clock(r.seconds),'0:50');
 r.resume(500000);
 assert.equal(r.advance(541000),41);
 assert.equal(clock(r.seconds),'0:09');
});

test('end caps elapsed time, replay gets a fresh distance and countdown',()=>{
 const r=new Round();
 r.resume(0);
 r.distance=42;
 assert.equal(r.advance(302999),299.999);
 assert.equal(r.seconds,1);
 assert.equal(r.advance(305000),.001);
 assert.equal(r.phase,'finished');
 assert.equal(r.advance(310000),0);
 assert.equal(r.seconds,0);
 const replay=new Round();
 assert.equal(replay.distance,0);
 assert.equal(replay.phase,'ready');
});

const team={mode:'team',side:'ct',difficulty:'normal'};
test('team protection, score once and no interaction after elimination',()=>{
 const players=roster(team);
 const [me,ally,,,,enemy]=players;
 assert.equal(hit(me,ally,'head'),false);
 assert.equal(ally.hp,100);
 for(let i=0;i<4;i++)assert.ok(hit(me,enemy,'abdomen'));
 assert.equal(enemy.hp,0);
 assert.equal(hit(me,enemy,'abdomen'),false);
 assert.equal(hit(enemy,me,'chest'),false);
 assert.equal(me.score,1);
 assert.equal(standings(players).outcome,'Победа');
 assert.equal(standings(players).finished,false);
});
test('allied win still counts for an eliminated player and both sides can win',()=>{
 for(const side of ['ct','t']){
  const players=roster({...team,side});
  players[0].hp=0;
  assert.equal(standings(players).finished,false);
  for(const p of players.slice(5))p.hp=0;
  assert.equal(standings(players).finished,true);
  assert.equal(standings(players).winner,side);
 }
});
test('solo timeout, ties, last survivor and eliminated leader',()=>{
 const players=roster({...team,mode:'royale'});
 assert.equal(standings(players).outcome,'Ничья');
 players[1].score=2;
 assert.equal(standings(players).outcome,'Поражение');
 players[1].hp=0;
 assert.equal(standings(players).outcome,'Ничья');
 for(const p of players.slice(1))p.hp=0;
 assert.equal(standings(players).outcome,'Победа');
 assert.equal(standings(players).finished,true);
});
test('eliminated players never block movement and restart resets state',()=>{
 const traffic=createTraffic(team);
 const b=traffic.bots[0],player={x:b.pose.x,z:b.pose.z-.74,y:.85};
 const delta={x:0,z:.05};
 b.member.hp=0;
 traffic.move(player,delta);
 assert.equal(delta.z,.05);
 const fresh=createTraffic(team);
 assert.ok(fresh.players.every(p=>p.hp===100&&!p.score));
});
test('early end preserves actual play time through pointer unlock',()=>{
 const r=new Round();
 r.resume(0);
 r.advance(13500);
 r.finish();
 r.pause(25000);
 assert.equal(r.elapsed,10);
 assert.equal(r.phase,'finished');
});

test('victory occupies ten seconds outside round time',()=>{
 assert.equal(victorySeconds(800,800),10);
 assert.equal(victorySeconds(800,10799),1);
 assert.equal(victorySeconds(800,10800),0);
 assert.equal(victorySeconds(800,20000),0);
});

test('each zone applies the same damage to bots and humans',()=>{
 for(const [zone,amount] of Object.entries({head:100,chest:40,abdomen:30,leg:20,arm:15})){
  for(const human of [true,false]){
   const players=roster(team);
   const from=players[human?0:5],to=players[human?5:0];
   assert.ok(hit(from,to,zone));
   assert.equal(to.hp,100-amount);
   assert.equal(from.score,Number(zone==='head'));
   if(!to.hp)assert.equal(hit(from,to,zone),false);
  }
 }
});
