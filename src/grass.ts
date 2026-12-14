import {Scene,Mesh,VertexData,StandardMaterial,Color3,Matrix,Quaternion,Vector3} from '@babylonjs/core';
export function addGrass(scene:Scene){
 let seed=81237;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const allowed=(x:number,z:number)=>Math.abs(x)<169&&Math.abs(z)<169&&Math.abs(x)>8&&Math.abs(z)>8&&
 ![[-45,45,30,43],[52,48,24,34],[-48,-48,19,22],[50,-50,22,27],[-90,-132.5,24,11],[90,-49,9,38],[-100,-35,7,40],[-15,125,110,5]].some(([cx,cz,rx,rz])=>Math.abs(x-cx)<rx&&Math.abs(z-cz)<rz);
 const sites:[number,number][]=[];
 // Distribute cover over the yard, and denser along roads and walls.
 for(let i=0;i<14000;i++){
  const x=(rnd()-.5)*336,z=(rnd()-.5)*336;
  const density=.40+.23*Math.sin(x*.09+Math.sin(z*.06)*2)+.20*Math.cos(z*.13+x*.04);
  if(allowed(x,z)&&rnd()<density)sites.push([x,z]);
 }
 for(let i=0;i<2200;i++){
  const x=(i%2===0?-1:1)*(8.3+rnd()*8),z=(rnd()-.5)*330;
  if(allowed(x,z))sites.push([x,z]);
 }
 for(const [cx,cz,rx,rz] of [[-45,45,30,43],[52,48,24,34],[-48,-48,19,22],[50,-50,22,27]]){
  for(let i=0;i<350;i++){
   const side=i%4, x=cx+(side<2?(side===0?-1:1)*(rx+rnd()*3):(rnd()-.5)*rx*2),z=cz+(side>=2?(side===2?-1:1)*(rz+rnd()*3):(rnd()-.5)*rz*2);
   if(allowed(x,z))sites.push([x,z]);
  }
 }
 for(let variant=0;variant<5;variant++){
  const pos:number[]=[],idx:number[]=[],colors:number[]=[],normals:number[]=[];
  const weed=variant>=3;
  for(let b=0;b<(weed?7:13);b++){
   const angle=rnd()*Math.PI*2,x=(rnd()-.5)*.30,z=(rnd()-.5)*.30;
   const h=weed?.22+rnd()*.30:.08+rnd()*.30;
   const w=weed?.025+rnd()*.035:.003+rnd()*.008;
   const lean=weed?.12+rnd()*.15:.04+rnd()*.18;
   const sx=Math.cos(angle)*w,sz=Math.sin(angle)*w,lx=-Math.sin(angle)*lean,lz=Math.cos(angle)*lean;
   const j=pos.length/3;
   // Curved, tapered ribbons with multiple segments and a darker root.
   for(let k=0;k<4;k++){
    const t=k/4,bend=t*t, width=weed?Math.sin((t+.1)*Math.PI)*.9+.15:1-t*.9;
    pos.push(x+lx*bend-sx*width,h*t,z+lz*bend-sz*width,x+lx*bend+sx*width,h*t,z+lz*bend+sz*width);
    const v=.48+t*.47+rnd()*.06;colors.push(v,v,v,1,v,v,v,1);
    if(k>0){const a=j+k*2;idx.push(a-2,a-1,a,a,a-1,a+1);}
   }
   pos.push(x+lx,h,z+lz);colors.push(1,1,1,1);idx.push(j+6,j+7,j+8);
  }
  VertexData.ComputeNormals(pos,idx,normals);
  const vd=new VertexData();vd.positions=pos;vd.indices=idx;vd.normals=normals;vd.colors=colors;
  const mesh=new Mesh('vegetation '+variant,scene);vd.applyToMesh(mesh);
  const mat=new StandardMaterial('vegetation material '+variant,scene);
  mat.diffuseColor=[new Color3(.32,.43,.18),new Color3(.45,.43,.24),new Color3(.25,.36,.15),new Color3(.30,.39,.18),new Color3(.38,.46,.22)][variant];
  mat.specularColor=Color3.Black();mat.backFaceCulling=false;mesh.material=mat;mesh.isPickable=false;mesh.checkCollisions=false;
  const matrices:number[]=[];
  for(let i=variant;i<sites.length;i+=5){
   const [x,z]=sites[i],s=.7+rnd()*.9;
   matrices.push(...Matrix.Compose(new Vector3(s,s,s),Quaternion.RotationYawPitchRoll(rnd()*Math.PI*2,0,0),new Vector3(x,.009,z)).toArray());
  }
  if(matrices.length){mesh.thinInstanceSetBuffer('matrix',new Float32Array(matrices),16,true);mesh.thinInstanceRefreshBoundingInfo(true);}else mesh.setEnabled(false);
 }
}
