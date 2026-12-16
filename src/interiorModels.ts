import {Scene,SceneLoader,TransformNode,MeshBuilder,Vector3,ShadowGenerator,Mesh,PointLight,Color3} from '@babylonjs/core';
import '@babylonjs/loaders/glTF';
type Place=[number,number,number,number,number];
export async function addInteriorModels(scene:Scene,shadows:ShadowGenerator){
 // Each imported asset is normalized from its authored bounding box, cloned as a hierarchy, and given a separate simple collision hull where needed.
 const groups:{id:string,places:Place[],solid:boolean}[]=[
 {id:'metal_office_desk',places:[[-58,.02,-50,.79,0],[-38,.02,-50,.79,0],[-50,.02,-60,.79,0]],solid:true},
 {id:'painted_wooden_chair_01',places:[[-58,.02,-48.9,.94,3.35],[-38,.02,-49,.94,2.9],[-50,.02,-59,.94,3]],solid:true},
 {id:'desk_lamp_arm_01',places:[[-58.51,.81,-50,.58,.6],[-38.51,.81,-50,.58,.6]],solid:false},
 {id:'office_notepads',places:[[-57.8,.81,-50,.055,.2],[-38,.81,-50,.055,.25],[-50,.81,-60,.055,.6]],solid:false},
 {id:'drawer_cabinet',places:[[-58,.02,-57,1.24,0],[-38,.02,-57,1.24,0],[-44,.02,-64,1.24,0]],solid:true},
 {id:'wooden_bookshelf_worn',places:[[-58,.02,-63,2.15,0],[-55,.02,-63,2.15,0],[-38,.02,-63,2.15,0]],solid:true},
 {id:'wooden_crate_01',places:[[-26,.02,16,1.25,0],[-26,.02,18,1.25,.1],[-28,.02,16,1.25,0],[34,.02,35,1.12,0],[34,.02,37,1.12,.1],[-73,-4,-137,.84,.3]],solid:true},
 {id:'industrial_storage_cart',places:[[56,.02,33,1.34,.4],[66,.02,57,1.34,.1]],solid:true},
 {id:'portable_welding_cart',places:[[39,.02,-56,1.39,.6],[63,.02,-39,1.39,2]],solid:true},
 {id:'rusted_wheel_rim_01',places:[[41,.02,-56,.42,0],[42,.02,-56,.42,.3]],solid:true},
 {id:'portable_generator',places:[[-78,-4,-128,.9,.4],[60,.02,-56,.9,0]],solid:true},
 {id:'tool_cart',places:[[-37,.02,19,1.11,.45],[42,.02,-39,1.11,.5]],solid:true},
 {id:'metal_stool_01',places:[[36,.02,-58.9,.68,0],[-52,.02,16.2,.68,0]],solid:true},
 {id:'metal_toolbox',places:[[36.66,.99,-60,.28,0],[-52,.99,48,.28,.1],[-76,-4,-128,.31,.3]],solid:false},
 {id:'industrial_microscope',places:[[-52,.99,15,.53,0],[-52,.99,59,.53,0]],solid:false},
 {id:'plastic_crate_01',places:[[46,.02,33,.45,.2],[-80,-4,-128,.45,0]],solid:true},
 {id:'metal_tool_chest',places:[[36,.99,-68,.65,0],[36,.99,-52,.65,0],[-52,.99,26,.65,Math.PI]],solid:false},
 {id:'hand_truck',places:[[34,0,26,1.20,0],[68,0,64,1.20,Math.PI],[-56,0,17,1.20,.7]],solid:true},
 {id:'industrial_caged_sconce',places:[[-71,3.8,18,.48,Math.PI/2],[-71,3.8,68,.48,Math.PI/2],[31.6,3.5,28,.48,Math.PI/2],[31.6,3.5,-65,.48,Math.PI/2]],solid:false},
 {id:'industrial_pipe_lamp',places:[[36,.99,-60,.65,0],[-52,.99,37,.65,0]],solid:false}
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
    anchor.position.set(x,y,z);anchor.rotation.y=yaw;const scale=id==='office_notepads'?.72/Math.max(size.x,size.z):h/height;anchor.scaling.setAll(scale);
    const copy=i===0?root:root.clone(id+' clone '+i,null,false);if(!copy){anchor.dispose();continue;}
    copy.parent=anchor;copy.position.copyFrom(center.scale(-1));
    if(solid){const o=MeshBuilder.CreateBox('prop collision',{width:Math.max(.15,size.x*h/height),height:h,depth:Math.max(.15,size.z*h/height)},scene);o.position.set(x,y+h/2,z);o.rotation.y=yaw;o.isVisible=false;o.checkCollisions=true;}
   }
  }catch(e){console.warn('Interior asset unavailable',id,e);}
 }
 // Local practical lighting: limit affected meshes to nearby interior geometry.
 for(const [x,y,z] of [[-35,5.7,22],[-35,5.7,62],[42,5.5,30],[62,5.5,54],[38,4.7,-62],[-55,3.2,-59],[-78,-1.2,-135]]){
  const light=new PointLight('warm interior practical',new Vector3(x,y,z),scene);light.diffuse=new Color3(1,.79,.53);light.intensity=.8;light.range=13;
  light.includedOnlyMeshes=scene.meshes.filter(m=>m.getTotalVertices()>0&&Vector3.DistanceSquared(m.getBoundingInfo().boundingBox.centerWorld,light.position)<17*17&&!/turf|plant|sky|ground|road/i.test(m.name));
 }
}
