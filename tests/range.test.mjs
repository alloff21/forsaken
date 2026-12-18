import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Matrix,NullEngine,Quaternion,Scene,TransformNode,Vector3 as V} from '@babylonjs/core';
import {rangePose} from '../src/rangePose.ts';

const data=readFileSync(new URL('../public/range/soldier.glb',import.meta.url));
const length=data.readUInt32LE(12);
const doc=JSON.parse(data.toString('utf8',20,20+length));
test('range soldier includes the original animation, finger joints and local textures',()=>{
 assert.equal(data.readUInt32LE(8),data.length);
 assert.equal(doc.animations[0].name,'Mark_Idle_Pose');
 assert.equal(doc.skins[0].joints.length,114);
 assert.equal(doc.images.length,24);
 for(const item of [...doc.images,...doc.buffers])assert.equal(item.uri,undefined);
 assert.equal(doc.nodes.filter(n=>/_(Mid|Thumb|Ring|Pinky|Index)[123]_/.test(n.name)).length,30);
});
test('both wrists reach the grip targets across the original idle clip',()=>{
 const engine=new NullEngine(),scene=new Scene(engine);
 scene.useRightHandedSystem=true;
 try{
  const nodes=doc.nodes.map(n=>{
   const t=new TransformNode(n.name,scene);
   t.rotationQuaternion=Quaternion.Identity();
   if(n.matrix)Matrix.FromArray(n.matrix).decompose(t.scaling,t.rotationQuaternion,t.position);
   if(n.rotation)t.rotationQuaternion.copyFromFloats(...n.rotation);
   if(n.translation)t.position.set(...n.translation);
   if(n.scale)t.scaling.set(...n.scale);
   return t;
  });
  doc.nodes.forEach((n,i)=>n.children?.forEach(j=>nodes[j].parent=nodes[i]));
  const mount=new TransformNode('mount',scene);
  const anim=doc.animations[0];
  function sample(time){
   for(const {sampler,target} of anim.channels){
    const a=doc.accessors[anim.samplers[sampler].output];
    const view=doc.bufferViews[a.bufferView];
    const dim=a.type==='VEC4'?4:3;
    const offset=length+28+(view.byteOffset||0)+(a.byteOffset||0)+Math.floor(time*(a.count-1))*dim*4;
    const v=new Float32Array(data.buffer,data.byteOffset+offset,dim);
    const t=nodes[target.node];
    if(target.path==='rotation')t.rotationQuaternion.copyFromFloats(...v);
    if(target.path==='translation')t.position.copyFromFloats(...v);
    if(target.path==='scale')t.scaling.copyFromFloats(...v);
   }
  }
  sample(0);
  const pose=rangePose(nodes,mount);
  const hands=['R','L'].map(s=>nodes.find(n=>n.name.includes('_'+s+'_Hand_')));
  for(let id=0;id<3;id++){
   let max=[0,0];
   for(let k=0;k<=32;k++){
    sample(k/32);
    const targets=pose(id);
    hands.forEach((h,i)=>max[i]=Math.max(max[i],V.Distance(h.computeWorldMatrix(true).getTranslation(),targets[i])));
   }
   console.log({id,max});
   assert.ok(Math.max(...max)<.001);
  }
 }finally{engine.dispose();}
});
