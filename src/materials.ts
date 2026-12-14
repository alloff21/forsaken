import {Scene,PBRMaterial,Color3,Texture,DynamicTexture} from '@babylonjs/core';
type Surface='concrete'|'brick'|'steel'|'rust'|'earth'|'asphalt'|'paint'|'sheet'|'pipe'|'rail';
// Build a seamless composite atlas from two local photographic sources.
function groundAtlas(scene:Scene){
 const n=1024,atlas=new DynamicTexture('ground composite',{width:n,height:n},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
 const ctx=atlas.getContext();
 const load=(name:string)=>new Promise<HTMLImageElement>((ok,fail)=>{
  const image=new Image();image.onload=()=>ok(image);image.onerror=()=>fail(new Error('Ground asset unavailable'));
  image.src=import.meta.env.BASE_URL+'assets/pbr/'+name+'-color.jpg';
 });
 Promise.all([load('earth'),load('ground-grass'),load('ground-gravel'),load('ground-dry')]).then(([soil,grass,gravel,dry])=>{
  ctx.drawImage(soil,0,0,n,n);const a=ctx.getImageData(0,0,n,n);
  ctx.drawImage(grass,0,0,n,n);const b=ctx.getImageData(0,0,n,n);
  ctx.drawImage(gravel,0,0,n,n);const g=ctx.getImageData(0,0,n,n);
  ctx.drawImage(dry,0,0,n,n);const d=ctx.getImageData(0,0,n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const u=x/n*Math.PI*2,v=y/n*Math.PI*2;
   const wave=.5+.24*Math.sin(u*2+Math.cos(v)*2)+.18*Math.cos(v*3+Math.sin(u*2))+.08*Math.sin(u*7-v*5);
   const t=Math.max(0,Math.min(1,(wave-.25)*1.8));const s=t*t*(3-2*t);
   const i=(y*n+x)*4;
   const rock=Math.max(0,Math.min(.85,.35+.42*Math.cos(u*3+Math.sin(v*2)*2)*Math.sin(v*2-u)));const dust=.23+.17*Math.sin(u*4+v*3);
   for(let c=0;c<3;c++)a.data[i+c]=Math.round((a.data[i+c]*(1-s)+b.data[i+c]*s)*(1-rock-dust*.1)+g.data[i+c]*rock+d.data[i+c]*dust*.1);
  }
  ctx.putImageData(a,0,0);atlas.update(false);
 }).catch(()=>{ctx.fillStyle='#77705b';ctx.fillRect(0,0,n,n);atlas.update(false);});
 atlas.wrapU=Texture.WRAP_ADDRESSMODE;atlas.wrapV=Texture.WRAP_ADDRESSMODE;atlas.anisotropicFilteringLevel=4;
 return atlas;
}
export function surface(scene:Scene,name:Surface,_base:Color3){
 const mat=new PBRMaterial(name,scene);
 const load=(kind:string,gamma:boolean)=>{
  const t=new Texture(import.meta.env.BASE_URL+'assets/pbr/'+name+'-'+kind+'.jpg',scene);
  t.gammaSpace=gamma;t.wrapU=Texture.WRAP_ADDRESSMODE;t.wrapV=Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4;
  return t;
 };
 mat.albedoColor=name==='earth'?new Color3(.94,.94,.88):name==='rail'?new Color3(.65,.68,.72):name==='pipe'?new Color3(.75,.78,.80):Color3.White();mat.albedoTexture=name==='earth'?groundAtlas(scene):load('color',true);
 if(name==='earth'){mat.metallic=0;mat.roughness=.95;return mat;}
 mat.bumpTexture=load('normal',false);mat.bumpTexture.level=name==='steel'?.45:.85;
 mat.metallicTexture=load('arm',false);
 mat.metallic=1;mat.roughness=name==='rail'?.65:1;
 mat.useAmbientOcclusionFromMetallicTextureRed=true;
 mat.useRoughnessFromMetallicTextureGreen=true;
 mat.useRoughnessFromMetallicTextureAlpha=false;
 mat.useMetallnessFromMetallicTextureBlue=true;
 return mat;
}
