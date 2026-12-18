import {Quaternion as Q,Vector3 as V,type TransformNode} from '@babylonjs/core';
import {Stride,joint,sides} from './stride.ts';

// The rest axes exported from Blender are parallel. All targets are solved in
// actor space, then converted into the local axes of the actual parent joint.
export function studyActor(root:TransformNode,weapon:TransformNode,shades:TransformNode[]){
 const nodes=root.getChildTransformNodes();
 function bone(name:string){
  const node=nodes.find(n=>n.name===name);
  if(!node)throw new Error('Missing study joint '+name);
  return node;
 }
 const hips=bone('hips'),chest=bone('chest'),neck=bone('neck'),carry=bone('carry');
 const legs=sides.map(s=>({thigh:bone('thigh'+s),shin:bone('shin'+s),boot:bone('boot'+s)}));
 const arms=sides.map(s=>({upper:bone('upper'+s),lower:bone('lower'+s)}));
 const grip=Q.RotationYawPitchRoll(-.93,0,-.24);
 const wrists=[new V(-.396,-.04,.038),new V(-.045,-.034,-.078)];
 const rotate=(v:V,q:Q)=>v.rotateByQuaternionToRef(q,V.Zero());
 const origin=carry.position.clone();
 weapon.parent=carry;weapon.position.setAll(0);weapon.rotationQuaternion=grip;
 const stride=new Stride();
 const solve=(upper:TransformNode,lower:TransformNode,end:V,from:V,to:V,pole:V)=>{
  const middle=joint(from,to,lower.position,end,pole);
  const q=Q.FromUnitVectorsToRef(lower.position.normalizeToNew(),middle.subtract(from).normalize(),Q.Identity());
  const r=Q.FromUnitVectorsToRef(end.normalizeToNew(),to.subtract(middle).normalize(),Q.Identity());
  upper.rotationQuaternion=q;lower.rotationQuaternion=q.conjugate().multiply(r);
  return r;
 };
 let time=0;
 function update(dt:number){
  time+=dt;
  const frame=stride.advance(dt);
  const {root:at,feet,sway,twist,pelvis,support}=frame;
  root.position.set(at.x,0,at.z);root.rotation.y=at.yaw;
  hips.position.copyFrom(frame.hips);
  hips.rotationQuaternion=pelvis;
  const breath=Math.sin(2.29*time+.21*Math.sin(time*.82));
  const look=Math.sin(time*.83)+.32*Math.sin(time*1.83);
  const shoulder=-.083*twist-.034*sway;
  const torso=Q.RotationYawPitchRoll(shoulder+.014*look,
   .064+.052*support+.013*breath+.012*sway*twist,-.022*sway+.008*look);
  chest.rotationQuaternion=pelvis.conjugate().multiply(torso);
  neck.rotationQuaternion=torso.conjugate().multiply(Q.RotationYawPitchRoll(
   .16*support+.115*look,.036+.021*Math.sin(1.25*time),.012*sway));
  carry.rotationQuaternion=Q.RotationYawPitchRoll(.034*twist,.019*breath-.032*support+.018*sway*twist,.027*sway);
  carry.position.copyFrom(origin).addInPlaceFromFloats(.005*sway,.005*breath-.009*support,-.007*sway);
  for(const [i,{ankle,rotation,lift,side}] of feet.entries()){
   const {thigh,shin,boot}=legs[i];
   const lower=solve(thigh,shin,boot.position,hips.position.add(rotate(thigh.position,pelvis)),ankle,new V(side*.09,0,1));
   thigh.rotationQuaternion=pelvis.conjugate().multiply(thigh.rotationQuaternion!);
   boot.rotationQuaternion=lower.conjugate().multiply(rotation);
   const shade=shades[i];
   shade.position.set(ankle.x,.004,ankle.z+.046);shade.scaling.setAll(1-lift*.48);
   shade.rotationQuaternion=rotation.clone();shade.rotationQuaternion.x=shade.rotationQuaternion.z=0;shade.rotationQuaternion.normalize();
   // Both wrist targets and the stock inherit the same chest and carry motion.
   const {upper,lower:forearm}=arms[i];
   const local=rotate(wrists[i],grip);
   const rest=origin.add(local).subtract(upper.position).subtract(forearm.position);
   const wrist=carry.position.add(rotate(local,carry.rotationQuaternion));
   solve(upper,forearm,rest,upper.position,wrist,new V(side*.82,-1,-.38));
  }
 }
 update(0);
 return {stride,update};
}
