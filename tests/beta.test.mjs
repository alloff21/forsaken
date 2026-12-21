import test from 'node:test';
import assert from 'node:assert/strict';
import {createTraffic,deployment,spawn} from '../src/session.ts';
import {navigate,factoryGrid} from '../src/navigation.ts';
import {Match} from '../src/match.ts';

const base={perimeter:true,mode:'team',side:'ct',difficulty:'normal',rounds:3,swap:true};
const halls=[[-45,45,55,80],[52,48,42,62],[-48,-48,32,38],[50,-50,38,48]];
const cover=factoryGrid(halls.map(([x,z,w,d])=>({
 minimumWorld:{x:x-w/2,y:0,z:z-d/2},maximumWorld:{x:x+w/2,y:8,z:z+d/2}
})));
test('beta squads deploy at opposite factory edges, including swapped rounds',()=>{
 for(const bots of [1,3,5,7,9])for(const seed of [0,1])for(const side of ['ct','t']){
  const config={...base,side,bots,seed};
  const match=new Match(config),t=createTraffic(config);
  const points=[spawn(config),...t.bots.map(b=>b.pose)];
  for(const [i,p] of points.entries()){
   assert.ok(cover.free(p.x,p.z)&&Math.sin(p.yaw)*p.x<0);
   for(const [j,q] of points.entries()){
    if(j===i)continue;
    assert.ok(Math.hypot(q.x-p.x,q.z-p.z)>=3);
    if(t.players[i].team===t.players[j].team)continue;
    assert.ok(Math.abs(p.x-q.x)>=288);
    assert.ok(!cover.clear(p,q));
   }
  }
  match.record(t.players,null);
  assert.equal(spawn(match.next()).x,-spawn(config).x);
 }
});
test('solo beta starts spread participants around the perimeter',()=>{
 const config={...base,mode:'royale'};
 const points=createTraffic(config).players.map((_,i)=>deployment(config,i));
 for(const [i,p] of points.entries()){
  assert.ok(cover.free(p.x,p.z));
  for(const q of points.slice(i+1))assert.ok(Math.hypot(q.x-p.x,q.z-p.z)>55);
 }
});
test('beta squads close distance without immediate contact, classic map is unchanged',()=>{
 const t=createTraffic(base),move=navigate(t,base,cover);
 const me={...spawn(base),y:.85};
 assert.equal(spawn({...base,perimeter:false}).z,-45);
 for(let step=0;step<1200;step++)move(me,1/120);
 for(const b of t.bots){
  assert.ok(b.pose.travel>10);
  assert.equal(b.target,-1);
 }
});

import {Inventory,kits} from '../src/equipment.ts';
import {betaWeapons} from '../src/betaWeapons.ts';
import {limits} from '../src/rangeMotion.ts';
test('beta weapon capacities match range actions without replacing the classic inventory',()=>{
 const inv=new Inventory(betaWeapons);
 assert.deepEqual(inv.cells,limits);
 assert.equal(kits.length,18);
 for(const [i,weapon] of betaWeapons.entries()){
  inv.select(i);inv.tick(1);
  assert.ok(inv.fire());assert.ok(!inv.fire());
  inv.reload();inv.tick(weapon.charge);
  assert.equal(inv.left,limits[i]);
 }
 inv.select(5);assert.equal(inv.index,4);
});
