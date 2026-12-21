import {DynamicTexture,MaterialPluginBase,Mesh,PBRMaterial,VertexData,Color3,Vector3 as V,type AbstractMesh,type MaterialDefines} from '@babylonjs/core';

// The supplied GLB uses hundredths of a centimetre in skin bind space.
// Build the cap in that space so it follows the same head joint as the mask.
function fieldCap(head:AbstractMesh){
 const cap=new Mesh('Six panel cap',head.getScene());
 cap.parent=head.parent;cap.skeleton=head.skeleton;
 const p:number[]=[],tri:number[]=[],uv:number[]=[],normals:number[]=[];
 const joint=head.getVerticesData('matricesIndices')![0];
 function grid(rows:number,cols:number,point:(u:number,v:number)=>number[]){
  const start=p.length/3;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   const u=i/cols,v=j/rows;
   p.push(...point(u,v).map(x=>x*100));uv.push(u,v);
   if(i&&j){
    const k=start+j*(cols+1)+i;
    tri.push(k-cols-2,k-1,k,k-cols-2,k,k-cols-1);
   }
  }
 }
 const profile=[[0,1],[.55,1.01],[.76,1],[3.9,.975],[6.7,.89],[8.8,.76],[10.4,.57],[11.6,.31],[12,0]];
 grid(profile.length-1,72,(u,v)=>{
  const a=u*2*Math.PI,[h,r]=profile[Math.round(v*(profile.length-1))];
  const seam=1-.014*Math.pow(Math.cos(a*3),16);
  return [10.95*r*Math.sin(a)*seam,169.35+1.09*h+1.55*r*Math.cos(a),1.15+14.3*r*Math.cos(a)*seam];
 });
 // Curved bill with a bound edge.
 grid(12,36,(u,v)=>{
  const t=u*2-1,f=Math.min(v*12/11,1);
  return [t*(9.3-.7*f),171.15-2.35*t*t-.65*f-(v===1?.45:0),13.35-5*t*t+f*(7.9+1.2*Math.sqrt(1-t*t))];
 });
 const data=new VertexData();
 VertexData.ComputeNormals(p,tri,normals,{useRightHandedSystem:true});
 data.positions=p;data.indices=tri;data.normals=normals;data.uvs=uv;
 data.matricesIndices=Array.from({length:p.length/3*4},()=>joint);
 data.matricesWeights=data.matricesIndices.map((_,i)=>i%4===0?1:0);
 data.applyToMesh(cap);
 const cloth=new PBRMaterial('Khaki canvas',head.getScene());
 cloth.albedoColor=new Color3(.27,.168,.075);cloth.metallic=0;cloth.roughness=.94;
 const canvas=new DynamicTexture('Twill',{width:768,height:192},head.getScene(),true);
 const ctx=canvas.getContext();
 ctx.fillStyle='#dfdacf';ctx.fillRect(0,0,768,192);
 for(let i=-192;i<768;i+=3){
  ctx.strokeStyle='rgba(53,38,24,.22)';ctx.beginPath();ctx.moveTo(i,192);ctx.lineTo(i+192,0);ctx.stroke();
 }
 for(let x=0;x<=768;x+=128){
  ctx.fillStyle='#807669';ctx.fillRect(x-1,0,2,192);
  ctx.fillStyle='#faf2de';
  for(let y=0;y<192;y+=6)for(const dx of [-3,3])ctx.fillRect(x+dx,y,1,3);
 }
 canvas.update();cloth.albedoTexture=canvas;
 cloth.backFaceCulling=false;cloth.twoSidedLighting=true;cap.material=cloth;
}

// Interpolate the original sleeve coordinates across each triangle. A per-vertex
// tint alone makes the fabric stripe bleed into the rest of the jacket.
class SleeveTape extends MaterialPluginBase{
 constructor(material:PBRMaterial,private light:boolean){
  super(material,'SleeveTape',210,{TEAM_RED:false},true,true);
 }
 prepareDefines(defines:MaterialDefines){
  Object.assign(defines,{TEAM_RED:this.light});
 }
 getCustomCode(stage:string):Record<string,string>{
  const declaration='varying vec2 vSleeve;';
  if(stage==='vertex')return {
   CUSTOM_VERTEX_DEFINITIONS:declaration,
   CUSTOM_VERTEX_MAIN_BEGIN:'vSleeve=position.xy*0.0001;'
  };

  return {
   CUSTOM_FRAGMENT_DEFINITIONS:declaration,
   CUSTOM_FRAGMENT_BEFORE_LIGHTS:`
    #ifdef TEAM_RED
     vec3 tint=vec3(1.5,0.075,0.045);
    #else
     vec3 tint=vec3(0.1,1.65,6.0);
    #endif
    float sleeveX=abs(vSleeve.x);
    float edge=abs(vSleeve.y-0.53*sleeveX-1.14);
    float tape=step(0.202,sleeveX)*(1.0-smoothstep(0.034,0.036,edge));
    surfaceAlbedo*=mix(vec3(1.0),tint*(1.0-0.28*step(0.031,edge)),tape);
   `
  };
 }
}

export function equipTeam(meshes:AbstractMesh[],light:boolean,addTape=true){
 const find=(name:string)=>meshes.find(m=>m.material?.name===name)!;
 const jacket=find('Mark_Kitel_1') as Mesh;
 if(light){
  fieldCap(find('Mark_HeadMasked'));
  for(const m of meshes){
   const name=m.material?.name;
   // The cap replaces both the headset and its cable.
   if(name==='Mark_Helmet1')m.setEnabled(false);
  }
  for(const [name,color] of Object.entries({
   Mark_Kitel_1:[3.9,2.63,1.47],Mark_Pants_1:[3.6,2.4,1.32],Mark_Plate_1:[2.1,1.49,.92],
   Mark_Pouches_1:[2.55,1.67,.96],Mark_Gloves_1:[3.2,2.1,1.23],Mark_HeadMasked:[1.55,1.17,.86]
  })){
   (find(name).material as PBRMaterial).albedoColor=Color3.FromArray(color);
  }
 }
 if(addTape)new SleeveTape(jacket.material as PBRMaterial,light);
 // Reuse the authored rear utility bag and its UVs on a higher spine anchor.
 const bags=meshes.filter(m=>m.material?.name==='Mark_Pouches_1');
 const source=bags.find(m=>m.getTotalVertices()===854) as Mesh;
 const pack=source.clone('Patrol pack',source.parent,true);
 pack.makeGeometryUnique();
 const points=pack.getVerticesData('position')!;
 const indices=pack.getVerticesData('matricesIndices')!;
 for(let j=0;j<points.length;j+=3){
  points[j]=(points[j]+1110)*1.87;
  points[j+1]=(points[j+1]-9730)*1.68+12900;
  points[j+2]=(points[j+2]+2100)*1.46-2570;
 }
 indices.fill(36);
 pack.setVerticesData('position',points);
 pack.setVerticesData('matricesIndices',indices);
 const kits=[
  light?[854,802,484,608,2064,1982,991]:[],
  [802,484,608,2064,1982],
  [],
  [854,802,484,608,1982,991,...(light?[2064]:[])]
 ];
 return (kit:number)=>{
  pack.setEnabled(kit===2||kit===1&&!light);
  for(const bag of bags)bag.setEnabled(!kits[kit].includes(bag.getTotalVertices()));
 };

}
