import {Quaternion as Q,Space,Vector3 as V,type TransformNode} from '@babylonjs/core';
import {joint} from './stride.ts';
import {unarmed} from './rangeWeapons.ts';

export const radius=2.85;
export const limits=[18,30,5,30,12];
export const muzzle=[[.073,.168],[.093,.612],[.035,.91],[.091,.63],[.065,.69]];
export const smooth=(x:number)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const mix=(a:number,b:number,f:number)=>a+(b-a)*f;
export type Pace='idle'|'walk'|'run'|'low';
export class Drill{
 pace:Pace='idle';
 weapon=0;
 aiming=false;
 down=false;
 ammo=[...limits];
 angle=0;
 cycle=0;
 travel=0;
 run=0;
 low=0;
 aim=0;

 shot=10;
 reload=0;
 fall=0;
 get rounds(){return this.ammo[this.weapon]??0;}
 get armed(){return this.weapon!==unarmed;}
 get kick(){return Math.sin(Math.min(1,this.shot/.22)*Math.PI)*Math.exp(-this.shot*8)*[1.15,.85,1.6,1.08,1.23,0][this.weapon];}
 get reloading(){return smooth(this.reload/.24)*smooth((1-this.reload)/.21);}
 get collapse(){return smooth(this.fall/.79);}
 select(id:number){
  if(this.down)return;
  this.weapon=id;this.reload=0;this.shot=10;
  if(!this.armed)this.aiming=false;
 }
 fire(){
  if(this.down||this.reload||!this.rounds||this.shot<[.22,.12,.88,.15,.72][this.weapon])return false;
  this.ammo[this.weapon]--;this.shot=0;return true;
 }
 load(){
  if(!this.down&&this.armed&&!this.reload){this.reload=.0001;this.shot=10;}
 }
 knockDown(){
  this.down=!this.down;this.reload=0;this.shot=10;this.aiming=false;
  this.pace='idle';this.fall=0;
  if(!this.down)this.low=this.travel=this.run=this.aim=0;
 }
 step(seconds:number){
  // Substeps keep distance and transition rates independent of render frequency.
  for(let left=seconds;left>1e-8;left-=1/120){
   const dt=Math.min(left,1/120);
   this.shot+=dt;
   if(this.down){this.fall=Math.min(2,this.fall+dt);continue;}
   if(this.reload){
    this.reload+=dt/[1.85,2.25,2.55,2.4,2.6][this.weapon];
    if(this.reload>=1){this.ammo[this.weapon]=limits[this.weapon];this.reload=0;}
   }
   const blend=1-Math.exp(-dt*9);
   this.travel=mix(this.travel,Number(this.pace==='walk'||this.pace==='run'),blend);
   this.run=mix(this.run,Number(this.pace==='run'),blend);
   this.low=mix(this.low,Number(this.pace==='low'),blend);
   this.aim=mix(this.aim,Number(this.aiming&&!this.reload),blend);
   const stride=dt*this.travel*(1.04+.61*this.run);
   this.cycle+=stride;
   this.angle+=stride*(.35+.14*this.run);
  }
 }
}

// A planted boot stays at a fixed angle around the course. The two lanes
// share angular velocity but cover different distances on the bend.
export function footstep(cycle:number,run:number,lane:number,side:number){
 const u=(cycle+(side>0?.5:0))%1;
 const stance=.57-.21*run;
 const t=Math.max(0,(u-stance)/(1-stance));
 const lift=Math.sin(Math.PI*t)**2;
 const delta=(stance/2-u+smooth(t))*(.35+.14*run);
 const r=radius-lane-side*.12;
 const pitch=Math.sin(t*2*Math.PI)*Math.sin(t*Math.PI)*(.44+.46*run);
 return {x:radius-lane-Math.cos(delta)*r-.033*Math.sin(delta),z:Math.sin(delta)*r-.033*Math.cos(delta),
  y:.13+lift*(.082+.14*run)+Math.max(0,Math.sin(pitch))*.15,delta,pitch,lift};
}

// Vertical free flight followed by inelastic contact with a horizontal plane.
export function impact(height:number,seconds:number,restitution:number){
 let time=Math.max(0,seconds),speed=Math.sqrt(2*9.81*height);
 const hit=speed/9.81;
 if(time<hit)return height-4.905*time*time;
 time-=hit;
 for(speed*=restitution;speed>.035;speed*=restitution){
  const period=2*speed/9.81;
  if(time<period)return Math.max(0,time*(speed-4.905*time));
  time-=period;
 }
 return 0;
}

export const position=(n:TransformNode)=>n.computeWorldMatrix(true).getTranslation();
export function align(node:TransformNode,from:V,to:V){
 const q=Q.FromUnitVectorsToRef(from.normalize(),to.normalize(),Q.Identity());
 const axis=new V(q.x,q.y,q.z);
 if(axis.lengthSquared()>1e-12)node.rotate(axis.normalize(),2*Math.acos(Math.min(1,q.w)),Space.WORLD);
}
function chain(top:TransformNode,mid:TransformNode,end:TransformNode,target:V,pole:V){
 const a=position(top),b=position(mid),c=position(end);
 const elbow=joint(a,target,b.subtract(a),c.subtract(b),pole);
 align(top,b.subtract(a),elbow.subtract(a));
 const pivot=position(mid);
 align(mid,position(end).subtract(pivot),target.subtract(pivot));
}

export function bodyMotion(nodes:TransformNode[],lane:number,travelDirection?:V){
 const bone=(name:string)=>nodes.find(n=>n.name.startsWith('CC_Base_'+name+'_'))!;
 const hip=bone('Hip'),waist=bone('Waist'),head=bone('Head');
 const limbs=['R_','L_'].map((s,i)=>{
  const foot=bone(s+'Foot');
  position(foot);
  return {side:i?1:-1,thigh:bone(s+'Thigh'),calf:bone(s+'Calf'),foot,
   upper:bone(s+'Upperarm'),lower:bone(s+'Forearm'),hand:bone(s+'Hand'),
   rest:foot.absoluteRotationQuaternion.clone()};
 });
 const origin=position(hip).x;
 const chest=bone('Spine02');
 const lastArms=limbs.flatMap(({upper,lower,hand})=>[upper,lower,hand]).map(node=>({
  node,rotation:node.rotationQuaternion!.clone()
 }));
 function remember(){
  for(const {node,rotation} of lastArms)rotation.copyFrom(node.rotationQuaternion!);
 }
 function solve(d:Drill){
  const {travel,low,fall,run}=d;
  const phase=2*Math.PI*(d.cycle+(lane>0?.42:0));
  const sway=Math.sin(phase-.12)*travel;
  const drop=smooth(fall/.53),tip=smooth((fall-.09)/.64);
  const start=position(hip);
  const weight=Math.min(1,travel+low);
  const x=mix(start.x,origin+.022*sway,weight);
  const y=mix(start.y,.842-.046*run+.022*Math.cos(2*phase+2.9)*(.8+run)-.267*low,weight);
  const z=mix(start.z,-.03-.136*low,weight);
  const floor=.164;
  const h=impact(y-floor,fall*.68,.14);
  hip.setAbsolutePosition(new V(x,floor+h,mix(z,-.51,drop)));
  hip.rotate(V.Up(),.079*travel*Math.cos(phase)*(1-drop),Space.WORLD);
  hip.rotate(V.Right(),-1.53*tip,Space.WORLD);
  const lean=(.09*travel+.16*run+.36*low)*(1-drop);
  waist.rotate(V.Right(),lean+.32*Math.sin(Math.PI*drop),Space.WORLD);
  // Retain the hip hinge while keeping eyes and sights at the same elevation.
  chest.rotate(V.Right(),-lean*(d.armed?.92:.52),Space.WORLD);
  if(fall>0)for(const {node,rotation} of lastArms){
   Q.SlerpToRef(rotation,node.rotationQuaternion!,smooth(fall/.48),node.rotationQuaternion!);
  }
  head.rotate(V.Up(),(lane>0?-.38:.32)*tip,Space.WORLD);
  for(const {side,thigh,calf,foot,rest,upper,lower,hand} of limbs){
   const f=footstep(d.cycle+(lane>0?.42:0),run,lane,side);
   if(travelDirection){
    // Straight stride in the direction of motion, independent of aim yaw.
    const along=f.delta*radius;
    f.x=side*.12+travelDirection.x*along;
    f.z=travelDirection.z*along;
    f.delta=0;
   }
   const curl=smooth((fall-.18)/.67);
   const ankle=new V(mix(side*(.167+.04*low),f.x,travel),mix(.13,f.y,travel),mix(-.05,f.z,travel));
   ankle.x+=mix(origin,lane,travel);
   const landed=new V(origin+side*(side>0?.22:.29),.106,side>0?.251:.177);
   chain(thigh,calf,foot,V.Lerp(ankle,landed,curl),new V(side*(.17+.32*low+.5*drop),drop,1-drop));
   const rot=Q.RotationYawPitchRoll((f.delta-side*.21)*travel*(1-curl),mix(f.pitch*travel,-1.38,curl),side*.49*curl);
   calf.computeWorldMatrix(true);
   foot.rotationQuaternion=calf.absoluteRotationQuaternion.conjugate().multiply(rot).multiply(rest);
   if(fall>.12){
    const release=smooth((fall-.12)/.52);
    const palm=new V(origin+side*(side>0?.49:.425),.082,side>0?-.65:-.54);
    chain(upper,lower,hand,V.Lerp(position(hand),palm,release),new V(side*.45,-.55,-1));
   }else if(!d.armed&&travel){
    upper.rotate(V.Right(),side*.48*Math.cos(phase)*travel,Space.WORLD);
    lower.rotate(V.Right(),-(.33+.65*run)*travel,Space.WORLD);
   }
  }
 }
 return {solve,remember};
}

// Displacement of the visible magazine or fore-end in the local weapon frame.
export function mechanism(d:Drill){
 const t=d.reload,id=d.weapon;
 if(id===4)return new V(0,0,-.089*(t?smooth((t-.47)/.12)*smooth((.84-t)/.12):smooth((d.shot-.17)/.16)*smooth((.55-d.shot)/.17)));
 if(id===2)return new V(0,0,-.057*(t?smooth((t-.15)/.17)*smooth((.82-t)/.14):smooth((d.shot-.24)/.15)*smooth((.78-d.shot)/.19)));
 const out=smooth((t-.23)/.2)*smooth((.8-t)/.21);
 const belt=smooth((t-.38)/.13)*smooth((.67-t)/.13);
 return new V(.12*belt,-(.19*out+.1*belt),-.19*belt+(id===0?-.053:.012)*out);
}
