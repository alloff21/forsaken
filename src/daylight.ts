import {Color3,DirectionalLight,DynamicTexture,Effect,HDRCubeTexture,HemisphericLight,MeshBuilder,Scene,ShaderMaterial,ShadowGenerator,Texture,Vector3} from '@babylonjs/core';

const rays=new Vector3(-.92,-1,.49);
export function daylight(scene:Scene){
 const fill=new HemisphericLight('cool sky',Vector3.Up(),scene);
 fill.intensity=.69;
 fill.diffuse=new Color3(.81,.89,1);
 fill.groundColor=new Color3(.28,.24,.18);
 const sun=new DirectionalLight('afternoon sun',rays.clone(),scene);
 sun.position=rays.scale(-240);
 sun.diffuse=new Color3(1,.84,.61);
 sun.intensity=3.45;
 sun.shadowMinZ=1;
 sun.shadowMaxZ=620;
 const shadows=new ShadowGenerator(2048,sun);
 shadows.usePercentageCloserFiltering=true;
 shadows.bias=.00022;
 shadows.normalBias=.055;
 scene.environmentTexture=new HDRCubeTexture(import.meta.env.BASE_URL+'assets/pbr/industry.hdr',scene,128,false,true,false,true);
 scene.environmentIntensity=.38;
 return shadows;
}

export function skyDome(scene:Scene){
 const sky=MeshBuilder.CreateSphere('sky dome',{diameter:820,segments:32},scene);
 sky.infiniteDistance=true;sky.isPickable=false;
 Effect.ShadersStore.afternoonVertexShader=`
 precision highp float;
 attribute vec3 position;
 uniform mat4 worldViewProjection;
 varying vec3 ray;
 void main(){ray=position;gl_Position=worldViewProjection*vec4(position,1.);}
 `;
 Effect.ShadersStore.afternoonFragmentShader=`
 precision highp float;
 varying vec3 ray;
 uniform vec3 lightDir;
 void main(){
  vec3 v=normalize(ray);
  float facing=max(0.,dot(v,lightDir));
  vec3 c=mix(vec3(.94,.88,.76),vec3(.21,.46,.74),pow(max(v.y,0.),.49));
  c+=vec3(.22,.15,.07)*pow(facing,6.)+vec3(.49,.38,.21)*pow(facing,160.);
  c=mix(c,vec3(1.,.99,.89),smoothstep(.99988,.99995,facing));
  gl_FragColor=vec4(c,1.);
 }`;
 const mat=new ShaderMaterial('afternoon sky',scene,{vertex:'afternoon',fragment:'afternoon'},
  {attributes:['position'],uniforms:['worldViewProjection','lightDir']});
 mat.setVector3('lightDir',rays.scale(-1).normalize());
 mat.backFaceCulling=false;sky.material=mat;
}

// Project fixed factory footprints onto one world-space mask for both custom shaders.
// PBR surfaces use the directional light's real shadow map.
export function bakeShade(scene:Scene,shrubs:number[][]){
 const size=2048;
 const map=new DynamicTexture('yard shade',size,scene,false,Texture.BILINEAR_SAMPLINGMODE);
 const c=map.getContext() as CanvasRenderingContext2D;
 c.fillStyle='white';c.fillRect(0,0,size,size);
 c.translate(size/2,size/2);c.scale(size/350,size/350);
 c.fillStyle='#444444';
 for(const mesh of scene.meshes){
  if(!/^(production roof|warehouse roof|admin roof|maintenance roof|container shell|wagon solid body|boundary|tank|yard lamp post|.* canopy)$/.test(mesh.name))continue;
  mesh.computeWorldMatrix(true);
  const {minimumWorld:lo,maximumWorld:hi}=mesh.getBoundingInfo().boundingBox;
  const dx=rays.x*hi.y,dz=rays.z*hi.y;
  c.beginPath();
  c.moveTo(lo.x,lo.z);c.lineTo(hi.x,lo.z);c.lineTo(hi.x,hi.z);
  c.lineTo(hi.x+dx,hi.z+dz);c.lineTo(lo.x+dx,hi.z+dz);c.lineTo(lo.x+dx,lo.z+dz);
  c.fill();
 }
 for(const [x,z,h] of shrubs){
  const g=c.createRadialGradient(x,z,0,x-.45*h,z+.24*h,h*1.12);
  g.addColorStop(0,'rgba(0,0,0,.78)');g.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=g;c.fillRect(x-2*h,z-2*h,4*h,4*h);
 }
 map.update(false);map.wrapU=map.wrapV=Texture.CLAMP_ADDRESSMODE;
 for(const mat of scene.materials)if(mat instanceof ShaderMaterial&&['pilot nonperiodic terrain','permanent meadow'].includes(mat.name)){
  mat.setTexture('shade',map);mat.setFloat('shadeStrength',1);
 }
}
