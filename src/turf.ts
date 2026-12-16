import {Scene,Mesh,VertexData,Vector3,Matrix,Quaternion,ShaderMaterial,Effect,Texture,DynamicTexture} from '@babylonjs/core';
import {coverage,noise} from './terrainField';
import {pilotHeight} from './artPilot';
export function addTurf(scene:Scene){
 // Light is intentionally evaluated for grass rather than treating each thin ribbon as an opaque wall.
 Effect.ShadersStore['fineTurfVertexShader']=`
 precision highp float;
 attribute vec3 position;attribute vec2 uv;attribute vec3 normal;
 attribute vec4 world0;attribute vec4 world1;attribute vec4 world2;attribute vec4 world3;
 uniform mat4 viewProjection;uniform vec3 eye;
 varying vec2 vUV;varying vec3 vWorld;varying float vLight;
 void main(){
  mat4 inst=mat4(world0,world1,world2,world3);
  vec4 p=inst*vec4(position,1.);
  vWorld=p.xyz;vUV=uv;
  vec3 N=normalize(mat3(inst)*normal);
  vLight=.77+.23*abs(dot(N,normalize(vec3(.6,1.,-.4))));
  gl_Position=viewProjection*p;
 }`;
 Effect.ShadersStore['fineTurfFragmentShader']=`
 precision highp float;
 varying vec2 vUV;varying vec3 vWorld;varying float vLight;
 uniform vec3 eye;uniform sampler2D grain;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){
  float t=vUV.y;
  float g=texture2D(grain,vec2(vUV.x,t)).r;
  float variation=h(floor(vWorld.xz*4.));
  vec3 root=mix(vec3(.115,.145,.055),vec3(.17,.18,.075),variation);
  vec3 tip=mix(vec3(.34,.43,.16),vec3(.48,.46,.21),variation);
  vec3 c=mix(root,tip,smoothstep(0.,.92,t))*mix(.78,1.15,g)*vLight;
  float distanceToEye=length(eye-vWorld);
  float fog=1.-exp(-.000009*distanceToEye*distanceToEye);
  gl_FragColor=vec4(mix(c,vec3(.55,.65,.69),fog),1.);
 }`;
 const mat=new ShaderMaterial('fine folded turf',scene,{vertex:'fineTurf',fragment:'fineTurf'},{attributes:['position','normal','uv','world0','world1','world2','world3'],uniforms:['viewProjection','eye'],samplers:['grain']});
 mat.backFaceCulling=false;
 // Longitudinal veins, not a photograph; real glTF vegetation remains a complementary layer.
 const grain=new DynamicTexture('grass longitudinal detail',{width:64,height:128},scene,true,Texture.TRILINEAR_SAMPLINGMODE);
 const ctx=grain.getContext(),im=ctx.getImageData(0,0,64,128);
 for(let y=0;y<128;y++)for(let x=0;x<64;x++){
  const i=(y*64+x)*4,v=Math.round(155+45*Math.cos((x-32)*.21)+20*Math.sin(x*1.7)+18*Math.sin(y*.19+x*.08));
  im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;
 }
 ctx.putImageData(im,0,0);grain.update(false);mat.setTexture('grain',grain);
 const camera=scene.activeCamera;
 
 const allowed=(x:number,z:number)=>Math.abs(x)<173&&Math.abs(z)<173&&Math.min(Math.abs(x),Math.abs(z))>6.9&&
 ![[-45,45,27.8,40.3],[52,48,21.3,31.3],[-48,-48,16.5,19.5],[50,-50,19.5,24.5],[-90,-132.5,24,11],[90,-49,9,38],[-100,-35,7,40],[-15,125,110,5]].some(([cx,cz,rx,rz])=>Math.abs(x-cx)<rx&&Math.abs(z-cz)<rz);
 function rng(seed:number){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
 function template(variant:number){
  const pos:number[]=[],idx:number[]=[],uv:number[]=[],normals:number[]=[];
  const r=rng(9817+variant*729);
  // 12 very narrow blades per tuft, curved along three sections with a central crease.
  for(let b=0;b<12;b++){
   const a=r()*6.283,dx=Math.cos(a),dz=Math.sin(a),w=.0016+r()*.0022,h=.065+r()*.115,lean=h*(.25+r()*.75);
   const ox=(r()-.5)*.085,oz=(r()-.5)*.085,j=pos.length/3;
   for(let s=0;s<3;s++){
    const t=s/2,ww=w*Math.max(.04,1-t*t),cx=ox+dx*lean*t*t,cz=oz+dz*lean*t*t,cy=h*t;
    pos.push(cx-dz*ww,cy,cz+dx*ww,cx+dx*ww*.35,cy,cz+dz*ww*.35,cx+dz*ww,cy,cz-dx*ww);
    uv.push(0,t,.5,t,1,t);
    if(s<2){const k=j+s*3;idx.push(k,k+3,k+1,k+1,k+3,k+4,k+1,k+4,k+2,k+2,k+4,k+5);}
   }
  }
  VertexData.ComputeNormals(pos,idx,normals);
  const v=new VertexData();v.positions=pos;v.indices=idx;v.normals=normals;v.uvs=uv;
  const m=new Mesh('fine turf template '+variant,scene);v.applyToMesh(m);m.material=mat;m.isPickable=false;m.checkCollisions=false;m.setEnabled(false);return m;
 }
 const templates=[template(0),template(1),template(2)];
 function tile(tx:number,tz:number){
  const matrices:number[][]=[[],[],[]];
  const r=rng((Math.imul(tx,73856093)^Math.imul(tz,19349663)^87531)>>>0);
  // Jittered 20cm cells: up to 25 tufts/m² before coverage and exclusions. Full-map static test.
  const cells=80;
  for(let iz=0;iz<cells;iz++)for(let ix=0;ix<cells;ix++){
   const x=tx*16+(ix+r())*.20,z=tz*16+(iz+r())*.20;
   if(!allowed(x,z)||r()>coverage(x,z)*.97)continue;
   const lush=noise(x*.16+7,z*.16),s=1.0+r()*.70;
   matrices[Math.floor(r()*3)].push(...Matrix.Compose(new Vector3(s,s*(.7+lush*.55),s),Quaternion.RotationYawPitchRoll(r()*6.283,0,0),new Vector3(x,pilotHeight(x,z)+.004,z)).toArray());
  }
  const meshes:Mesh[]=[];
  for(let i=0;i<3;i++){if(!matrices[i].length)continue;const m=templates[i].clone('fine turf '+tx+':'+tz+':'+i,null,true);if(!m)continue;
   m.setEnabled(true);m.thinInstanceSetBuffer('matrix',new Float32Array(matrices[i]),16,true);m.thinInstanceRefreshBoundingInfo(true);meshes.push(m);
  }
  return meshes;
 }
 // Build all eligible tiles once, before the player starts. No distance-based activation, disposal or regeneration.
 for(let tz=-11;tz<=10;tz++)for(let tx=-11;tx<=10;tx++)tile(tx,tz);
 scene.onBeforeRenderObservable.add(()=>{if(camera)mat.setVector3('eye',camera.position);});
}
