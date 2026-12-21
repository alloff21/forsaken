import {Drill,bodyMotion,footstep,position} from '../src/rangeMotion.ts';
import {arsenal,unarmed} from '../src/rangeWeapons.ts';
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
test('wrists, finger direction and support contacts hold through idle, recoil and reload',()=>{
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
  // Channels in this GLB have different key counts. Sample by their timestamps.
  function floats(id,dim){
   const a=doc.accessors[id],view=doc.bufferViews[a.bufferView];
   assert.equal(a.componentType,5126);
   assert.equal(view.byteStride??dim*4,dim*4);
   const offset=length+28+(view.byteOffset||0)+(a.byteOffset||0);
   return new Float32Array(data.buffer,data.byteOffset+offset,a.count*dim);
  }
  const tracks=anim.channels.map(({sampler,target})=>{
   const {input,output,interpolation}=anim.samplers[sampler];
   assert.equal(interpolation??'LINEAR','LINEAR');
   const rotation=target.path==='rotation',dim=rotation?4:3;
   const times=floats(input,1),values=floats(output,dim);
   const key=i=>rotation?Quaternion.FromArray(values,i*dim):V.FromArray(values,i*dim);
   return {times,key,target,rotation};
  });
  const timeline=tracks.reduce((a,t)=>a.length>t.times.length?a:t.times,[]);
  function sample(time){
   for(const {times,key,target,rotation} of tracks){
    let i=0,j=times.length-1;
    while(j-i>1){
     const mid=(i+j)>>1;
     if(times[mid]<=time)i=mid;else j=mid;
    }
    const t=nodes[target.node];
    const weight=i===j?0:Math.min(1,Math.max(0,(time-times[i])/(times[j]-times[i])));
    if(rotation)Quaternion.SlerpToRef(key(i),key(j),weight,t.rotationQuaternion);
    else V.LerpToRef(key(i),key(j),weight,target.path==='translation'?t.position:t.scaling);
   }
  }
  sample(0);
  const pose=rangePose(nodes,mount);
  const hands=['R','L'].map(s=>nodes.find(n=>n.name.includes('_'+s+'_Hand_')));
  for(let id=0;id<unarmed;id++){
   let max=[0,0];
   for(const time of timeline){
    sample(time);
    const targets=pose(id);
    const inverse=mount.computeWorldMatrix(true).clone().invert();
    const local=name=>V.TransformCoordinates(nodes.find(n=>n.name.startsWith('CC_Base_'+name+'_'))
      .computeWorldMatrix(true).getTranslation(),inverse);
    // The index follows the receiver, while the other fingers wrap around it.
    const index=local('R_Index3'),base=local('R_Index1');
    assert.ok(index.z-base.z>.056&&index.x<-.02&&index.y>local('R_Mid3').y);
    const thumb=local('L_Thumb3'),middle=local('L_Mid2');
    if(id===0){
     assert.ok(middle.z>.05&&middle.z<.09&&thumb.x>0);
     assert.ok(V.Distance(local('L_Hand'),local('R_Hand'))<.13);
    }else{
     assert.ok(middle.z>.22&&middle.z<.34&&middle.y<.036);
     assert.ok(thumb.y>middle.y+.055&&thumb.x>0&&middle.x<0);
     const shoulder=local('R_Upperarm');
     const butt=V.FromArray(arsenal[id].pad);
     assert.ok(Math.abs(V.Distance(shoulder,butt)-Math.hypot(.054,.067,.144))<.001);
    }
    hands.forEach((h,i)=>max[i]=Math.max(max[i],V.Distance(h.computeWorldMatrix(true).getTranslation(),targets[i])));
   }
   console.log({id,max});
   assert.ok(Math.max(...max)<.001);
  }
  const laneRoot=new TransformNode('lane',scene);
  for(const node of [...nodes,mount])if(!node.parent)node.parent=laneRoot;
  for(const lane of [-.66,.66]){
   laneRoot.position.x=lane;
   sample(0);
   const d=new Drill(),body=bodyMotion(nodes,lane);
   const bone=name=>nodes.find(n=>n.name.startsWith('CC_Base_'+name+'_'));
   // Follow the actual pad on both translated stands through recoil and reload.
   for(let id=1;id<unarmed;id++){
    d.select(id);
    const pad=V.FromArray(arsenal[id].pad);
    for(let j=0;j<=40;j++){
     sample(timeline[j]);
     d.shot=j<=20?j*.011:10;
     d.reload=j<=20?0:(j-20)/20;
     d.aim=lane>0?1:0;
     body.solve(d);
     const targets=pose(id,d);
     const matrix=mount.computeWorldMatrix(true);
     const contact=V.TransformCoordinates(pad,matrix).subtract(position(bone('R_Upperarm')));
     const rest=new V(.054,.067+.006*d.aim,.144);
     if(!d.reloading)assert.ok(V.Distance(contact,rest)<.001,'pad shifted on recoil');
     assert.ok(contact.z>=rest.z+.047*d.reloading-.001,'pad moved into shoulder');
     if(j===6)assert.ok(V.TransformNormal(V.Forward(),matrix).y>0,'barrel must rise');
     if(j<=20)hands.forEach((h,i)=>assert.ok(V.Distance(position(h),targets[i])<.001,'lost grip '+id+' '+j+' '+i));
    }
   }
  }
  for(const lane of [-.66,.66]){
   laneRoot.position.x=lane;
   sample(0);
   const d=new Drill(),body=bodyMotion(nodes,lane);
   const bone=name=>nodes.find(n=>n.name.startsWith('CC_Base_'+name+'_'));
   d.travel=1;
   for(const run of [0,1]){
    d.run=run;
    let error=0;
    for(let j=0;j<160;j++){
     sample(timeline[j]);
     d.cycle=j/160;
     body.solve(d);
     for(const side of [-1,1]){
      const f=footstep(d.cycle+(lane>0?.42:0),run,lane,side);
      const ankle=position(bone(side>0?'L_Foot':'R_Foot'));
      if(f.lift===0)error=Math.max(error,V.Distance(ankle,new V(lane+f.x,.13,f.z)));
     }
    }
    assert.ok(error<.015,'plant error '+error+' on lane '+lane+' run '+run);
   }
   d.knockDown();d.step(2);sample(0);body.solve(d);
   for(const name of ['Hip','Head','L_Hand','R_Hand','L_Foot','R_Foot']){
    const v=position(bone(name));
    assert.ok(v.y>0&&v.y<.32&&Math.abs(v.x-lane)<.62,name+' on floor in its own lane');
   }
  }
 }finally{engine.dispose();}
});

test('range loadout matches separate helmet, belt, pouches and head joint in the supplied GLB',()=>{
 const parts=doc.meshes.map(m=>m.primitives[0]);
 const count=p=>doc.accessors[p.attributes.POSITION].count;
 const byMaterial=name=>parts.filter(p=>doc.materials[p.material].name===name);
 assert.equal(byMaterial('Mark_Helmet1').length,2);
 const pouches=byMaterial('Mark_Pouches_1').map(count);
 assert.deepEqual(pouches,[2370,854,802,484,1510,608,361,2064,1982,991,587]);
 const head=byMaterial('Mark_HeadMasked')[0];
 const joints=doc.accessors[head.attributes.JOINTS_0];
 assert.equal(joints.componentType,5123);
 const offset=20+length+8+(doc.bufferViews[joints.bufferView].byteOffset??0)+(joints.byteOffset??0);
 const joint=data.readUInt16LE(offset);
 assert.match(doc.nodes[doc.skins[0].joints[joint]].name,/^CC_Base_Head_/);
});

test('each range shortcut selects a distinct local weapon with embedded materials',()=>{
 assert.ok(arsenal.length>=5);
 assert.equal(new Set(arsenal.map(w=>w.file)).size,arsenal.length);
 for(const [i,{key,file}] of arsenal.entries()){
  assert.equal(key,String(i+1));
  const bytes=readFileSync(new URL('../public/'+file,import.meta.url));
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  for(const part of [...gltf.buffers,...gltf.images])assert.equal(part.uri,undefined);
  if(file.startsWith('range/')){
   const mat=gltf.materials[0];
   assert.ok(mat.normalTexture&&mat.pbrMetallicRoughness.baseColorTexture&&mat.pbrMetallicRoughness.metallicRoughnessTexture);
   assert.equal(gltf.meshes.length,2);
   assert.ok(gltf.nodes.some(n=>n.name==='SlidePart'));
   assert.equal(gltf.skins,undefined);
   assert.equal(gltf.animations,undefined);
  }
 }
});
