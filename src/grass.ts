import {Scene,Mesh,VertexData,StandardMaterial,Color3,Matrix,Quaternion,Vector3} from '@babylonjs/core';
// Deterministic clustered vegetation, three crossed-dimensional blade templates, no collision.
export function addGrass(scene:Scene){
 let seed=81237;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const groundAllowed=(x:number,z:number)=>Math.abs(x)<169&&Math.abs(z)<169&&Math.abs(x)>8&&Math.abs(z)>8&&
 ![[-45,45,30,43],[52,48,24,34],[-48,-48,19,22],[50,-50,22,27],[-90,-132.5,24,11],[90,-49,9,38],[-100,-35,7,40],[-15,125,110,5]].some(([cx,cz,rx,rz])=>Math.abs(x-cx)<rx&&Math.abs(z-cz)<rz);
 const patches:[number,number][]=[];
 for(let i=0;i<230;i++){
  const x=i<100?(i%2===0?-1:1)*(9+rnd()*6):(rnd()-.5)*325;
  const z=(rnd()-.5)*320;
  if(groundAllowed(x,z))patches.push([x,z]);
 }
 for(let variant=0;variant<3;variant++){
  const pos:number[]=[],idx:number[]=[],colors:number[]=[],normals:number[]=[];
  for(let b=0;b<16;b++){
   const angle=rnd()*Math.PI*2, x=(rnd()-.5)*.24,z=(rnd()-.5)*.24,h=.12+rnd()*.32,w=.008+rnd()*.014;
   const sx=Math.cos(angle)*w,sz=Math.sin(angle)*w,lean=.045+rnd()*.16,lx=-Math.sin(angle)*lean,lz=Math.cos(angle)*lean;
   const j=pos.length/3;
   pos.push(x-sx,0,z-sz,x+sx,0,z+sz,x+lx*.4+sx*.65,h*.57,z+lz*.4+sz*.65,x+lx*.4-sx*.65,h*.57,z+lz*.4-sz*.65,x+lx,h,z+lz);
   idx.push(j,j+1,j+2,j,j+2,j+3,j+3,j+2,j+4);
   const tint=.65+rnd()*.35;
   for(let k=0;k<5;k++){const light=(k<2?.54:k===4?1:.8)*tint;colors.push(light,light,light,1);}
  }
  VertexData.ComputeNormals(pos,idx,normals);
  const vd=new VertexData();vd.positions=pos;vd.indices=idx;vd.normals=normals;vd.colors=colors;
  const mesh=new Mesh('grass cluster '+variant,scene);vd.applyToMesh(mesh);
  const mat=new StandardMaterial('grass shade '+variant,scene);
  mat.diffuseColor=[new Color3(.30,.37,.17),new Color3(.43,.39,.23),new Color3(.22,.31,.14)][variant];
  mat.specularColor=Color3.Black();mat.backFaceCulling=false;mesh.material=mat;mesh.isPickable=false;mesh.checkCollisions=false;
  const matrices:number[]=[];
  for(const [cx,cz] of patches)for(let k=0;k<18;k++){
   const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*(.9+1.9*Math.abs(Math.sin(cx*.23+cz*.17))),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
   if(!groundAllowed(x,z))continue;
   const s=.55+rnd()*.85;
   matrices.push(...Matrix.Compose(new Vector3(s,s,s),Quaternion.RotationYawPitchRoll(rnd()*Math.PI*2,0,0),new Vector3(x,.015,z)).toArray());
  }
  if(matrices.length){mesh.thinInstanceSetBuffer('matrix',new Float32Array(matrices),16,true);mesh.thinInstanceRefreshBoundingInfo(true);}else mesh.setEnabled(false);
 }
}
