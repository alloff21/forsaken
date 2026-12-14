import {Scene,Mesh,VertexData,Vector3,StandardMaterial,Color3} from '@babylonjs/core';
import {coverage,noise} from './terrainField';
import {pilotHeight} from './artPilot';
export function addTurf(scene:Scene){
 const material=new StandardMaterial('turf blades',scene);material.diffuseColor=Color3.White();material.specularColor=Color3.Black();material.backFaceCulling=false;material.ambientColor=new Color3(.38,.40,.30);
 const camera=scene.activeCamera;
 const tiles=new Map<string,Mesh>();let frame=0;
 const allowed=(x:number,z:number)=>Math.abs(x)<169&&Math.abs(z)<169&&Math.min(Math.abs(x),Math.abs(z))>6.9&&
 ![[-45,45,28,40.5],[52,48,21.5,31.5],[-48,-48,16.5,19.5],[50,-50,19.5,24.5],[-90,-132.5,24,11],[90,-49,9,38],[-100,-35,7,40],[-15,125,110,5]].some(([cx,cz,rx,rz])=>Math.abs(x-cx)<rx&&Math.abs(z-cz)<rz);
 function tile(tx:number,tz:number){
  const pos:number[]=[],idx:number[]=[],colors:number[]=[],normals:number[]=[];
  let seed=(Math.imul(tx,73856093)^Math.imul(tz,19349663)^87531)>>>0;
  const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<1000;i++){
   const x=(tx+r())*8,z=(tz+r())*8;if(!allowed(x,z)||r()>coverage(x,z)*.92)continue;
   const lush=noise(x*.16+7,z*.16),y=pilotHeight(x,z)+.008;
   for(let b=0;b<5;b++){
    const a=r()*6.283,dx=Math.cos(a),dz=Math.sin(a),w=.009+r()*.012,h=.055+r()*.15,lean=h*(.16+r()*.48);
    const ox=x+(r()-.5)*.11,oz=z+(r()-.5)*.11,j=pos.length/3;
    pos.push(ox-dz*w,y,oz+dx*w,ox+dz*w,y,oz-dx*w,ox+dx*lean*.38-dz*w*.63,y+h*.58,oz+dz*lean*.38+dx*w*.63,ox+dx*lean*.38+dz*w*.63,y+h*.58,oz+dz*lean*.38-dx*w*.63,ox+dx*lean,y+h,oz+dz*lean);
    idx.push(j,j+2,j+1,j+1,j+2,j+3,j+2,j+4,j+3);
    const v=.75+r()*.35,rr=(.25-.10*lush)*v,gg=(.33+.10*lush)*v,bb=(.10+.035*lush)*v;
    for(const light of [.58,.58,.91,.91,1.14])colors.push(rr*light,gg*light,bb*light,1);
   }
  }
  VertexData.ComputeNormals(pos,idx,normals);
  const m=new Mesh('turf '+tx+':'+tz,scene);if(pos.length){const v=new VertexData();v.positions=pos;v.indices=idx;v.normals=normals;v.colors=colors;v.applyToMesh(m);m.material=material;}else m.setEnabled(false);
  m.isPickable=false;m.checkCollisions=false;return m;
 }
 function update(){
  if(!camera)return;
  const tx=Math.floor(camera.position.x/8),tz=Math.floor(camera.position.z/8);
  const wanted=new Set<string>();
  for(let z=tz-2;z<=tz+2;z++)for(let x=tx-2;x<=tx+2;x++){
   if(Math.hypot((x+.5)*8-camera.position.x,(z+.5)*8-camera.position.z)>21)continue;
   const k=x+':'+z;wanted.add(k);if(!tiles.has(k))tiles.set(k,tile(x,z));
  }
  for(const [k,m] of tiles)if(!wanted.has(k)){m.dispose();tiles.delete(k);}
 }
 scene.onBeforeRenderObservable.add(()=>{if(++frame%18===1)update();});
}
