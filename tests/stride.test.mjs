import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NullEngine,Scene,TransformNode,Quaternion,Vector3 as V} from '@babylonjs/core';
import {studyActor} from '../src/studyActor.ts';
import {Stride} from '../src/stride.ts';

function scout(){
 const engine=new NullEngine(),scene=new Scene(engine);
 const data=readFileSync(new URL('../public/study/scout.glb',import.meta.url));
 const {nodes}=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
 const node=name=>new TransformNode(name,scene);
 const list=nodes.map(n=>{
  const part=node(n.name);
  if(n.translation)part.position.copyFromFloats(...n.translation);
  if(n.rotation)part.rotationQuaternion=Quaternion.FromArray(n.rotation);
  return part;
 });
 nodes.forEach((n,i)=>n.children?.forEach(j=>list[j].parent=list[i]));
 const root=node('root'),weapon=node('gun');
 scene.getTransformNodeByName('Patrol').parent=root;
 const actor=studyActor(root,weapon,[node('L'),node('R')]);
 const point=(name,p=V.Zero())=>V.TransformCoordinates(p,scene.getTransformNodeByName(name).computeWorldMatrix(true));
 return {engine,actor,point,root};
}

test('support foot stays planted through turns and over a full circuit',()=>{
 const {engine,actor,point}=scout();
 try{
  actor.stride.requested=true;
  let drift=0,clearance=0,penetration=0,contactGap=0;
  for(let i=0;i<1800;i++){
   actor.update(1/120);
   let closest=1;
   for(const foot of actor.stride.sample().feet){
    const at=point('boot'+foot.side,new V(0,-.09,0));
    if(foot.lift<1e-9)drift=Math.max(drift,Math.hypot(at.x-foot.plant.x,at.z-foot.plant.z));
    for(const z of [-.09,.19]){
     const edge=point('boot'+foot.side,new V(0,-.09,z));
     penetration=Math.max(penetration,-edge.y);
    }
    clearance=Math.max(clearance,at.y);
    closest=Math.min(closest,Math.abs(at.y));
   }
   contactGap=Math.max(contactGap,closest);
  }
  console.log({drift,clearance,penetration,contactGap});
  assert.ok(drift<.0001&&contactGap<.0001&&penetration<.0001&&clearance>.09);
 }finally{engine.dispose();}
});

test('stock and glove markers stay on the sleeves while walking and breathing',()=>{
 const {engine,actor,point}=scout();
 try{
  let worst=0;
  const wrists=[[-.396,-.04,.038],[-.045,-.034,-.078]].map(a=>new V(...a));
  const local=wrists.map((p,i)=>V.TransformCoordinates(point('gun',p),engine.scenes[0].getTransformNodeByName('lower'+(i?1:-1)).computeWorldMatrix(true).clone().invert()));
  for(let i=0;i<800;i++){
   actor.stride.requested=i>100&&i<680;
   actor.update(1/60);
   for(let j=0;j<2;j++)worst=Math.max(worst,V.Distance(point('gun',wrists[j]),point('lower'+(j?1:-1),local[j])));
  }
  console.log({wristError:worst});
  assert.ok(worst<.001);
 }finally{engine.dispose();}
});

test('stop finishes the step in place, restart preserves route position',()=>{
 const s=new Stride();
 s.requested=true;s.advance(2.7);s.requested=false;
 const a=s.sample(),b=s.advance(1.2);
 assert.ok(b.distance>=a.distance&&b.distance-a.distance<.52);
 assert.ok(b.feet.every(f=>!f.lift));
 assert.deepEqual(b,s.advance(60));
 s.requested=true;
 assert.ok(Math.abs(s.advance(.01).distance-b.distance)<.001);
});

test('braking at different points in the stride keeps the plant and settles both boots',()=>{
 const {engine,actor,point}=scout();
 try{
  let drift=0;
  for(let i=0;i<36;i++){
   actor.stride.requested=true;
   actor.update(1+i*.043);
   actor.stride.requested=false;
   const before=actor.stride.sample();
   actor.update(.000001);
   const after=actor.stride.sample();
   for(let k=0;k<2;k++)assert.ok(V.Distance(before.feet[k].ankle,after.feet[k].ankle)<.00001);
   let previous=after.distance;
   for(let j=0;j<72;j++){
    actor.update(1/60);
    const frame=actor.stride.sample();
    assert.ok(frame.distance>=previous-1e-8);
    previous=frame.distance;
    for(const f of frame.feet)if(f.lift<1e-9){
     const p=point('boot'+f.side,new V(0,-.09,0));
     drift=Math.max(drift,Math.hypot(p.x-f.plant.x,p.y,p.z-f.plant.z));
    }
   }
   assert.equal(actor.stride.moving,false);
  }
  console.log({stopDrift:drift});
  assert.ok(drift<.0001);
 }finally{engine.dispose();}
});
