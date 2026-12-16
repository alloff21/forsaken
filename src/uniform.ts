import {Color3,DynamicTexture,Mesh,StandardMaterial,VertexData,type Scene,type TransformNode,type ShadowGenerator} from '@babylonjs/core';
import type {Zone} from './session';

// One atlas per squad. Horizontal strips hold ripstop, leather, webbing and trim.
export function uniforms(scene:Scene,shadows:ShadowGenerator){
 function atlas(name:string,base:string,band:string){
  const mat=new StandardMaterial(name,scene);
  const texture=new DynamicTexture(name,{width:1024,height:256},scene,true);
  const g=texture.getContext();
  let seed=127;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  [base,band,'#252b2e','#434943','#15191c','#876950','#b4c0bb','#254252'].forEach((color,k)=>{
   const x=k*128;
   g.fillStyle=color;g.fillRect(x,0,128,256);
   if(k===0||k===3)for(let n=0;n<200;n++){
    g.fillStyle=random()>.45?'#0c101633':'#cccaa61e';
    const a=4*Math.floor(random()*25),b=random()*256;
    g.fillRect(x+a,b,12,8);g.fillRect(x+a+8,b+5,16,6);
   }
   for(let j=0;j<256;j+=2){
    g.fillStyle=j%12?'#ffffff0d':'#00000020';g.fillRect(x,j,128,1);
   }
   for(let j=0;j<128;j+=4){g.fillStyle='#10101617';g.fillRect(x+j,0,1,256);}
  });
  texture.update(false);mat.diffuseTexture=texture;
  mat.specularColor=new Color3(.085,.085,.085);
  mat.backFaceCulling=false;mat.twoSidedLighting=true;
  return mat;
 }
 const blue=atlas('navy ripstop','#344c62','#278dcf');
 const orange=atlas('ochre ripstop','#765238','#df7130');
 const olive=atlas('field ripstop','#565d44','#acb671');
 return function tailor(index:number){
  const variant=index%5,parts:Mesh[]=[];
  // Section profiles in centimetres, with independent forward and lateral offsets.
  type Section=[number,number,number,number?,number?];
  function section(parent:TransformNode,zone:Zone|null,draw:(shape:(color:number,rings:Section[],sides?:number)=>void,patch:(color:number,x:number,y:number,z:number,w:number,h:number,d:number)=>void)=>void){
   const positions:number[]=[],indices:number[]=[],uvs:number[]=[],normals:number[]=[];
   function shape(color:number,rings:Section[],sides=12){
    const first=positions.length/3;
    rings.forEach(([y,w,d,z=0,x=0],j)=>{
     for(let i=0;i<=sides;i++){
      const angle=Math.PI*2*i/sides+(sides===4?Math.PI/4:0);
      positions.push((x+w*Math.sin(angle))/100,y/100,(z+d*Math.cos(angle))/100);
      uvs.push((color+.04+.92*i/sides)/8,.06+.88*j/(rings.length-1));
      if(j&&i){
       const a=first+(j-1)*(sides+1)+i-1,b=a+sides+1;
       indices.push(a,b,a+1,b,b+1,a+1);
      }
     }
    });
   }
   function patch(c:number,x:number,y:number,z:number,w:number,h:number,d:number){
    const a=y-h/2,b=y+h/2;
    shape(c,[[a,0,0,z,x],[a,w*.707,d*.707,z,x],[b,w*.707,d*.707,z,x],[b,0,0,z,x]],4);
   }
   draw(shape,patch);
   const mesh=new Mesh('uniform '+zone,scene);
   const data=new VertexData();
   VertexData.ComputeNormals(positions,indices,normals);
   Object.assign(data,{positions,indices,normals,uvs});data.applyToMesh(mesh);
   mesh.parent=parent;if(zone)mesh.metadata={actor:index,zone};mesh.isPickable=false;
   mesh.receiveShadows=true;shadows.addShadowCaster(mesh);parts.push(mesh);
  }
  function torso(root:TransformNode){
   section(root,'abdomen',(s,b)=>{
    s(0,[[-8,1,1],[-5,17,11],[3,19,14],[12,17,12],[23,18,13]]);
    s(4,[[9,19,14],[14,19,14]]);
    b(3,0,11.5,14,7,5,2);
    for(const side of [-1,1])b(2,side*18,9,1,5,12,10);
   });
   section(root,'chest',(s,b)=>{
    s(0,[[19,17,12],[23,19,14],[39,22,14],[49,23,12],[55,17,10],[58,8,7]]);
    s(variant===3?3:2,[[18,18,13],[22,20,15],[43,22,15],[48,19,14],[51,11,10]]);
    for(const side of [-1,1]){
     b(3,side*12,48,9,5,15,7);b(3,side*12,48,-9,5,15,7);
     b(1,side*12,46,13,5,3,1);
    }
    for(let i=-1;i<=1;i++){
     b(3,i*9,28,15,8.5,14,5);b(2,i*9,32,18,8.5,4,1);
     b(4,i*9,30,18.6,2,2,.4);
    }
    b(1,0,42,15,16,5,1.3);
    b(variant%2?3:2,0,34,-15,29,30,8);
    for(let j=0;j<4;j++)b(4,0,24+j*4,-19,25,2,1);
    b(1,0,43,-19,20,5,1);
    if(variant%2)b(4,15,49,-13,2,22,2);
    s(3,[[51,11,10],[56,12,11],[61,9,8]]);
   });
   section(root,'head',(s,b)=>{
    s(4,[[55,6,6],[61,8,9],[64,9,12,1],[72,10,12,1],[81,10,11],[85,1,1]]);
    s(variant===1?2:0,[[74,12,14],[79,13,15],[85,11,13],[89,7,9],[90,0,0]]);
    s(2,[[74,12.5,14.4],[76,12.5,14.4]]);
    s(1,[[78,13.2,15.2],[80,13.1,15.1]]);
    b(4,0,72,11,20,6.8,5);
    for(const side of [-1,1]){
     b(variant===2?5:7,side*5,72,13.8,8.7,5,.9);
     b(6,side*5,73.6,14.3,7,.35,.2);
     b(2,side*11,71,0,4,10,7);
    }
    if(variant===0||variant===4)b(2,0,80,14,7,6,3);
    for(let j=-1;j<2;j++)b(3,0,65+j*1.6,13,8,1,1);
   });
  }
  function limb(side:number,hip:TransformNode,knee:TransformNode,shoulder:TransformNode,elbow:TransformNode){
   section(hip,'leg',(s,b)=>{
    s(0,[[-44,7,7],[-40,8,9],[-36,8,8],[-34,9,10],[-31,8,9],[-13,10,12],[-4,10,11],[4,9,10],[6,0,0]]);
    b(variant===2?2:3,side*9,-20,0,4,16,13);b(2,side*11,-15,0,1,4,13);
    s(2,[[-32,9,10],[-29,9,10]]);
   });
   section(knee,'leg',(s,b)=>{
    s(0,[[-34,6,7],[-28,8,8],[-25,7,7],[-23,8,8],[-17,8,9,-1],[-9,7,8],[-3,7,8],[4,7,7]]);
    s(2,[[-9,5,4,6],[-4,7,5,6],[4,7,5,6],[7,4,3,6]]);
    b(3,0,-1,11,9,5,1);
    s(4,[[-49,7,14,6],[-46,7,15,6],[-42,7,14,6],[-39,6,10,3],[-36,6,7],[-27,7,8]]);
    s(2,[[-49,0,0,6],[-49,7.2,15,6],[-46,7.2,15,6]]);
    for(let i=0;i<4;i++)b(3,0,-31-i*2,8,8,1,1);
   });
   section(shoulder,'arm',(s,b)=>{
    s(0,[[-33,6,6],[-26,6,7],[-22,7,7],[-19,7,6],[-10,8,8],[-3,9,10],[3,8,8],[6,4,5],[7,0,0]]);
    s(1,[[-15,8.5,8.4],[-8,8.7,8.5]]);
    b(2,side*8,-5,0,2,8,10);b(1,side*9,-5,0,1,3,7);
   });
   if(side===1)section(elbow,null,(s,b)=>{
    const l=variant%3*3;
    b(4,0,-36,8,7,30,8);
    b(3,0,-42,10,8,21,6);
    b(2,0,-54-l/2,8,6,17+l,6);
    for(let i=0;i<4;i++)b(4,0,-51-i*2.7-l,8,7,1.4,7);
    b(1,0,-39,12,8.5,12,1);
    b(1,0,-61-l,8,7,1.5,7);
    b(2,0,-34,15,4,9,4);
   });
   section(elbow,'arm',(s,b)=>{
    s(0,[[-25,5,5],[-19,6,6],[-10,7,7],[-5,6,6],[0,7,7],[3,5,5]]);
    s(2,[[-29,5,5],[-22,5.6,6]]);
    s(4,[[-37,0,0],[-36,4,4],[-32,5,6],[-27,4,5]]);
    b(2,-side*4,-31,3,4,6,5);
   });
  }
  return {torso,limb,dress(team:string){
   for(const mesh of parts)mesh.material=team==='ct'?blue:team==='t'?orange:olive;
  }};
 };
}
