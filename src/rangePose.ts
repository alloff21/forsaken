import {Quaternion as Q,Space,Vector3 as V,type TransformNode} from '@babylonjs/core';
import {joint} from './stride.ts';

// The imported animation drives the spine. Solve shoulders, elbows and gloves
// after sampling it, preserving the original finger rotations.
export function rangePose(nodes:TransformNode[],mount:TransformNode){
 const find=(id:string)=>nodes.find(n=>n.name.startsWith('CC_Base_'+id+'_'))!;
 const pos=(n:TransformNode)=>n.computeWorldMatrix(true).getTranslation();
 const arms=['R','L'].map(side=>['Upperarm','Forearm','Hand','Index1','Pinky1','Mid1'].map(k=>find(side+'_'+k)));
 function align(node:TransformNode,from:V,to:V){
  const q=Q.FromUnitVectorsToRef(from.normalize(),to.normalize(),Q.Identity());
  const axis=new V(q.x,q.y,q.z);
  if(axis.lengthSquared()>1e-12)node.rotate(axis.normalize(),2*Math.acos(Math.min(1,q.w)),Space.WORLD);
 }
 const spine=find('Spine02');
 const reference=pos(spine);
 return (id:number)=>{
  if(id===3)return;
  const pistol=id===0;
  if(pistol)mount.position.set(-.038,1.287,.355);
  else if(id===1)mount.position.set(-.071,1.298,.223);
  else mount.position.set(-.065,1.302,.218);
  mount.position.addInPlace(pos(spine).subtract(reference));
  mount.rotation.set(pistol?.13:.28,pistol?.12:.86,0);
  const matrix=mount.computeWorldMatrix(true);
  const targets:V[]=[];
  for(const [i,[upper,lower,hand,index,little,middle]] of arms.entries()){
   const support=i===1&&!pistol;
   const target=i===0?new V(-.036,0,-.085):pistol?new V(.058,-.014,-.065):
     new V(.043,-.043,id===1?.209:.221);
   const a=pos(upper),b=pos(lower),c=pos(hand);
   const end=V.TransformCoordinates(target,matrix);
   targets.push(end);
   const elbow=joint(a,end,b.subtract(a),c.subtract(b),new V(i?.7:-.7,-1,-.28));
   align(upper,b.subtract(a),elbow.subtract(a));
   const moved=pos(lower);
   align(lower,pos(hand).subtract(moved),end.subtract(moved));
   const up=V.TransformNormal(support?new V(0,.4,-1):V.Up(),matrix).normalize();
   const edge=()=>pos(index).subtract(pos(little));
   align(hand,edge(),up);
   const along=pos(middle).subtract(pos(hand));
   const palm=along.subtract(up.scale(V.Dot(along,up))).normalize();
   const forward=V.TransformNormal(support?new V(-.18,1,.4):new V(i?-.32:.08,0,1),matrix).normalize();
   hand.rotate(up,Math.atan2(V.Dot(up,V.Cross(palm,forward)),V.Dot(palm,forward)),Space.WORLD);
  }
  return targets;
 };
}
