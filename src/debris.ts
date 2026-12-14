import {Scene,Mesh,MeshBuilder,VertexBuffer,VertexData,Vector3,Color3,StandardMaterial,DynamicTexture,Texture,Matrix,Quaternion,ShadowGenerator,Material} from '@babylonjs/core';
export function clayMaterial(scene:Scene){
 const mat=new StandardMaterial('individual fired clay',scene);
 const tex=new DynamicTexture('clay pores',{width:256,height:256},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
 const ctx=tex.getContext(),im=ctx.getImageData(0,0,256,256);
 let seed=12781;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const i=(y*256+x)*4,v=.82+rnd()*.27+.08*Math.sin(x*.071+Math.cos(y*.11)*2),pit=rnd()<.055?.55:1;
  im.data[i]=Math.round(148*v*pit);im.data[i+1]=Math.round(78*v*pit);im.data[i+2]=Math.round(48*v*pit);im.data[i+3]=255;
 }
 ctx.putImageData(im,0,0);tex.update(false);mat.diffuseTexture=tex;mat.diffuseColor=Color3.White();mat.specularColor=new Color3(.025,.025,.025);return mat;
}
// Eight-sided beveled brick prism, with independently chipped corners and flat triangulated faces.
function fragment(scene:Scene,name:string,variant:number){
 const w=.12,d=.057,h=.032,c=.006+variant*.002;
 const outline=[[-w+c,-d], [w-c*(1+variant*.25),-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]];
 const pos:number[]=[],uv:number[]=[],idx:number[]=[];
 const rings=outline.map(([x,z],i)=>[new Vector3(x*.92,-h,z*.93),new Vector3(x,-h*.65,z),new Vector3(x,h*.64,z),new Vector3(x*.92,h*(.88+.12*Math.sin(i*3+variant)),z*.92)]);
 const face=(a:Vector3,b:Vector3,c:Vector3,d?:Vector3)=>{
  const j=pos.length/3;for(const p of d?[a,b,c,d]:[a,b,c]){pos.push(p.x,p.y,p.z);uv.push(p.x*8+p.z*3+.5,p.y*12+p.z*5+.5);}
  idx.push(j,j+1,j+2);if(d)idx.push(j,j+2,j+3);
 };
 for(let i=0;i<8;i++){const j=(i+1)%8;for(let k=0;k<3;k++)face(rings[i][k],rings[i][k+1],rings[j][k+1],rings[j][k]);}
 for(let i=1;i<7;i++){face(rings[0][3],rings[i+1][3],rings[i][3]);face(rings[0][0],rings[i][0],rings[i+1][0]);}
 const normals:number[]=[];VertexData.ComputeNormals(pos,idx,normals);
 const v=new VertexData();v.positions=pos;v.indices=idx;v.normals=normals;v.uvs=uv;
 const m=new Mesh(name,scene);v.applyToMesh(m);return m;
}
export function addBrickDebris(scene:Scene,shadows:ShadowGenerator,clay:Material,piles:number[][],height:(x:number,z:number)=>number){
 let seed=6917;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let k=0;k<5;k++){
  const m=fragment(scene,'chipped brick '+k,k);m.material=clay;m.isPickable=false;m.checkCollisions=false;m.receiveShadows=true;
  const matrices:number[]=[];
  for(const [cx,cz,radius,peak,count] of piles)for(let i=0;i<Math.max(1,Math.round(count*.28));i++){
   const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*radius,x=cx+Math.cos(a)*r*(.8+rnd()*.4),z=cz+Math.sin(a)*r*.72;
   if(x<-30.7||x>-9.3||z<.2||z>29.8||(z>4.8&&x<-17))continue;
   const s=k===4?.15+rnd()*.35:.65+rnd()*.30;
   const scale=new Vector3(s*(k===1?.5:k===2?.72:1),s,s);
   matrices.push(...Matrix.Compose(scale,Quaternion.RotationYawPitchRoll(rnd()*6.28,(rnd()-.5)*.8,(rnd()-.5)*.8),new Vector3(x,height(x,z)+.035*s+peak*Math.pow(Math.max(0,1-r/radius),1.6)*rnd(),z)).toArray());
  }
  if(matrices.length){m.thinInstanceSetBuffer('matrix',new Float32Array(matrices),16,true);m.thinInstanceRefreshBoundingInfo(true);if(k<3)shadows.addShadowCaster(m);}else m.setEnabled(false);
 }
}
