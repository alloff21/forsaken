import {Quaternion,Ray,Vector3,type Scene,type TransformNode} from '@babylonjs/core';

type Limb={side:number;hip:TransformNode;knee:TransformNode;shoulder:TransformNode;elbow:TransformNode};
type Particle={p:Vector3;prev:Vector3;r:number};

// Verlet particles in world coordinates. A braced torso carries four two-link chains.
// Only nearby collision hulls participate, and the solver sleeps after settling.
export function falling(scene:Scene,root:TransformNode,trunk:TransformNode,limbs:Limb[],seed:number){
 const origin=root.position.add(new Vector3(0,.64,0));
 const floor=scene.pickWithRay(new Ray(origin,Vector3.Down(),7),m=>m.checkCollisions);
 const base=floor?.pickedPoint?.y??root.position.y;
 const normal=floor?.getNormal(true)??Vector3.Up();
 const boxes=scene.meshes.filter(m=>m.checkCollisions&&m!==floor?.pickedMesh&&!m.name.endsWith(' ramp'))
  .map(m=>m.getBoundingInfo().boundingBox).filter(({minimumWorld:a,maximumWorld:b})=>
   a.x<origin.x+3&&b.x>origin.x-3&&a.z<origin.z+3&&b.z>origin.z-3&&b.y>base+.01&&a.y<origin.y+2);
 const points:Particle[]=[],links:{a:Particle;b:Particle;length:number;min:number}[]=[];
 const yaw=root.rotation.y+(seed%2?Math.PI:0)+.38*Math.sin(seed);
 const impulse=new Vector3(Math.sin(yaw),0,Math.cos(yaw));
 const world=(node:TransformNode,y=0)=>Vector3.TransformCoordinates(new Vector3(0,y,0),node.computeWorldMatrix(true));
 function particle(p:Vector3,r:number,push:number){
  const prev=p.subtract(impulse.scale(push/120));
  const result={p,prev,r};points.push(result);return result;
 }
 function link(a:Particle,b:Particle,min=0){
  links.push({a,b,length:Vector3.Distance(a.p,b.p),min});
 }
 const pelvis=particle(world(trunk),.16,.27),chest=particle(world(trunk,.505),.17,1.9);
 const head=particle(world(trunk,.735),.134,2.1);
 const chains=limbs.map(l=>{
  const hip=particle(world(l.hip),.1,.24),knee=particle(world(l.knee),.092,.1);
  const foot=particle(world(l.knee,-.42),.095,-.5);
  const shoulder=particle(world(l.shoulder),.108,1.65);
  const elbow=particle(world(l.elbow),.08,.56);
  const hand=particle(world(l.elbow,-.31),.067,.4+Math.sin(seed+l.side));
  hand.prev.x+=l.side*.01;
  link(hip,knee);link(knee,foot);link(hip,foot,.54);
  link(shoulder,elbow);link(elbow,hand);link(shoulder,hand,.29);
  return {l,hip,knee,foot,shoulder,elbow,hand};
 });
 const torso=[pelvis,chest,head,...chains.flatMap(c=>[c.hip,c.shoulder])];
 torso.forEach((a,i)=>torso.slice(i+1).forEach(b=>link(a,b)));
 link(chains[0].knee,chains[1].knee,.2);
 link(chains[0].foot,chains[1].foot,.2);
 function collide({p,prev,r}:Particle){
  const ground=base-(normal.x*(p.x-origin.x)+normal.z*(p.z-origin.z))/Math.max(.65,normal.y);
  if(p.y<ground+r){
   p.y=ground+r;
   prev.x+=(p.x-prev.x)*.46;prev.z+=(p.z-prev.z)*.46;
  }
  for(const {minimumWorld:a,maximumWorld:b} of boxes){
   if(p.x<a.x-r||p.x>b.x+r||p.y<a.y-r||p.y>b.y+r||p.z<a.z-r||p.z>b.z+r)continue;
   const x=p.x<(a.x+b.x)/2?a.x-r-p.x:b.x+r-p.x;
   const y=p.y<(a.y+b.y)/2?a.y-r-p.y:b.y+r-p.y;
   const z=p.z<(a.z+b.z)/2?a.z-r-p.z:b.z+r-p.z;
   if(Math.abs(x)<Math.min(Math.abs(y),Math.abs(z)))p.x+=x;
   else if(Math.abs(y)<Math.abs(z))p.y+=y;
   else p.z+=z;
  }
 }
 const delta=Vector3.Zero();
 function integrate(){
  for(const {p,prev} of points){
   p.subtractToRef(prev,delta);prev.copyFrom(p);
   p.addInPlace(delta.scaleInPlace(.995));p.y-=14/14400;
  }
  for(let n=0;n<7;n++){
   for(const {a,b,length,min} of links){
    b.p.subtractToRef(a.p,delta);
    const d=delta.length();
    if(d<.00001||(min&&d>=min))continue;
    delta.scaleInPlace(.5*(1-(min||length)/d));
    a.p.addInPlace(delta);b.p.subtractInPlace(delta);
   }
   for(const point of points)collide(point);
  }
 }
 function align(node:TransformNode,a:Particle,b:Particle,parent:Quaternion){
  const q=Quaternion.FromUnitVectorsToRef(Vector3.Down(),b.p.subtract(a.p).normalize(),Quaternion.Identity());
  node.rotationQuaternion=parent.conjugate().multiply(q);
  return q;
 }
 const inv=root.computeWorldMatrix(true).clone().invert();
 let elapsed=0,steps=0;
 return (dt:number)=>{
  if(elapsed>=3)return;
  elapsed+=Math.min(.2,dt);
  while(steps<elapsed*120){integrate();steps++;}
  const up=chest.p.subtract(pelvis.p).normalize();
  const axis=chains[1].shoulder.p.subtract(chains[0].shoulder.p);
  const front=Vector3.Cross(axis,up).normalize();
  const q=Quaternion.RotationQuaternionFromAxis(Vector3.Cross(up,front),up,front);
  trunk.position.copyFrom(Vector3.TransformCoordinates(pelvis.p,inv));
  trunk.rotationQuaternion=Quaternion.RotationYawPitchRoll(-root.rotation.y,0,0).multiply(q);
  for(const {l,hip,knee,foot,shoulder,elbow,hand} of chains){
   const thigh=align(l.hip,hip,knee,q),arm=align(l.shoulder,shoulder,elbow,q);
   align(l.knee,knee,foot,thigh);align(l.elbow,elbow,hand,arm);
  }
 };
}
