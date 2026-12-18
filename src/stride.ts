import {Quaternion as Q,Vector3 as V} from '@babylonjs/core/Maths/math.vector.js';

const radius=1.76,step=.515,period=.49;
const ease=(x:number)=>x*x*(3-2*x);
export const sides=[-1,1] as const;
export function route(distance:number,side=0){
 const yaw=distance/radius;
 const reach=radius-side*.14;
 return {yaw,x:-.65+radius-Math.cos(yaw)*reach,z:Math.sin(yaw)*reach};
}

// Each plant records a distance on the arc, not an offset from a moving hip.
// A stop finishes the current step, then brings the trailing foot alongside it.
export class Stride {
 requested=false;
 private anchors=[0,0];
 private swing=0;
 private destination=0;
 private elapsed=0;
 private stepping=false;
 get moving(){return this.stepping;}
 get distance(){return (this.anchors[0]+this.anchors[1])/2;}
 advance(seconds:number){
  while(seconds>1e-9){
   if(!this.stepping){
    const lead=this.anchors[1-this.swing];
    if(!this.requested&&this.anchors[this.swing]===lead)break;
    this.destination=lead+(this.requested?step:0);
    this.stepping=true;
   }
   const dt=Math.min(period-this.elapsed,seconds);
   this.elapsed+=dt;seconds-=dt;
   if(this.elapsed>=period-1e-9){
    this.anchors[this.swing]=this.destination;
    this.swing=1-this.swing;this.elapsed=0;this.stepping=false;
   }
  }
  return this.sample();
 }
 sample(){
  const i=this.swing,u=this.elapsed/period;
  const span=this.stepping?this.destination-this.anchors[i]:0;
  const first=this.anchors[0]===this.anchors[1],last=this.destination===this.anchors[1-i];
  const travel=first?u*u:last?u*(2-u):u;
  const distance=this.distance+span*.5*travel;
  const root=route(distance);
  const weight=Math.sin(Math.PI*u);
  const sway=-sides[i]*weight;
  const support=first?ease(u):last?1-ease(u):1;
  const hips=new V(.036*sway,.905+support*(-.055+.041*weight*weight),0);
  const feet=sides.map((side,j)=>{
   const t=j===i?Math.min(1,Math.max(0,(u-.085)/.83)):0;
   const plant=route(this.anchors[j]+span*ease(t),side);
   const x=plant.x-root.x,z=plant.z-root.z;
   const lift=Math.sin(Math.PI*t)**2;
   const ankle=new V(x*Math.cos(root.yaw)-z*Math.sin(root.yaw),.09+.112*lift,x*Math.sin(root.yaw)+z*Math.cos(root.yaw));
   const pitch=.29*lift*Math.cos(Math.PI*t);
   const rotation=Q.RotationYawPitchRoll(plant.yaw-root.yaw,pitch,0);
   return {ankle,rotation,lift,plant,side};
  });
  return {root,hips,feet,sway,twist:sides[i]*Math.cos(Math.PI*u)*support,distance};
 }
}

// Intersect two spheres and pick the point on the bend side of the chain.
export function joint(a:V,b:V,upper:V,lower:V,pole:V){
 const axis=b.subtract(a),length=axis.length();
 axis.scaleInPlace(1/length);
 const along=(upper.lengthSquared()-lower.lengthSquared()+length*length)/(2*length);
 const bend=pole.subtract(axis.scale(V.Dot(axis,pole))).normalize();
 return a.add(axis.scale(along)).addInPlace(bend.scale(Math.sqrt(Math.max(0,upper.lengthSquared()-along*along))));
}
