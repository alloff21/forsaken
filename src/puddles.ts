import {Ray,Scene,Mesh,VertexData,Vector3,Color3,StandardMaterial,MirrorTexture,Plane,MeshBuilder,Texture,DynamicTexture} from '@babylonjs/core';
export function addPuddles(scene:Scene){
 const roadLevel=.058;
 const mirror=new MirrorTexture('road planar reflection',512,scene,true);
 mirror.mirrorPlane=new Plane(0,-1,0,roadLevel);mirror.level=.78;mirror.refreshRate=2;
 // Reflect nearby buildings and sky, not water itself, plants, player body or ground.
 mirror.renderList=scene.meshes.filter(m=>m.name==='sky dome'||(/^(production|warehouse|admin|maintenance) /.test(m.name)&&!/(floor|column|beam|base stripe)/.test(m.name))).slice(0,480);
 const water=new StandardMaterial('shallow rainwater',scene);water.diffuseColor=new Color3(.16,.18,.17);water.specularColor=new Color3(.65,.65,.65);water.specularPower=96;water.reflectionTexture=mirror;water.alpha=.85;water.backFaceCulling=false;water.disableLighting=false;
 const damp=new StandardMaterial('wet asphalt edge',scene);damp.diffuseColor=new Color3(.18,.19,.19);damp.specularColor=new Color3(.08,.08,.08);damp.alpha=.36;damp.backFaceCulling=false;
 const seep=water.clone('basement seepage');seep.reflectionTexture=null;seep.diffuseColor=new Color3(.085,.096,.073);
 const locations=[[-4.7,9, .85,2.1],[-3.9,19,1.15,2.7],[3.6,25,1.25,2.4],[-4.5,31,.65,1.5],[4.3,-13,.8,2.3],[-38,19,1.3,1.95],[-42,33,1.4,2.7],[54,37,1.25,2.45],[56,60,1.5,2.1],[45,-56,1.75,.78],[55,-41,2.3,1.1],[-80,-133,2.25,1.2],[-76,-129,1.6,.72]];
 bootMarks(scene,locations);
 for(let k=0;k<locations.length;k++){
  const [x,z,rx,rz]=locations[k];
  const y=z < -125?-3.992:k<5?roadLevel:.028;
  for(let layer=0;layer<2;layer++){
   const positions=[x,layer===0?y-.003:y,z],indices:number[]=[],normals:number[]=[],colors=[1,1,1,1];
   const count=64,scale=layer===0?1.18:1;
   for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2,r=1+.09*Math.sin(a*3+k)+.055*Math.cos(a*7+k*2)+.025*Math.sin(a*13);
    positions.push(x+Math.cos(a)*rx*r*scale,layer===0?y-.003:y,z+Math.sin(a)*rz*r*scale);
    colors.push(1,1,1,layer===0?0:1);
    indices.push(0,1+(i+1)%count,1+i);
   }
   VertexData.ComputeNormals(positions,indices,normals);
   const v=new VertexData();v.positions=positions;v.indices=indices;v.normals=normals;v.colors=colors;
   const m=new Mesh(layer===0?'damp margin':'rain puddle',scene);v.applyToMesh(m);m.material=layer===0?damp:y<0?seep:water;m.hasVertexAlpha=layer===0;m.isPickable=false;m.checkCollisions=false;m.receiveShadows=true;
  }
 }
}

function bootMarks(scene:Scene,water:number[][]){
 const rubber=new StandardMaterial('wet tread',scene);
 rubber.diffuseColor=new Color3(.074,.083,.086);rubber.alpha=.48;
 const marks=Array.from({length:12},()=>{
  const mesh=MeshBuilder.CreateGround('wet step',{width:.115,height:.27},scene);
  mesh.isPickable=false;mesh.material=rubber;mesh.setEnabled(false);
  return {mesh,life:0};
 });
 const tin=new StandardMaterial('tin',scene);
 tin.diffuseColor=new Color3(.36,.37,.31);tin.specularColor=new Color3(.7,.67,.54);
 const cans=[[-2,-34],[4,24],[-4,10],[3,-43],[1,2],[-2,5]].map(([x,z])=>{
  const mesh=MeshBuilder.CreateCylinder('tin',{diameter:.088,height:.145,tessellation:12},scene);
  mesh.material=tin;mesh.position.set(x,.13,z);mesh.isPickable=false;
  return {mesh,v:Vector3.Zero(),x,z};
 });
 const last=Vector3.Zero();
 let wet=0,i=0;
 let body:Mesh|null=null;
 scene.onBeforeRenderObservable.add(()=>{
  body??=scene.getMeshByName('player-body') as Mesh;
  if(!body||!document.pointerLockElement)return;
  const p=body.position,dt=Math.min(.1,scene.getEngine().getDeltaTime()/1000);
  for(const m of marks)if(m.life>0){
   m.life=Math.max(0,m.life-dt);m.mesh.visibility=Math.min(1,m.life*.6);m.mesh.setEnabled(m.life>0);
  }
  for(const {mesh,v,x,z} of cans){
   const d=p.subtract(mesh.position);d.y=0;
   if(Math.abs(p.y-.91)<.2&&d.lengthSquared()<.23)v.copyFrom(d.normalize().scale(-2.8));
   if(Math.hypot(mesh.position.x-x,mesh.position.z-z)>1.65)v.setAll(0);
   mesh.position.addInPlace(v.scale(dt));mesh.rotation.z+=dt*v.length()*8;v.scaleInPlace(Math.exp(-2.3*dt));
  }
  const dx=p.x-last.x,dz=p.z-last.z,d=Math.hypot(dx,dz);
  if(d<.64)return;
  last.copyFrom(p);
  if(d>2){wet=0;return;}
  if(water.some(([x,z,a,b])=>((x-p.x)/a)**2+((z-p.z)/b)**2<1))wet=6;
  if(!wet)return;
  const floor=scene.pickWithRay(new Ray(p,Vector3.Down(),.94),m=>m.checkCollisions);
  if(!floor?.pickedPoint)return;
  wet--;const m=marks[i++%marks.length],offset=i%2?.1:-.1;
  m.life=6;m.mesh.position.copyFrom(floor.pickedPoint).addInPlaceFromFloats(offset*dz/d,.012,-offset*dx/d);
  m.mesh.rotation.y=Math.atan2(dx,dz);m.mesh.setEnabled(true);
 });
}
