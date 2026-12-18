import {Scene,PBRMaterial,Color3,Texture,DynamicTexture} from '@babylonjs/core';
type Surface='asphalt'|'slab'|'timber'|'concrete'|'brick'|'steel'|'rust'|'paint'|'sheet'|'pipe'|'rail';
export function surface(scene:Scene,name:Surface,_base:Color3){
 const mat=new PBRMaterial(name,scene);
 const load=(kind:string,gamma:boolean)=>{
  const t=new Texture(import.meta.env.BASE_URL+'assets/pbr/'+name+'-'+kind+'.jpg',scene);
  t.gammaSpace=gamma;t.wrapU=Texture.WRAP_ADDRESSMODE;t.wrapV=Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4;
  return t;
 };
 mat.albedoColor=name==='rail'?new Color3(.65,.68,.72):name==='pipe'?new Color3(.75,.78,.80):Color3.White();mat.albedoTexture=load('color',true);

 mat.bumpTexture=load('normal',false);mat.bumpTexture.level=name==='steel'?.45:.85;
 mat.metallicTexture=load('arm',false);
 mat.metallic=1;mat.roughness=name==='rail'?.65:1;
 mat.useAmbientOcclusionFromMetallicTextureRed=true;
 mat.useRoughnessFromMetallicTextureGreen=true;
 mat.useRoughnessFromMetallicTextureAlpha=false;
 mat.useMetallnessFromMetallicTextureBlue=true;
 return mat;
}

// A second UV set keeps stains continuous across the tiled concrete photograph.
export function wornFloor(scene:Scene){
 const mat=surface(scene,'slab',Color3.White());
 const grime=new DynamicTexture('floor traffic',{width:1024,height:1024},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
 const c=grime.getContext() as CanvasRenderingContext2D;
 c.fillStyle='#ded9cc';c.fillRect(0,0,1024,1024);
 let seed=26387;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<380;i++){
  const x=random()*1024,z=random()*1024,r=4+random()**3*77;
  const stain=c.createRadialGradient(x,z,0,x,z,r);
  stain.addColorStop(0,'rgba(49,38,27,.42)');stain.addColorStop(1,'rgba(75,61,44,0)');
  c.fillStyle=stain;c.fillRect(x-r,z-r,2*r,2*r);
 }
 for(let i=0;i<160;i++){
  c.fillStyle='rgba(25,23,20,.14)';
  const x=460+random()*11,z=random()*1024;
  for(const offset of [0,87])c.fillRect(x+offset,z,3+random()*4,random()*48);
 }
 for(let i=0;i<8;i++){
  c.fillStyle='rgba(25,23,20,.38)';c.fillRect(128*i,0,1,1024);c.fillRect(0,128*i,1024,1);
 }
 grime.update(false);grime.coordinatesIndex=1;grime.gammaSpace=false;
 mat.ambientTexture=grime;mat.roughness=.74;
 return mat;
}
