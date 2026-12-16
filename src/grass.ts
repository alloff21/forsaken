import {Scene,SceneLoader,Mesh,Matrix,Quaternion,Vector3,VertexData,StandardMaterial,Color3,Texture,PBRMaterial} from '@babylonjs/core';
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
 // The imported assets are normalized to realistic plant height and instanced in spatial tiles.
 // All plant batches remain enabled; Babylon frustum culling only.
 
 for(const [variant,id] of ['grass_medium_01','weed_plant_02'].entries()){
  void SceneLoader.ImportMeshAsync('',import.meta.env.BASE_URL+'assets/models/'+id+'/','model.gltf',scene).then(result=>{
   const parts=result.meshes.filter((m):m is Mesh=>m instanceof Mesh&&m.getTotalVertices()>0);
   if(!parts.length)throw Error('Empty plant '+id);
   let min=new Vector3(Infinity,Infinity,Infinity),max=new Vector3(-Infinity,-Infinity,-Infinity);
   for(const p of parts){p.computeWorldMatrix(true);const b=p.getBoundingInfo().boundingBox;min=Vector3.Minimize(min,b.minimumWorld);max=Vector3.Maximize(max,b.maximumWorld);}
   const height=max.y-min.y;if(!Number.isFinite(height)||height<.0001)throw Error('Invalid plant bounds');
   const center=new Vector3((min.x+max.x)/2,min.y,(min.z+max.z)/2);
   const normalize=Matrix.Translation(-center.x,-center.y,-center.z).multiply(Matrix.Scaling((variant===0?.26:.35)/height,(variant===0?.26:.35)/height,(variant===0?.26:.35)/height));
   const batches=new Map<string,{center:Vector3,matrices:number[]}>();
   for(let i=variant;i<sites.length;i+=variant===0?2:6){
    const [x,z]=sites[i],s=.65+rnd()*.85,kx=Math.floor(x/88),kz=Math.floor(z/88),key=kx+':'+kz;
    let batch=batches.get(key);if(!batch){batch={center:new Vector3(kx*88+44,0,kz*88+44),matrices:[]};batches.set(key,batch);}
    batch.matrices.push(...Matrix.Compose(new Vector3(s,s,s),Quaternion.RotationYawPitchRoll(rnd()*Math.PI*2,0,0),new Vector3(x,pilotHeight(x,z)+.008,z)).toArray());
   }
   for(const p of parts){
    const world=p.getWorldMatrix().clone();p.parent=null;p.position.setAll(0);p.rotationQuaternion=null;p.rotation.setAll(0);p.scaling.setAll(1);
    p.makeGeometryUnique();p.bakeTransformIntoVertices(world.multiply(normalize));p.computeWorldMatrix(true);
    p.isPickable=false;p.checkCollisions=false;
    if(p.material instanceof PBRMaterial){p.material.backFaceCulling=false;p.material.twoSidedLighting=true;}
    const rendered:{mesh:Mesh,center:Vector3}[]=[];
    for(const batch of batches.values()){
     const m=p.clone('plant tile '+id,null,true);if(!m)continue;
     m.makeGeometryUnique();m.isPickable=false;m.checkCollisions=false;m.thinInstanceSetBuffer('matrix',new Float32Array(batch.matrices),16,true);m.thinInstanceRefreshBoundingInfo(true);
     rendered.push({mesh:m,center:batch.center});
    }
    p.setEnabled(false);
    for(const b of rendered)b.mesh.setEnabled(true);
   }
  }).catch(error=>console.error('Plant asset failed:',id,error));
 }
}
