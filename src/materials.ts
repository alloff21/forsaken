import {Scene,PBRMaterial,Color3,Texture} from '@babylonjs/core';
type Surface='concrete'|'brick'|'steel'|'rust'|'earth'|'asphalt'|'paint';
export function surface(scene:Scene,name:Surface,_base:Color3){
 const mat=new PBRMaterial(name,scene);
 const load=(kind:string,gamma:boolean)=>{
  const t=new Texture(import.meta.env.BASE_URL+'assets/pbr/'+name+'-'+kind+'.jpg',scene);
  t.gammaSpace=gamma;t.wrapU=Texture.WRAP_ADDRESSMODE;t.wrapV=Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4;
  return t;
 };
 mat.albedoColor=Color3.White();mat.albedoTexture=load('color',true);
 mat.bumpTexture=load('normal',false);mat.bumpTexture.level=.85;
 mat.metallicTexture=load('arm',false);
 mat.metallic=1;mat.roughness=1;
 mat.useAmbientOcclusionFromMetallicTextureRed=true;
 mat.useRoughnessFromMetallicTextureGreen=true;
 mat.useRoughnessFromMetallicTextureAlpha=false;
 mat.useMetallnessFromMetallicTextureBlue=true;
 return mat;
}
