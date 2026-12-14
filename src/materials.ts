import {Scene, StandardMaterial, DynamicTexture, Color3, Texture} from '@babylonjs/core';
type Surface='concrete'|'brick'|'steel'|'rust'|'earth'|'asphalt'|'paint';
export function surface(scene:Scene,name:Surface,base:Color3){
 const n=512, tex=new DynamicTexture(name+' diffuse',{width:n,height:n},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
 const ctx=tex.getContext(), image=ctx.getImageData(0,0,n,n);
 let seed=1234567;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const clamp=(v:number)=>Math.max(0,Math.min(255,v));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4;
  const coarse=Math.sin(x*.043+Math.cos(y*.038)*2)*Math.cos(y*.027)*.07;
  let tone=1+coarse+(rand()-.5)*.24;
  let r=base.r,g=base.g,b=base.b;
  if(name==='brick'){
   const row=Math.floor(y/64), bx=(x+(row%2)*64)%128;
   if(y%64<4||bx<4){r=.46;g=.43;b=.38;tone=.9+(rand()-.5)*.15;}
   else tone+=Math.sin(Math.floor((x+(row%2)*64)/128)*13+row*7)*.12;
  }
  if(name==='rust'||name==='paint'||name==='steel'){
   const corrosion=Math.sin(x*.07+Math.sin(y*.025)*3)+Math.cos(y*.061+x*.014);
   if(corrosion>1.15){r=.39;g=.20;b=.10;tone*=.9+(rand()-.5)*.3;}
   if(name==='steel')tone+=Math.sin(x*1.6)*.035;
  }
  if(name==='earth'){tone+=Math.sin(x*.11+y*.08)*.1;if(rand()>.95){r=.40;g=.39;b=.27;}}
  if(name==='asphalt'&&rand()>.88)tone+=.45;
  image.data[i]=clamp(r*255*tone);image.data[i+1]=clamp(g*255*tone);image.data[i+2]=clamp(b*255*tone);image.data[i+3]=255;
 }
 ctx.putImageData(image,0,0);tex.update(false);
 tex.wrapU=Texture.WRAP_ADDRESSMODE;tex.wrapV=Texture.WRAP_ADDRESSMODE;tex.anisotropicFilteringLevel=4;
 const mat=new StandardMaterial(name,scene);mat.diffuseTexture=tex;mat.diffuseColor=Color3.White();mat.specularColor=new Color3(.04,.04,.04);mat.specularPower=32;return mat;
}
