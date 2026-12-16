import test from 'node:test';
import assert from 'node:assert/strict';
import {Inventory,kits} from '../src/equipment.ts';
import {destination,radial} from '../src/orders.ts';
import {navigate,factoryGrid,elevation} from '../src/navigation.ts';
import {createTraffic} from '../src/session.ts';

test('all 18 loadouts enforce cadence, finite charges and independent refills',()=>{
 const inv=new Inventory();
 assert.equal(new Set(kits.map(k=>k.name)).size,18);
 for(const [i,k] of kits.entries()){
  inv.select(i);inv.tick(1);
  assert.equal(inv.left,k.capacity);
  assert.ok(inv.fire());assert.equal(inv.fire(),false);
  for(let n=1;n<k.capacity;n++){inv.tick(k.gap);assert.ok(inv.fire());}
  assert.equal(inv.left,0);assert.ok(inv.loading);
  inv.tick(k.charge-.01);assert.ok(!inv.fire());
  inv.tick(.02);assert.equal(inv.left,k.capacity);
 }
 inv.select(-1);inv.select(NaN);inv.select(18);assert.equal(inv.index,17);
});
test('switching cancels outstanding recharge without granting charges',()=>{
 const inv=new Inventory();
 inv.fire();inv.reload();inv.select(1);inv.tick(5);inv.select(0);
 assert.equal(inv.left,17);
});
test('radial selection respects dead zone and every direction',()=>{
 assert.equal(radial(10,-2),-1);
 for(let i=0;i<5;i++){
  const a=i*Math.PI*2/5;
  assert.equal(radial(Math.sin(a)*100,-Math.cos(a)*100),i);
 }
});
const home={x:0,y:.85,z:-45};
function simulation(mode='team'){
 const config={mode,side:'ct',difficulty:'normal'};
 const traffic=createTraffic(config);
 const advance=navigate(traffic,config,factoryGrid([]));
 return {traffic,step(n,leader=home){for(let i=0;i<n;i++)advance(leader,1/120);}};
}
test('stop only affects allies, release returns them to navigation',()=>{
 for(const mode of ['team','royale']){
  const {traffic,step}=simulation(mode);
  traffic.order={kind:1,serial:1,point:home};step(60);
  for(const b of traffic.bots)assert.equal(b.pose.travel===0,mode==='team'&&b.index<5);
  traffic.order={kind:4,serial:2,point:home};step(60);
  assert.ok(traffic.bots.every(b=>b.pose.travel>0));
 }
});
test('follow moves with the leader, rally and marker persist at the selected point',()=>{
 for(const kind of [0,2,3]){
  const {traffic,step}=simulation();
  const point=kind===2?home:{x:12,z:-36};
  traffic.order={kind,serial:1,point};step(1500);
  const leader={...home,x:14};step(1500,leader);
  for(const b of traffic.bots.slice(0,4)){
   const goal=destination(traffic.order,leader,b.index);
   assert.ok(Math.hypot(b.pose.x-goal.x,b.pose.z-goal.z)<2.1);
  }
 }
});
test('stairs and basement approaches are continuous and cannot be entered sideways',()=>{
 const g=factoryGrid([{minimumWorld:{x:0,y:8,z:0},maximumWorld:{x:1,y:9,z:1}}]);
 for(const [start,end,h] of [[{x:-53,z:42},{x:-62,z:49},3.2],[{x:-77,z:-120},{x:-81,z:-132},-4]]){
  let y=0;
  for(const p of g.path(start,end)){
   const next=elevation(p.x,p.z);assert.ok(Math.abs(next-y)<.3);y=next;
  }
  assert.equal(y,h);
 }
});
