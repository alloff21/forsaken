import {Color3,DynamicTexture,Mesh,MeshBuilder,ShaderMaterial,StandardMaterial,VertexData,type Scene} from '@babylonjs/core';

export function verges(scene:Scene,rand:()=>number){
 const data=new VertexData();
 const positions:number[]=[],indices:number[]=[],colors:number[]=[],normals:number[]=[];
 // Bent blades grow in clumps along the edges of the loading bays.
 for(const [cx,cz,w,d] of [[-4,-1.72,3,.74],[4.85,-4.16,3.7,.74],[3.9,-2.8,1.5,.82],[-2.8,-.59,1.2,.47],[-5,-9.9,4,.59],[6,-9.6,4,.61],[1.7,6,4,.54]]){
  for(let i=0;i<325;i++){
   const a=rand()*Math.PI*2,r=Math.sqrt(rand());
   const x=cx+Math.cos(a)*w*r,z=cz+Math.sin(a)*d*r;
   const size=.06+(.33-.17*r)*rand(),dry=rand();
   for(let j=0;j<16;j++){
    const t=rand()*6.28,dx=Math.cos(t),dz=Math.sin(t),width=.003+rand()*.006;
    const height=size*(.55+.65*rand()),bend=height*(.12+rand()*.8);
    const bx=x+.12*dx,bz=z+.12*dz,k=positions.length/3;
    for(const y of [0,.58,1]){
     const x1=bx+bend*dx*y*y,z1=bz+bend*dz*y*y;
     for(const side of [-1,1]){
      const offset=width*side*(1-y*.97);
      positions.push(x1+dz*offset,height*y-.008,z1-dx*offset);
      const light=(.18+y*.67)*(.7+rand()*.32);
      colors.push(light*(.19+dry*.42),light*(.22+dry*.24),light*(.06+dry*.1),1);
      normals.push(dx*.43,.85,dz*.43);
     }
    }
    indices.push(k,k+1,k+2,k+1,k+3,k+2,k+2,k+3,k+4,k+3,k+5,k+4);
   }
  }
 }
 Object.assign(data,{positions,indices,colors,normals});
 const lawn=new Mesh('Bent grass',scene);data.applyToMesh(lawn);
 const mat=new ShaderMaterial('Straw',scene,{
  vertexSource:`precision highp float;
   attribute vec3 position;
   attribute vec4 color;
   uniform mat4 worldViewProjection;
   varying vec3 tone;
   void main(){
    float patchLight=.88+.1*sin(position.x*4.1+position.z*1.8);
    tone=sqrt(color.rgb)*patchLight;
    gl_Position=worldViewProjection*vec4(position,1.);
   }`,
  fragmentSource:`precision highp float;
   varying vec3 tone;
   void main(){gl_FragColor=vec4(tone,1.);}`
 },{attributes:['position','color'],uniforms:['worldViewProjection']});
 mat.backFaceCulling=false;
 lawn.material=mat;lawn.receiveShadows=true;lawn.isPickable=false;
 const tex=new DynamicTexture('Weathered stripe',{width:128,height:1024},scene,true);
 const ctx=tex.getContext();
 for(let j=0;j<1024;j+=2)for(let i=0;i<128;i+=3){
  const grain=rand();
  if(grain<.28||i<rand()*14||i>127-rand()*14)continue;
  ctx.fillStyle='rgba(240,191,95,'+grain*.72+')';ctx.fillRect(i,j,3,2);
 }
 tex.update();tex.hasAlpha=true;
 const stripe=new StandardMaterial('Bay paint',scene);
 stripe.diffuseTexture=tex;stripe.useAlphaFromDiffuseTexture=true;stripe.specularColor=Color3.Black();
 for(const x of [-1.73,1.73])for(const z of [-8,-4,2.7,6.7]){
  const mark=MeshBuilder.CreateGround('Bay marking',{width:.12,height:3.88},scene);
  mark.material=stripe;mark.receiveShadows=true;mark.position.set(x,.003,z);
 }
}
