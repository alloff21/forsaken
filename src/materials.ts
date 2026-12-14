import {Scene,PBRMaterial,Color3,Texture} from '@babylonjs/core';
type Surface='concrete'|'brick'|'steel'|'rust'|'earth'|'asphalt'|'paint'|'sheet'|'pipe'|'rail';
export function surface(scene:Scene,name:Surface,_base:Color3){
 const mat=new PBRMaterial(name,scene);
 const load=(kind:string,gamma:boolean)=>{
  const t=new Texture(import.meta.env.BASE_URL+'assets/pbr/'+name+'-'+kind+'.jpg',scene);
  t.gammaSpace=gamma;t.wrapU=Texture.WRAP_ADDRESSMODE;t.wrapV=Texture.WRAP_ADDRESSMODE;t.anisotropicFilteringLevel=4;
  return t;
 };
 mat.albedoColor=name==='earth'?new Color3(.80,.75,.66):name==='rail'?new Color3(.65,.68,.72):name==='pipe'?new Color3(.75,.78,.80):Color3.White();mat.albedoTexture=load('color',true);
 mat.bumpTexture=load('normal',false);mat.bumpTexture.level=name==='earth'?.30:name==='steel'?.45:.85;
 mat.metallicTexture=load('arm',false);
 mat.metallic=1;mat.roughness=name==='rail'?.65:1;
 if(name==='earth'){mat.bumpTexture=null;mat.useAmbientOcclusionFromMetallicTextureRed=false;}
 mat.useAmbientOcclusionFromMetallicTextureRed=name!=='earth';
 mat.useRoughnessFromMetallicTextureGreen=true;
 mat.useRoughnessFromMetallicTextureAlpha=false;
 mat.useMetallnessFromMetallicTextureBlue=true;
 return mat;
}
