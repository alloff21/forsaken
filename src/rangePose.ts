import {align,position as pos,mechanism,smooth,type Drill} from './rangeMotion.ts';
import {arsenal,unarmed} from './rangeWeapons.ts';
import {Quaternion as Q,Space,Vector3 as V,type TransformNode} from '@babylonjs/core';
import {joint} from './stride.ts';

// Calibrated in weapon space. +Z follows the barrel, +X points to the left glove.
const fingers=['Index','Mid','Ring','Pinky','Thumb'];
export function rangePose(nodes:TransformNode[],mount:TransformNode){
 const find=(id:string)=>nodes.find(n=>n.name.startsWith('CC_Base_'+id+'_'))!;
 const arms=['R','L'].map(side=>{
  const bone=(name:string)=>find(side+'_'+name);
  return {clavicle:bone('Clavicle'),upper:bone('Upperarm'),lower:bone('Forearm'),hand:bone('Hand'),
   digits:fingers.map(name=>[1,2,3].map(i=>bone(name+i)))};
 });
 const spine=find('Spine02'),neck=find('NeckTwist01');
 const reference=pos(spine);
 // The idle clip includes large sideways glances. Retain breathing and small
 // head movements while the weapon is raised, with no edits to the source GLB.
 const gaze=[neck,find('NeckTwist02'),find('Head')].map(node=>({
  node,neutral:node.rotationQuaternion!.clone()
 }));
 return (id:number,d?:Drill)=>{
  if(id===unarmed)return;
  const aim=d?.aim??0,kick=d?.kick??0,load=d?.reloading??0;
  const bob=d?Math.sin(d.cycle*4*Math.PI)*d.travel:0;
  const weapon=arsenal[id];
  const pistol=weapon.grip==='pistol',wood=weapon.grip==='stock';
  for(const {node,neutral} of gaze){
   const rotation=node.rotationQuaternion!;
   Q.SlerpToRef(neutral,rotation,pistol?.18:.09,rotation);
  }
  // Distribute the reach over the torso and shoulder girdle before solving the arms.
  const yaw=pistol?-.09:-.64;
  spine.rotate(V.Up(),yaw,Space.WORLD);
  spine.rotate(V.Right(),pistol?.10:.21,Space.WORLD);
  neck.rotate(V.Up(),-yaw+(pistol?0:.19),Space.WORLD);
  neck.rotate(V.Forward(),pistol?0:.24,Space.WORLD);
  for(const [i,arm] of arms.entries()){
   arm.clavicle.rotate(V.Up(),(i?-1:1)*(pistol?.68:.37),Space.WORLD);
  }
  if(pistol){
   mount.position.set(-.032+.039*aim+.038*load,1.515+.047*aim+.022*kick-.136*load+.012*bob,
    .504-.032*aim-.071*kick-.087*load);
   mount.position.addInPlace(pos(spine).subtract(reference));
   mount.rotation.set(.015-.05*aim-.23*kick-.33*load+.036*bob,.05-.12*aim+.34*load,-.52*load+.025*kick);
  }else{
   // Rotate about the butt pad. Solve in world space, then convert the
   // grip back to the stand frame before calculating both wrist targets.
   mount.rotation.set(.038-.04*aim-.145*kick+.16*load+.021*bob,.29-.048*aim+.18*load,-.32*load+.023*kick);
   const pad=V.FromArray(weapon.pad);
   const pivot=pos(arms[0].upper).addInPlaceFromFloats(.054-.012*load,.067+.006*aim-.009*load,.144+.048*load);
   const offset=V.TransformNormal(pad,mount.computeWorldMatrix(true));
   mount.setAbsolutePosition(pivot.subtract(offset));
  }
  neck.rotate(V.Right(),.026*aim-(d?.low??0)*.07,Space.WORLD);
  const matrix=mount.computeWorldMatrix(true);
  const axis=(x:number,y:number,z:number)=>V.TransformNormal(new V(x,y,z),matrix).normalize();
  const targets:V[]=[];
  for(const [i,{upper,lower,hand,digits}] of arms.entries()){
   const support=i===1&&!pistol;
   let target:V;
   if(i===0)target=wood?new V(-.036,-.012,-.084):new V(-.041,-.011,-.086);
   else target=V.FromArray(weapon.support);
   if(d&&i===1){
    const offset=mechanism(d);
    if(id===4)target.addInPlace(offset);
    if(d.reload){
     const t=d.reload;
     const grip=smooth(t/.21)*smooth((1-t)/.2);
     const belt=smooth(t/.25)*smooth((.57-t)/.25);
     const goal=wood?new V(.076,.035-.23*belt,.115-.17*belt):new V(.062,pistol?-.053:-.02,pistol?-.024:.127);
     if(!wood)goal.addInPlace(offset);
     target=V.Lerp(target,goal,grip);
    }
   }
   const a=pos(upper),b=pos(lower),c=pos(hand);
   const end=V.TransformCoordinates(target,matrix);
   targets.push(end);
   const elbow=joint(a,end,b.subtract(a),c.subtract(b),new V(i?.38:pistol?-.87:wood?-1.55:-1.42,-1,-.32));
   align(upper,b.subtract(a),elbow.subtract(a));
   const moved=pos(lower);
   align(lower,pos(hand).subtract(moved),end.subtract(moved));

   // Define the hand frame by the row of knuckles and the long axis of the palm.
   const up=support?axis(0,.24,.971):wood?axis(0,.983,.184):axis(0,1,.17);
   const [index,middle,,little]=digits;
   align(hand,pos(index[0]).subtract(pos(little[0])),up);
   const along=pos(middle[0]).subtract(pos(hand));
   const palm=along.subtract(up.scale(V.Dot(along,up))).normalize();
   const forward=support?axis(-.68,-.711,.176):wood?axis(.04,-.184,.983):axis(i?-.12:.06,-.17,1);
   hand.rotate(up,Math.atan2(V.Dot(up,V.Cross(palm,forward)),V.Dot(palm,forward)),Space.WORLD);

   // Match the first two segments of each finger to its own contact arc.
   // The last phalanx inherits the curl in the supplied clip.
   for(const [j,[base,mid,tip]] of digits.entries()){
    let first:V,second:V;
    if(support){
     first=axis(-1,.44+j*.043,.08);second=axis(-.44,1,.13);
     if(j===4){first=axis(-.18,.76,.62);second=axis(-.12,.36,1);}
    }else if(i){
     first=axis(-.95,-.05,.32);second=axis(-1,.02,-.24);
     if(j===4){first=axis(-.24,.72,1);second=axis(-.12,.03,1);}
    }else if(j===0){
     first=axis(-.04,.28-.24*kick,1);second=axis(.07+.9*kick,.06,1);
    }else if(j===4){
     first=axis(.86,.73,.28);second=axis(.86,.08,.75);
     if(wood){first=axis(.9,.59,.25);second=axis(.78,-.14,.7);}
    }else{
     first=axis(1,-.06,.46-j*.06);second=axis(.56,-.12,-1);
     if(wood){first=axis(.92,-.46+.17*(j-1),-.18);second=axis(.54,.86,-.22);}
    }
    align(base,pos(mid).subtract(pos(base)),first);
    align(mid,pos(tip).subtract(pos(mid)),second);
   }
  }
  return targets;
 };
}
