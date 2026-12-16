import {Scene,Mesh,VertexData,Vector3,Color3,StandardMaterial,MirrorTexture,Plane,MeshBuilder,Texture,DynamicTexture} from '@babylonjs/core';
export function addPuddles(scene:Scene){
 const roadLevel=.058;
 const mirror=new MirrorTexture('road planar reflection',512,scene,true);
 mirror.mirrorPlane=new Plane(0,-1,0,roadLevel);mirror.level=.78;mirror.refreshRate=2;
 // Reflect nearby buildings and sky, not water itself, plants, player body or ground.
 mirror.renderList=scene.meshes.filter(m=>m.name==='sky dome'||(/^(production|warehouse|admin|maintenance) /.test(m.name)&&!/(floor|column|beam|base stripe)/.test(m.name))).slice(0,480);
 const water=new StandardMaterial('shallow rainwater',scene);water.diffuseColor=new Color3(.16,.18,.17);water.specularColor=new Color3(.65,.65,.65);water.specularPower=96;water.reflectionTexture=mirror;water.alpha=.85;water.backFaceCulling=false;water.disableLighting=false;
 const damp=new StandardMaterial('wet asphalt edge',scene);damp.diffuseColor=new Color3(.18,.19,.19);damp.specularColor=new Color3(.08,.08,.08);damp.alpha=.36;damp.backFaceCulling=false;
 const seep=water.clone('basement seepage');seep.reflectionTexture=null;seep.diffuseColor=new Color3(.085,.096,.073);
 const locations=[[-4.7,9, .85,2.1],[-3.9,19,1.15,2.7],[3.6,25,1.25,2.4],[-4.5,31,.65,1.5],[4.3,-13,.8,2.3],[-38,19,1.3,1.95],[-42,33,1.4,2.7],[54,37,1.25,2.45],[56,60,1.5,2.1],[45,-56,1.75,.78],[55,-41,2.3,1.1],[-80,-133,2.25,1.2],[-76,-129,1.6,.72]];
 for(let k=0;k<locations.length;k++){
  const [x,z,rx,rz]=locations[k];
  const y=z < -125?-3.992:k<5?roadLevel:.028;
  for(let layer=0;layer<2;layer++){
   const positions=[x,layer===0?y-.003:y,z],indices:number[]=[],normals:number[]=[],colors=[1,1,1,1];
   const count=64,scale=layer===0?1.18:1;
   for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2,r=1+.09*Math.sin(a*3+k)+.055*Math.cos(a*7+k*2)+.025*Math.sin(a*13);
    positions.push(x+Math.cos(a)*rx*r*scale,layer===0?y-.003:y,z+Math.sin(a)*rz*r*scale);
    colors.push(1,1,1,layer===0?0:1);
    indices.push(0,1+(i+1)%count,1+i);
   }
   VertexData.ComputeNormals(positions,indices,normals);
   const v=new VertexData();v.positions=positions;v.indices=indices;v.normals=normals;v.colors=colors;
   const m=new Mesh(layer===0?'damp margin':'rain puddle',scene);v.applyToMesh(m);m.material=layer===0?damp:y<0?seep:water;m.hasVertexAlpha=layer===0;m.isPickable=false;m.checkCollisions=false;m.receiveShadows=true;
  }
 }
}
