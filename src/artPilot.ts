import {Scene,Mesh,MeshBuilder,VertexData,Vector3,Color3,Texture,ShaderMaterial,Effect,Material,ShadowGenerator,Matrix,Quaternion,StandardMaterial} from '@babylonjs/core';
import {addBrickDebris} from './debris';
const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function hash(x:number,z:number){let h=Math.imul(x,374761393)+Math.imul(z,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function noise(x:number,z:number){const a=Math.floor(x),b=Math.floor(z),u=smooth(x-a),v=smooth(z-b);return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v;}
export function pilotHeight(x:number,z:number){
 if(x<=-31||x>=-9||z<=0||z>=30)return 0;
 // Fade into flat surfaces, preserve road and building floor and entry clearance.
 const edge=smooth(Math.min(x+31,-9-x,z,30-z)/1.8);
 const wall=smooth(Math.max(x+17.5,5-z)/1.5);
 const low=.012+.12*noise(x*.58,z*.58)+.065*noise(x*2.7,z*2.7);
 return edge*wall*low;
}
export function buildArtPilot(scene:Scene,shadows:ShadowGenerator,concrete:Material,brick:Material,rust:Material,sheet:Material,clay:Material){
 // World-coordinate four-layer shader. Hash-based masks are not periodic within the map.
 Effect.ShadersStore['pilotGroundVertexShader']=`
 precision highp float;
 attribute vec3 position;attribute vec3 normal;
 uniform mat4 world;uniform mat4 worldViewProjection;
 varying vec3 vWorld;varying vec3 vNormal;
 void main(){vWorld=(world*vec4(position,1.0)).xyz;vNormal=normalize(mat3(world)*normal);gl_Position=worldViewProjection*vec4(position,1.0);}
 `;
 Effect.ShadersStore['pilotGroundFragmentShader']=`
 precision highp float;
 varying vec3 vWorld;varying vec3 vNormal;
 uniform sampler2D soil;uniform sampler2D gravel;uniform sampler2D grass;uniform sampler2D dry;uniform sampler2D soilNormal;uniform sampler2D gravelNormal;
 uniform vec3 eye;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.0),f.x),f.y);}
 vec3 sampleBreak(sampler2D t,vec2 p){vec2 off=vec2(0.37,0.69);vec2 q=mat2(0.8,-0.6,0.6,0.8)*p*1.19+off;float w=smoothstep(.25,.75,n(p*.37));return mix(texture2D(t,p).rgb,texture2D(t,q).rgb,w);}
 void main(){
  vec2 p=vWorld.xz;
  float large=n(p*.27),fine=n(p*1.17+17.0);
  float green=smoothstep(.60,.83,large*.72+fine*.28);
  float stone=smoothstep(.40,.64,n(p*.48+43.0)+.18*fine);
  float dust=smoothstep(.42,.65,n(p*.43-23.0));
  vec3 c=mix(sampleBreak(soil,p*1.85),sampleBreak(dry,p*1.3),dust*.65);
  c=mix(c,sampleBreak(grass,p*1.45),green*.75);
  c=mix(c,sampleBreak(gravel,p*2.1),stone*.95);
  // Local normal maps add detail independently of the 25cm geometry grid.
  vec3 nm=mix(texture2D(soilNormal,p*1.85).rgb,texture2D(gravelNormal,p*2.1).rgb,stone)*2.-1.;
  vec3 normal=normalize(normalize(vNormal)+vec3(nm.x,0.,nm.y)*.52);
  vec3 L=normalize(vec3(.6,1.,-.4));vec3 V=normalize(eye-vWorld);
  float wet=smoothstep(.61,.80,n(p*.76+8.)+.16*n(p*2.2));
  float light=.67+.33*max(0.,dot(normal,L));
  c*=mix(1.,.72,wet);
  c+=vec3(.11,.12,.13)*wet*pow(max(0.,dot(normal,normalize(L+V))),36.);
  // Small-scale ground contact approximation; full scene shadowing is a later PBR plugin pass.
  float edgeDark=1.0-.17*(1.0-smoothstep(0.0,2.4,abs(p.x+17.5)))*smoothstep(3.,6.,p.y);
  c*=light*edgeDark*(.90+.13*n(p*1.8));
  float fog=1.0-exp(-.000009*dot(vWorld-eye,vWorld-eye));
  gl_FragColor=vec4(mix(c,vec3(.55,.65,.69),clamp(fog,0.0,1.0)),1.0);
 }`;
 const mat=new ShaderMaterial('pilot nonperiodic terrain',scene,{vertex:'pilotGround',fragment:'pilotGround'},{attributes:['position','normal'],uniforms:['world','worldViewProjection','eye'],samplers:['soil','gravel','grass','dry','soilNormal','gravelNormal']});
 for(const [key,file] of [['soil','earth'],['gravel','ground-gravel'],['grass','ground-grass'],['dry','ground-dry']]){
  const t=new Texture(import.meta.env.BASE_URL+'assets/pbr/'+file+'-color.jpg',scene);t.anisotropicFilteringLevel=8;mat.setTexture(key,t);
 }
 for(const [key,file] of [['soilNormal','earth'],['gravelNormal','ground-gravel']]){const t=new Texture(import.meta.env.BASE_URL+'assets/pbr/'+file+'-normal.jpg',scene);t.gammaSpace=false;t.anisotropicFilteringLevel=8;mat.setTexture(key,t);}
 mat.backFaceCulling=false;
 scene.onBeforeRenderObservable.add(()=>{if(scene.activeCamera)mat.setVector3('eye',scene.activeCamera.position);});
 const positions:number[]=[],indices:number[]=[],normals:number[]=[];
 const nx=88,nz=120;
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=-31+22*i/nx,z=30*j/nz;positions.push(x,pilotHeight(x,z)+.003,z);}
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=-31+22*(i+.5)/nx,z=30*(j+.5)/nz;if(x<=-17.5&&z>=5)continue;const a=j*(nx+1)+i,b=a+nx+1;indices.push(a,b,a+1,a+1,b,b+1);}
 VertexData.ComputeNormals(positions,indices,normals);
 const data=new VertexData();data.positions=positions;data.indices=indices;data.normals=normals;
 const terrain=new Mesh('pilot relief',scene);data.applyToMesh(terrain);terrain.material=mat;terrain.isPickable=false;terrain.checkCollisions=false;
 // Irregular piles and fragments: shape templates are shared via thin instances.
 let seed=91027;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const piles=[[-15.1,7.7],[-14.6,15.2],[-13.3,25.4],[-22,2.0],[-10.8,20.8]];
 const wood=new StandardMaterial('weathered timber',scene);wood.diffuseColor=new Color3(.23,.18,.12);wood.specularColor=Color3.Black();
 addBrickDebris(scene,shadows,clay,piles,pilotHeight);
 for(let kind=0;kind<5;kind++){
  if(kind===2)continue;
  const mesh=kind===0||kind===1?MeshBuilder.CreateIcoSphere('pilot rubble '+kind,{radius:.5,subdivisions:2,flat:false},scene):MeshBuilder.CreateBox('pilot debris '+kind,{size:1},scene);
  mesh.material=[concrete,concrete,brick,rust,wood][kind];mesh.isPickable=false;mesh.checkCollisions=false;mesh.receiveShadows=true;
  const matrices:number[]=[];
  for(const [cx,cz] of piles)for(let i=0;i<(kind<2?90:kind===2?34:12);i++){
   const a=rnd()*Math.PI*2,r=Math.sqrt(rnd())*(kind<2?1.7:1.35),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
   if(x<-30.7||x>-9.3||z<.2||z>29.8||(z>4.8&&x<-17))continue;
   const size=kind===0?.025+rnd()*.10:kind===1?.10+rnd()*.25:kind===2?.12+rnd()*.20:.25+rnd()*.65;
   const scale=kind<3?new Vector3(size,size*(.35+rnd()*.45),size*(.6+rnd()*.65)):new Vector3(size,.025+rnd()*.04,size*(kind===4?.22:.65));
   const y=pilotHeight(x,z)+scale.y*.35+.006+(1-r/1.7)*rnd()*.035;
   matrices.push(...Matrix.Compose(scale,Quaternion.RotationYawPitchRoll(rnd()*6.28,(rnd()-.5)*.7,(rnd()-.5)*.7),new Vector3(x,y,z)).toArray());
  }
  if(matrices.length){mesh.thinInstanceSetBuffer('matrix',new Float32Array(matrices),16,true);mesh.thinInstanceRefreshBoundingInfo(true);if(kind>=2)shadows.addShadowCaster(mesh);}else mesh.setEnabled(false);
 }
}
