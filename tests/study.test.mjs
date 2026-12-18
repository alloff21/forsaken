import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

for(const id of ['scout','support','walnut','works']){
 test('self-contained GLB · '+id,()=>{
  const b=readFileSync(new URL('../public/study/'+id+'.glb',import.meta.url));
  assert.equal(b.toString('ascii',0,4),'glTF');
  assert.equal(b.readUInt32LE(4),2);
  assert.equal(b.readUInt32LE(8),b.length);
  assert.equal(b.toString('ascii',16,20),'JSON');
  const doc=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  for(const item of [...doc.buffers,...(doc.images??[])])assert.equal(item.uri,undefined);
  assert.ok(doc.meshes.length&&doc.materials.length);
  if(id==='scout'){
   for(const name of ['camo','Binding','Olive','Graphite']){
    const mat=doc.materials.find(m=>m.name===name);
    assert.ok(mat.normalTexture&&mat.pbrMetallicRoughness.baseColorTexture);
    assert.ok(mat.pbrMetallicRoughness.baseColorFactor[0]<.6);
   }
   assert.ok(doc.skins[0].joints.length>=14);
   const joints=doc.skins[0].joints.map(i=>doc.nodes[i].name);
   for(const name of ['carry','boot1','boot-1','upper1','upper-1','lower1','lower-1'])assert.ok(joints.includes(name));
  }
  if(id==='walnut'||id==='works')assert.ok(doc.materials.some(m=>m.normalTexture&&m.pbrMetallicRoughness.metallicRoughnessTexture));
 });
}
