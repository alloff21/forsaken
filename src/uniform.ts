import {Color3,DynamicTexture,Mesh,StandardMaterial,VertexData,type Scene,TransformNode,type ShadowGenerator} from '@babylonjs/core';
import head from './head.json';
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
   if(k===0||k===3){
    for(let j=0;j<256;j++){
     g.fillStyle='rgba(0,0,0,'+(.085+.08*Math.sin(j*.19+2*Math.cos(j*.065)))+')';g.fillRect(x,j,128,1);
     if(j%5===0)for(const offset of [27,95]){g.fillStyle='#ffedcd72';g.fillRect(x+offset,j,1,3);}
    }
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
 const portrait=new StandardMaterial('portrait',scene);
 portrait.specularColor=new Color3(.07,.06,.055);portrait.backFaceCulling=false;portrait.twoSidedLighting=true;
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
      const fold=color===0&&sides>4?1+.047*Math.sin(5*angle+j*2.7+variant):1;
      positions.push((x+w*fold*Math.sin(angle))/100,y/100,(z+d*fold*Math.cos(angle))/100);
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
   const neck=new TransformNode('neck',scene);
   neck.parent=root;neck.position.y=.56;
   const face=new Mesh('face',scene),data=new VertexData();
   const skin=Color3.FromHexString(['#b27955','#d19a77','#975f40','#734934','#dfb28f'][variant]);
   const hair=Color3.FromHexString(['#352417','#211c19','#63422b','#161419','#463832'][variant]);
   const colors:number[]=[],positions:number[]=[],normals:number[]=[];
   for(let i=0;i<head.pos.length;i+=3){
    const x=head.pos[i]/10000,y=head.pos[i+1]/10000,z=head.pos[i+2]/10000;
    const scalp=y>.19+z*.36-.19*Math.abs(x)+.005*Math.sin(x*79+variant);
    const beard=variant%2&&z>.034?Math.min(.63,Math.max(0,(.107+Math.abs(x)*.39-y)*22)):0;
    const scale=scalp?1+[.035,.13,.06,.02,.08][variant]:1;
    positions.push(x*scale*(.91+.04*variant),y+(scale-1)*.08,z*scale);
    const tone=scalp?hair:Color3.Lerp(skin,hair,beard);
    if(!scalp&&z>.09&&Math.abs(x)<.027&&y>.089&&y<.104)tone.g*=.8;
    const light=.94+.055*Math.sin(i*53)+(y<.08?-.12:0);
    colors.push(tone.r*light,tone.g*light,tone.b*light,1);
   }
   VertexData.ComputeNormals(positions,head.idx,normals);
   Object.assign(data,{positions,indices:head.idx,normals,colors});data.applyToMesh(face);
   face.parent=neck;face.material=portrait;face.metadata={actor:index,zone:'head'};face.isPickable=false;
   face.receiveShadows=true;shadows.addShadowCaster(face);
   section(neck,'head',(s,b)=>{
    for(const side of [-1,1]){
     const x=side*3.55*(.91+.04*variant);
     s(6,[[14.8,0,0,7.3,x],[15.65,1.56,1.34,7.3,x],[16.65,0,0,7.3,x]]);
     b(4,x,15.7,8.63,.69,.76,.25);b(4,x,17.4,8.55,3.8,.5,.5);
    }
    if(variant===1||variant===3)return;
    const cap=variant===2;
    s(cap?3:0,[[19,11,13],[22,11.5,13],[27,10,12],[30,6,8],[31,0,0]]);
    s(2,[[19,11.6,13.4],[20,11.6,13.4]]);
    s(1,[[22,11.6,13.4],[23,11.4,13.2]]);
    if(cap){b(2,0,19,12,17,1,9);return;}
    for(const side of [-1,1])b(2,side*10,15,0,4,10,7);
    if(variant===4){
     b(4,0,16,9,18,5,4);
     for(const side of [-1,1])b(7,side*4.5,16,11,8,4,.9);
    }
   });
   return neck;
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
