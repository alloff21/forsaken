import {Color3,MeshBuilder,StandardMaterial,Vector3 as V,type TransformNode} from '@babylonjs/core';
import {impact,mechanism,muzzle,smooth,type Drill} from './rangeMotion.ts';

export function rangeEffects(mount:TransformNode,weapons:TransformNode[],side:number){
 const scene=mount.getScene();
 const parts=weapons.map(w=>w.getDescendants().filter(n=>n.name==='SlidePart'||n.name.includes('_bolt_')).map(n=>{
  const node=n as TransformNode;
  return {node,start:node.position.clone()};
 }));
 const flash=MeshBuilder.CreateCylinder('Muzzle flash',{height:.138,diameterTop:.001,diameterBottom:.049,tessellation:7},scene);
 flash.rotation.x=Math.PI/2;flash.parent=mount;
 const fire=new StandardMaterial('Flame',scene);
 fire.disableLighting=true;fire.emissiveColor=new Color3(5,1.3,.19);flash.material=fire;
 const release=V.Zero(),rotation=V.Zero();
 let dropped=false;
 return (d:Drill)=>{
  flash.setEnabled(d.armed&&d.shot<.066);
  if(!d.armed)return;
  const [y,z]=muzzle[d.weapon];
  flash.position.set(0,y,z+.052);
  flash.scaling.setAll(Math.max(.01,1-d.shot*10));
  const offset=mechanism(d);
  for(const {node,start} of parts[d.weapon]){
   node.position.copyFrom(start);
   if(d.weapon===2)node.position.x+=offset.z;
   else node.position.addInPlace(offset);
  }
  if(!d.down){dropped=false;return;}
  if(!dropped){
   release.copyFrom(mount.position);rotation.copyFrom(mount.rotation);
   dropped=true;
  }
  const t=d.fall,spin=smooth(t/.51),travel=1-Math.exp(-4*t);
  const floor=d.weapon===0?.023:.036;
  mount.position.set(release.x+side*.35*travel,floor+impact(release.y-floor,t,.19),release.z+.28*travel);
  mount.rotation.copyFrom(V.Lerp(rotation,new V(0,side*.57,side*Math.PI/2),spin));
 };
}
