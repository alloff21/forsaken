import {Scene,SceneLoader,Mesh,Matrix,Quaternion,Vector3,PBRMaterial} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
import {coverage,plantable as allowed} from './terrainField';
import {pilotHeight} from './artPilot';
export function addGrass(scene:Scene){
 let seed=81237;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const sites:[number,number][]=[];
 for(let i=0;i<550;i++){
  const x=(rnd()-.5)*336,z=(rnd()-.5)*336;
  const density=.35*coverage(x,z);
  if(allowed(x,z)&&rnd()<density)sites.push([x,z]);
 }
 for(let i=0;i<65;i++){
  const x=(i%2===0?-1:1)*(7.2+rnd()*5),z=(rnd()-.5)*330;
  if(allowed(x,z))sites.push([x,z]);
 }
 for(const [cx,cz,rx,rz] of [[-45,45,29,42],[52,48,23,33],[-48,-48,18,21],[50,-50,21,26]]){
  for(let i=0;i<16;i++){
   const side=i%4,x=cx+(side<2?(side===0?-1:1)*(rx+rnd()*2):(rnd()-.5)*rx*2),z=cz+(side>=2?(side===2?-1:1)*(rz+rnd()*2):(rnd()-.5)*rz*2);
   if(allowed(x,z))sites.push([x,z]);
  }
 }
 // Dense clusters in the 30m pilot only, with realistic plant sizes.
 for(let i=0;i<42;i++){
  const x=-17.0+rnd()*7.8,z=.5+rnd()*29;
  const density=.8*coverage(x,z);
  if(allowed(x,z)&&rnd()<density)sites.push([x,z]);
 }
 // Sparse pairs with clearance around doors, roads and the excavation.
 const shrubs:number[][]=[[-14,18,1.44],[-12.6,17.4,1.5],[-15,26,1.38],[99,64,1.26],[98,65,1.42]];
 for(let i=0;i<190;i++){
  const x=rnd()*336-168,z=rnd()*336-168;
  for(let j=0;j<2;j++){
   const X=x+j*1.55,Z=z+j*(rnd()*2-1);
   if(coverage(X,Z)<.58||![-2,0,2].every(dx=>[-2,0,2].every(dz=>allowed(X+dx,Z+dz))))continue;
   if([[-45,45],[52,48],[-48,-48],[50,-50]].some(([cx,cz])=>Math.min(Math.abs(X-cx),Math.abs(Z-cz))<4))continue;
   shrubs.push([X,Z,.62+rnd()*.94]);
  }
 }
 // The imported assets are normalized to realistic plant height and instanced in spatial tiles.
 // All plant batches remain enabled; Babylon frustum culling only.
 
 for(const [variant,id] of ['grass_medium_01','weed_plant_02','wild_rooibos_bush','shrub_02','shrub_03'].entries()){
  void SceneLoader.ImportMeshAsync('',import.meta.env.BASE_URL+'assets/models/'+id+'/','model.gltf',scene).then(result=>{
   const parts=result.meshes.filter((m):m is Mesh=>m instanceof Mesh&&m.getTotalVertices()>0);
   if(!parts.length)throw Error('Empty plant '+id);
   const shrub=variant>=2;
   const locations=shrub?shrubs:sites;
   // Each shrub node is a separate specimen. Keep the composite grass models intact.
   for(const p of parts)p.computeWorldMatrix(true);
   const bounds=parts.map(m=>({minimumWorld:m.getBoundingInfo().boundingBox.minimumWorld.clone(),maximumWorld:m.getBoundingInfo().boundingBox.maximumWorld.clone()}));
   for(const [part,p] of parts.entries()){
    let min=new Vector3(Infinity,Infinity,Infinity),max=new Vector3(-Infinity,-Infinity,-Infinity);
    for(const b of shrub?[bounds[part]]:bounds){
     min=Vector3.Minimize(min,b.minimumWorld);max=Vector3.Maximize(max,b.maximumWorld);
    }
    const height=max.y-min.y;
    if(!Number.isFinite(height)||height<.0001)throw Error('Invalid plant bounds');
    const center=new Vector3((min.x+max.x)/2,min.y,(min.z+max.z)/2);
    const unit=[.26,.35,1,1,1][variant]/height;
    const normalize=Matrix.Translation(-center.x,-center.y,-center.z).multiply(Matrix.Scaling(unit,unit,unit));
    const batches=new Map<string,number[]>();
    const step=shrub?3*parts.length:variant===1?6:2;
    for(let i=(shrub?variant-2+part*3:variant);i<locations.length;i+=step){
     const [x,z]=locations[i],s=shrub?shrubs[i][2]:.65+((i*71)%103)/122;
     const key=Math.floor(x/88)+':'+Math.floor(z/88);
     const batch=batches.get(key)??[];
     const scale=new Vector3(shrub?s*1.12:s,s,shrub?s*1.12:s),rotation=Quaternion.RotationYawPitchRoll(i*2.39996,0,0);
     const root=new Vector3(x,pilotHeight(x,z)-(shrub?.05:0),z);
     batch.push(...Matrix.Compose(scale,rotation,root).toArray());
     batches.set(key,batch);
    }
    const world=p.getWorldMatrix().clone();
    p.parent=null;p.position.setAll(0);p.rotationQuaternion=null;p.rotation.setAll(0);p.scaling.setAll(1);
    p.makeGeometryUnique();p.bakeTransformIntoVertices(world.multiply(normalize));p.computeWorldMatrix(true);
    p.isPickable=false;p.checkCollisions=false;
    if(p.material instanceof PBRMaterial){
     p.material.backFaceCulling=false;p.material.twoSidedLighting=true;
     if(shrub)p.material.alphaCutOff=.32;
    }
    for(const matrices of batches.values()){
     const m=p.clone('plant tile '+id,null,true);
     m.makeGeometryUnique();m.receiveShadows=true;m.isPickable=false;m.checkCollisions=false;
     m.thinInstanceSetBuffer('matrix',new Float32Array(matrices),16,true);
     m.setEnabled(true);
    }
    p.setEnabled(false);
   }
  }).catch(error=>console.error('Plant asset failed:',id,error));
 }
 return shrubs;
}
