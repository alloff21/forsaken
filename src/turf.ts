import {Scene,Mesh,VertexData,Vector3,Matrix,Quaternion,ShaderMaterial,Effect,Texture,DynamicTexture} from '@babylonjs/core';
import {coverage,noise,plantable} from './terrainField';
import {pilotHeight} from './artPilot';

export function addTurf(scene:Scene){
 // ShaderMaterial supplies instance attributes when Babylon binds the thin instance buffer.
 Effect.ShadersStore.fineTurfVertexShader=`
 precision highp float;
 attribute vec3 position;
 attribute vec2 uv;
 #include<instancesDeclaration>
 uniform mat4 viewProjection;
 varying vec2 tex;
 varying vec3 point;
 void main(){
  #include<instancesVertex>
  vec4 p=finalWorld*vec4(position,1.);
  point=p.xyz;
  tex=uv;
  gl_Position=viewProjection*p;
 }`;
 Effect.ShadersStore.fineTurfFragmentShader=`
 precision highp float;
 varying vec2 tex;
 varying vec3 point;
 uniform vec3 eye;
 uniform sampler2D blades;
 void main(){
  vec4 sampleColor=texture2D(blades,tex);
  if(sampleColor.a<.32)discard;
  float dry=.5+.25*sin(point.x*.85)+.25*sin(point.z*1.7);
  vec3 c=sampleColor.rgb*mix(vec3(.82,1.,.84),vec3(1.25,1.,.92),dry);
  vec3 delta=eye-point;
  gl_FragColor=vec4(mix(c,vec3(.55,.65,.69),1.-exp(-.000009*dot(delta,delta))),1.);
 }`;
 const mat=new ShaderMaterial('permanent meadow',scene,{vertex:'fineTurf',fragment:'fineTurf'},
  {attributes:['position','uv'],uniforms:['world','viewProjection','eye'],samplers:['blades']});
 mat.backFaceCulling=false;
 let seed=87331;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 // Bake three different bent silhouettes, including dry tips and shaded roots.
 const atlas=new DynamicTexture('meadow foliage',{width:1536,height:256},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
 const ctx=atlas.getContext() as CanvasRenderingContext2D;
 for(let i=0;i<3;i++)for(let j=0;j<101;j++){
  const x=52+rand()*408,lean=(rand()-.5)*140,h=12+(35+rand()*174)*Math.sin(Math.PI*(x-52)/408);
  const color=ctx.createLinearGradient(0,256,0,256-h);
  color.addColorStop(0,'#444820');
  color.addColorStop(.58,['#647035','#505d2c','#778043','#687344'][j%4]);
  color.addColorStop(1,j%7?'#9caa60':'#c6af71');
  ctx.fillStyle=color;
  ctx.beginPath();
  const start=i*512+x;
  ctx.moveTo(start-1.6,256);
  ctx.quadraticCurveTo(start-1.6,256-h*.7,start+lean,256-h);
  ctx.quadraticCurveTo(start+2.4,256-h*.66,start+1.6,256);
  ctx.fill();
 }
 atlas.update(true);
 atlas.wrapV=Texture.CLAMP_ADDRESSMODE;
 mat.setTexture('blades',atlas);
 const data=new VertexData(),pos:number[]=[],uv:number[]=[],indices:number[]=[];
 for(let i=0;i<3;i++){
  const a=i*Math.PI/3,dx=.36*Math.cos(a),dz=.36*Math.sin(a),k=i*4;
  pos.push(-dx,0,-dz,dx,0,dz,dx+.035,.32,dz,-dx+.035,.32,-dz);
  uv.push(i/3,0,(i+1)/3,0,(i+1)/3,1,i/3,1);
  indices.push(k,k+1,k+2,k,k+2,k+3);
 }
 data.positions=pos;data.uvs=uv;data.indices=indices;
 const base=new Mesh('meadow template',scene);
 data.applyToMesh(base);base.material=mat;base.setEnabled(false);
 const buffer=new Float32Array(32*32*16);
 for(let tx=-11;tx<11;tx++)for(let tz=-11;tz<11;tz++){
  let count=0;
  for(let i=0;i<1024;i++){
   const x=tx*16+(i%32+.15+rand()*.7)*.5,z=tz*16+((i>>5)+.15+rand()*.7)*.5;
   if(!plantable(x,z)||rand()>=coverage(x,z))continue;
   const h=.55+noise(x*.37,z*.37)*.7+rand()*.55;
   Matrix.Compose(new Vector3(1.24,h,1.24),Quaternion.RotationYawPitchRoll(rand()*Math.PI*2,0,0),
    new Vector3(x,pilotHeight(x,z)-.026,z)).copyToArray(buffer,count++*16);
  }
  if(!count)continue;
  const tile=base.clone('fine turf '+tx+':'+tz,null,true);
  // Babylon stores instance vertex streams on Geometry. Shared clones overwrite each other.
  tile.makeGeometryUnique();
  tile.isPickable=false;
  tile.thinInstanceSetBuffer('matrix',buffer.slice(0,count*16),16,true);
  tile.setEnabled(true);
 }
 scene.onBeforeRenderObservable.add(()=>{if(scene.activeCamera)mat.setVector3('eye',scene.activeCamera.position)});
}
