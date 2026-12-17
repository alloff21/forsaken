import test from 'node:test';
import assert from 'node:assert/strict';
import {MeshBuilder,NullEngine,Scene,TransformNode,Vector3} from '@babylonjs/core';
import {falling} from '../src/fall.ts';

test('ragdoll settles against a floor and a wall and then sleeps',()=>{
 const engine=new NullEngine(),scene=new Scene(engine);
 const ground=MeshBuilder.CreateGround('ground',{width:20,height:20},scene);
 ground.checkCollisions=true;ground.computeWorldMatrix(true);
 const wall=MeshBuilder.CreateBox('wall',{width:5,height:4,depth:.3},scene);
 wall.position.z=.6;wall.checkCollisions=true;wall.computeWorldMatrix(true);
 function joint(parent,x,y){
  const node=new TransformNode('joint',scene);
  node.parent=parent;node.position.set(x,y,0);return node;
 }
 for(let i=0;i<8;i++){
  const root=joint(null,0,.01);root.rotation.y=i*Math.PI/4;
  const trunk=joint(root,0,.91);
  const limbs=[-1,1].map(side=>{
   const hip=joint(trunk,side*.1,0),shoulder=joint(trunk,side*.23,.505);
   return {side,hip,shoulder,knee:joint(hip,0,-.415),elbow:joint(shoulder,0,-.306)};
  });
  const tick=falling(scene,root,trunk,limbs,i);
  for(let n=0;n<200;n++)tick(1/60);
  const head=Vector3.TransformCoordinates(new Vector3(0,.735,0),trunk.computeWorldMatrix(true));
  assert.ok(head.y>.065&&head.y<.55&&head.z<.4,head.toString());
  const rest=trunk.position.clone();tick(1);
  assert.ok(rest.equals(trunk.position));
  root.dispose();
 }
 engine.dispose();
});
