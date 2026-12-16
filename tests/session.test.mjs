import test from 'node:test';
import assert from 'node:assert/strict';
import {levels,patrol,roster,spawn} from '../src/session.ts';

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
