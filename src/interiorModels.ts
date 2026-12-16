import {Scene,SceneLoader,TransformNode,MeshBuilder,Vector3,ShadowGenerator,Mesh,PointLight,Color3} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
type Place=[number,number,number,number,number];
export async function addInteriorModels(scene:Scene,shadows:ShadowGenerator){
 // Each imported asset is normalized from its authored bounding box, cloned as a hierarchy, and given a separate simple collision hull where needed.
 const groups:{id:string,places:Place[],solid:boolean}[]=[
 {id:'metal_tool_chest',places:[[34,.99,-68,.65,0],[34,.99,-52,.65,0],[-52,1.02,26,.65,Math.PI]],solid:false},
 {id:'hand_truck',places:[[34,0,26,1.20,0],[68,0,64,1.20,Math.PI],[-56,0,17,1.20,.7]],solid:true},
 {id:'industrial_caged_sconce',places:[[-71,3.8,18,.48,Math.PI/2],[-71,3.8,68,.48,Math.PI/2],[31.6,3.5,28,.48,Math.PI/2],[31.6,3.5,-65,.48,Math.PI/2]],solid:false},
 {id:'industrial_pipe_lamp',places:[[34,1.03,-60,.65,0],[-52,1.03,37,.65,0]],solid:false}
 ];
 for(const {id,places,solid} of groups){
  try{
   const result=await SceneLoader.ImportMeshAsync('',import.meta.env.BASE_URL+'assets/models/'+id+'/','model.gltf',scene);
   for(const g of result.animationGroups)g.stop();
   const roots=result.meshes.filter(m=>!m.parent);
   const root=new TransformNode('asset '+id,scene);for(const r of roots)r.parent=root;
   let min=new Vector3(Infinity,Infinity,Infinity),max=new Vector3(-Infinity,-Infinity,-Infinity);
   for(const m of result.meshes){if(!m.getTotalVertices())continue;m.computeWorldMatrix(true);const b=m.getBoundingInfo().boundingBox;min=Vector3.Minimize(min,b.minimumWorld);max=Vector3.Maximize(max,b.maximumWorld);m.isPickable=false;m.checkCollisions=false;m.receiveShadows=true;}
   const height=max.y-min.y;if(!Number.isFinite(height)||height<.0001||height>100){root.dispose();continue;}
   const size=max.subtract(min),center=new Vector3((min.x+max.x)/2,min.y,(min.z+max.z)/2);
   for(let i=0;i<places.length;i++){
    const [x,y,z,h,yaw]=places[i],anchor=new TransformNode(id+' placement '+i,scene);
    anchor.position.set(x,y,z);anchor.rotation.y=yaw;anchor.scaling.setAll(h/height);
    const copy=i===0?root:root.clone(id+' clone '+i,null,false);if(!copy){anchor.dispose();continue;}
    copy.parent=anchor;copy.position.copyFrom(center.scale(-1));
    if(solid){const o=MeshBuilder.CreateBox('prop collision',{width:Math.max(.15,size.x*h/height),height:h,depth:Math.max(.15,size.z*h/height)},scene);o.position.set(x,y+h/2,z);o.rotation.y=yaw;o.isVisible=false;o.checkCollisions=true;}
   }
  }catch(e){console.warn('Interior asset unavailable',id,e);}
 }
 // Local practical lighting: limit affected meshes to nearby interior geometry.
 for(const [x,y,z] of [[-35,5.7,22],[-35,5.7,62],[42,5.5,30],[62,5.5,54],[38,4.7,-62],[-55,3.2,-59]]){
  const light=new PointLight('warm interior practical',new Vector3(x,y,z),scene);light.diffuse=new Color3(1,.79,.53);light.intensity=.8;light.range=13;
  light.includedOnlyMeshes=scene.meshes.filter(m=>m.getTotalVertices()>0&&Vector3.DistanceSquared(m.getBoundingInfo().boundingBox.centerWorld,light.position)<17*17&&!/turf|plant|sky|ground|road/i.test(m.name));
 }
}
