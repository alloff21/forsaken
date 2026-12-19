import test from 'node:test';
import assert from 'node:assert/strict';
import {Drill,limits,footstep,radius,impact,mechanism} from '../src/rangeMotion.ts';
import {arsenal,unarmed} from '../src/rangeWeapons.ts';

test('both lanes plant both boots in world coordinates during steady walk and run',()=>{
 for(const run of [0,1])for(const lane of [-.66,.66])for(const side of [-1,1]){
  let contact=null,plants=0;
  for(let frame=0;frame<2000;frame++){
   const cycle=frame/180,angle=cycle*(.35+.14*run);
   const f=footstep(cycle,run,lane,side);
   if(f.lift>0){contact=null;continue;}
   const c=Math.cos(angle),s=Math.sin(angle);
   const p=[(f.x+lane-radius)*c+f.z*s,-(f.x+lane-radius)*s+f.z*c];
   if(contact)assert.ok(Math.hypot(contact[0]-p[0],contact[1]-p[1])<1e-8);
   else plants++;
   contact=p;
   assert.equal(f.y,.13);
  }
  assert.ok(plants>=10);
 }
});
test('every weapon consumes a round, kicks, moves its reload part, then returns to rest',()=>{
 for(let i=0;i<arsenal.length;i++){
  const d=new Drill();d.select(i);
  assert.ok(d.fire());assert.ok(!d.fire());
  d.step(.04);assert.ok(d.kick>.2);
  assert.equal(d.rounds,limits[i]-1);
  d.step(1);d.load();
  assert.ok(!d.fire());
  let peak=0;
  for(let j=0;j<200;j++){d.step(1/60);peak=Math.max(peak,mechanism(d).length());}
  assert.ok(peak>.04);
  assert.equal(d.rounds,limits[i]);assert.equal(mechanism(d).length(),0);
 }
});
test('empty gun, interrupted reload and unarmed mode cannot grant ammunition',()=>{
 const d=new Drill();
 for(let i=0;i<limits[0];i++){assert.ok(d.fire());d.step(.25);}
 assert.ok(!d.fire());d.load();d.step(.4);d.select(unarmed);d.step(2);
 assert.ok(!d.fire());d.load();assert.equal(d.reload,0);
 d.select(0);assert.equal(d.rounds,0);d.load();d.step(2);assert.ok(d.fire());
});
test('fall halts motion and firing, leaves the body down and requires explicit recovery',()=>{
 const d=new Drill();d.pace='run';d.step(1);
 const a=d.angle;d.knockDown();d.step(10);
 assert.ok(d.down);assert.equal(d.angle,a);assert.equal(d.collapse,1);
 assert.ok(!d.fire());d.load();assert.equal(d.reload,0);
 d.select(3);assert.equal(d.weapon,0);
 for(let i=0;i<240;i++)assert.ok(impact(1.54,i/120,.19)>=0);
 assert.equal(impact(1.54,2,.19),0);
 d.knockDown();assert.equal(d.fall,0);assert.ok(d.fire());
});
test('walking, running and crouching do not depend on the display refresh rate',()=>{
 const play=hz=>{
  const d=new Drill();
  for(const pace of ['walk','run','low','idle']){
   d.pace=pace;
   for(let f=0;f<hz;f++)d.step(1/hz);
  }
  return d;
 };
 const slow=play(30),fast=play(120);
 assert.ok(Math.abs(fast.angle-slow.angle)<1e-7);
 assert.ok(slow.travel<.001&&slow.low<.001);
});
