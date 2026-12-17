import test from 'node:test';
import assert from 'node:assert/strict';
import {Match} from '../src/match.ts';
import {Round} from '../src/round.ts';
import {createTraffic,roster,hit,standings} from '../src/session.ts';
import {factoryGrid,navigate} from '../src/navigation.ts';

const c={mode:'team',difficulty:'normal',side:'ct',swap:true,rounds:3};
test('team counts and spawns stay balanced from duel to 5v5',()=>{
 for(let bots=1;bots<=9;bots++){
  for(const mode of ['team','royale']){
   const {players,bots:agents}=createTraffic({...c,bots,mode});
   if(mode==='team'){
    assert.equal(players.filter(p=>p.team==='ct').length,players.length/2);
    for(const bot of agents)assert.equal(bot.pose.z<0,bot.member.team==='ct');
   }else assert.equal(players.length,bots+1);
   assert.equal(new Set(agents.map(b=>b.pose.x+','+b.pose.z)).size,agents.length);
  }
 }
});
test('side switch preserves wins and caps damage, rematch starts clean',()=>{
 const m=new Match({...c,bots:1});
 for(const side of ['ct','t','ct']){
  const round=m.next(),p=roster(round);
  assert.equal(round.side,side);
  hit(p[0],p[1],'arm');hit(p[0],p[1],'head');
  m.record(p,standings(p).winner);
 }
 assert.equal(m.complete,true);
 assert.equal(m.ranking[0].wins,3);assert.equal(m.ranking[0].damage,300);
 assert.equal(m.ranking[0].hits,6);assert.equal(m.ranking[0].score,3);
 const replay=new Match(m.initial);
 assert.equal(replay.played,0);assert.equal(replay.next().side,'ct');
});
test('custom round lengths count active time only',()=>{
 for(const seconds of [60,180,300,600]){
  const r=new Round(seconds);r.resume(0);r.pause(5000);r.resume(15000);
  assert.equal(r.seconds,seconds-2);r.advance(seconds*1000+13000);assert.equal(r.phase,'finished');
 }
});
test('individual orders override squad stop and can be released independently',()=>{
 const t=createTraffic(c),home={x:0,y:.85,z:-45};
 const move=navigate(t,c,factoryGrid([]));
 t.order={kind:1,serial:1,point:home};t.bots[0].order={kind:4,serial:2,point:home};
 for(let i=0;i<120;i++)move(home,1/120);
 assert.ok(t.bots[0].pose.travel>0);assert.equal(t.bots[1].pose.travel,0);
 assert.equal(t.bots[1].state,'Удерживает');
});
test('stationary ally sees forward but cannot lock a distant target behind it',()=>{
 const t=createTraffic(c),home={x:0,y:.85,z:-45};
 t.order={kind:1,serial:1,point:home};
 for(const b of t.bots)if(![1,5].includes(b.index))b.member.hp=0;
 const me=t.bots[0],other=t.bots[4];
 Object.assign(me.pose,{x:0,z:0,yaw:0});
 const move=navigate(t,c,factoryGrid([]));
 for(const z of [-12,12]){
  for(let n=0;n<200;n++){Object.assign(other.pose,{x:0,z});move(home,1/120);}
  assert.equal(me.target,z<0?-1:5);
 }
});
