import {Quaternion as Q,Vector3 as V} from '@babylonjs/core/Maths/math.vector.js';

const radius=1.76,step=.51;
const ease=(x:number)=>x*x*(3-2*x);
const swingPhase=(u:number)=>Math.min(1,Math.max(0,(u-.045)/.88));
function settle(start:number,from:number,speed:number,t:number){
 const r=(t-start)/(1-start);
 const slope=Math.min(speed*(1-start),3*(1-from));
 return from+(1-from)*ease(r)+slope*r*(1-r)**2;
}
function footTravel(t:number,braking:number|null){
 if(braking===null)return ease(t);
 // Preserve the travelled distance when cutting a stride short. Limit the
 // tangent so the swinging boot cannot overshoot, then slide backwards.
 const start=swingPhase(braking),from=2*ease(start);
 return settle(start,from,12*start*(1-start),t);
}
export const sides=[-1,1] as const;
export function route(distance:number,side=0){
 const yaw=distance/radius;
 const reach=radius-side*.093;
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
 private period=.5;
 private stepping=false;
 private brakeAt:number|null=null;
 get moving(){return this.stepping;}
 get distance(){return (this.anchors[0]+this.anchors[1])/2;}
 advance(seconds:number){
  while(seconds>1e-9){
   if(!this.stepping){
    const lead=this.anchors[1-this.swing];
    if(!this.requested&&this.anchors[this.swing]===lead)break;
    this.destination=lead+(this.requested?step:0);
    // Slightly longer outside step, with extra time to set off and settle.
    this.period=.477+.016*Math.sin(lead*1.74)-.009*sides[this.swing]
     +(!this.requested?.078:this.anchors[this.swing]===lead?.106:0);
    this.brakeAt=null;
    this.stepping=true;
   }
   // In early swing there is still room to plant beside the supporting foot.
   if(!this.requested&&this.elapsed<this.period*.485&&this.brakeAt===null&&
      this.destination!==this.anchors[1-this.swing]&&this.anchors[0]!==this.anchors[1]){
    this.brakeAt=this.elapsed/this.period;
    this.destination=this.anchors[1-this.swing];
   }
   const dt=Math.min(this.period-this.elapsed,seconds);
   this.elapsed+=dt;seconds-=dt;
   if(this.elapsed>=this.period-1e-9){
    this.anchors[this.swing]=this.destination;
    this.swing=1-this.swing;this.elapsed=0;this.stepping=false;
   }
  }
  return this.sample();
 }
 sample(){
  const i=this.swing,u=this.elapsed/this.period;
  const span=this.stepping?this.destination-this.anchors[i]:0;
  const first=this.anchors[0]===this.anchors[1],last=this.destination===this.anchors[1-i];
  const braking=this.stepping?this.brakeAt:null;
  const blend=braking===null?1:ease(Math.min(1,Math.max(0,(u-braking)/(.96-braking))));
  const travel=braking!==null?settle(braking,2*braking,2,u):first?u*u:last?u*(2-u):u;
  const distance=this.distance+span*.5*travel;
  const root=route(distance);
  const phase=Math.PI*u;
  const support=first?ease(u):last?1-(braking===null?ease(u):blend):1;
  const swing=sides[i];
  // Weight crosses over before the passing pose. The pelvis leads the chest.
  const sway=-swing*(Math.sin(phase)+.16*Math.cos(phase)*support);
  const twist=swing*Math.cos(phase)*support;
  const pelvis=Q.RotationYawPitchRoll(.091*twist-.022*sway,0,-.037*sway);
  const rise=Math.sin(phase-.19)**2;
  const hips=new V(.028*sway,.91+support*(-.048+.039*rise),.009*Math.sin(phase*2)*support);
  const feet=sides.map((side,j)=>{
   const t=j===i?swingPhase(u):0;
   const plant=route(this.anchors[j]+(j===i?span*footTravel(t,braking):0),side);
   const x=plant.x-root.x,z=plant.z-root.z;
   // Early heel lift, toe clearance, then heel-first landing. Preserve the
   // lowest edge of the sole through the roll, including at low frame rates.
   const lift=Math.sin(Math.PI*t)**2;
   const roll=Math.sin(2*Math.PI*t)*Math.sin(Math.PI*t);
   const pitch=roll*(roll>0?.53:.26)*(first?.69:last?1-.31*blend:1);
   const tilt=Math.sin(pitch);
   const height=.09*Math.cos(pitch)+.05*tilt+.14*Math.hypot(tilt,.17*lift)
    +lift*(.041+.019*Math.cos(Math.PI*t));
   const ankle=new V(x*Math.cos(root.yaw)-z*Math.sin(root.yaw)+side*.018*lift,
    height,x*Math.sin(root.yaw)+z*Math.cos(root.yaw)-.058*lift);
   const rotation=Q.RotationYawPitchRoll(plant.yaw-root.yaw+side*.075,pitch,0);
   return {ankle,rotation,lift,plant,side};
  });
  return {root,hips,pelvis,feet,sway,twist,support,distance};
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
