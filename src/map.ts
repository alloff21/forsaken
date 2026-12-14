import {Scene, MeshBuilder, StandardMaterial, Color3, Vector3, ShadowGenerator, VertexBuffer, Mesh, Matrix, Quaternion} from '@babylonjs/core';
import {surface} from './materials';
export function buildFactory(scene:Scene, shadows:ShadowGenerator){
 const material=(name:string,r:number,g:number,b:number)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=new Color3(r,g,b);m.specularColor=new Color3(.06,.06,.06);return m};
 const brick=surface(scene,'brick',new Color3(.36,.25,.20)), paint=surface(scene,'paint',new Color3(.32,.42,.38)), dark=material('dark metal',.12,.15,.15);
 const concrete=surface(scene,'concrete',new Color3(.43,.44,.41)), steel=surface(scene,'steel',new Color3(.24,.29,.28)), rust=surface(scene,'rust',new Color3(.40,.23,.15)), earth=surface(scene,'earth',new Color3(.29,.34,.25)), asphalt=surface(scene,'asphalt',new Color3(.23,.25,.24));
 function box(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial,solid=true){const o=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);// Tile each face in local meters instead of stretching one image over a whole building.
 const pos=o.getVerticesData(VertexBuffer.PositionKind), normals=o.getVerticesData(VertexBuffer.NormalKind), uv=o.getVerticesData(VertexBuffer.UVKind);
 if(pos&&normals&&uv&&m.diffuseTexture){const scale=m===brick?1.6:3;for(let i=0;i<pos.length/3;i++){const j=i*3,k=i*2;const nx=Math.abs(normals[j]),ny=Math.abs(normals[j+1]);uv[k]=(nx>.5?pos[j+2]:pos[j])/scale;uv[k+1]=(ny>.5?pos[j+2]:pos[j+1])/scale;}o.setVerticesData(VertexBuffer.UVKind,uv);}
 o.position.set(x,y,z);o.material=m;o.checkCollisions=solid;o.receiveShadows=true;if(h>0.5)shadows.addShadowCaster(o);return o;}
 // Ground tiles surround a genuine excavation, with no overlapping top faces.
 box('ground west',-142.5,-.5,0,65,1,350,earth);
 box('ground east',52.5,-.5,0,245,1,350,earth);
 box('ground south',-90,-.5,-157.5,40,1,35,earth);
 box('ground north',-90,-.5,25,40,1,300,earth);
 // Excavation spans x=-110..-70, z=-140..-125.
 box('service basement floor',-90,-4.25,-132.5,40,.5,15,concrete);
 for(const x of [-110,-70])box('retaining wall',x,-2,-132.5,.4,4,15,concrete);
 for(const z of [-140,-125])box('retaining wall',-90,-2,z,39.6,4,.4,concrete);
 // Ramp begins at the west edge of the excavation, descending eastward.
 // A solid ramp and an open approach along the north edge provide access.
 const descent=box('basement access ramp',-99,-2.14,-132.5,Math.hypot(22,4),.28,5,steel);
 descent.rotation.z=-Math.atan2(4,22);descent.computeWorldMatrix(true);
 box('basement ceiling',-78,-.2,-132.5,15,.4,14.4,concrete);
 for(const z of [-139.5,-125.5])box('excavation guardrail',-90,.55,z,39.4,1.1,.12,steel);
 for(const x of [-110,-70])box('excavation end guardrail',x,.55,-137,.12,1.1,5,steel);
 for(const x of [-70])box('excavation end guardrail',x,.55,-128,.12,1.1,5,steel);
 box('service cabinet',-75,-3,-136,2,2,1,paint);
 box('service pipe',-79,-1,-138,15,.35,.35,rust,false);

 box('road',0,.025,0,13,.05,344,asphalt,false);box('cross road west',-89.25,.025,0,165.5,.05,13,asphalt,false);box('cross road east',89.25,.025,0,165.5,.05,13,asphalt,false);
 function hall(name:string,x:number,z:number,w:number,d:number,h:number){
 // Keep the decorative floor above the collision ground to prevent z-fighting.
 box(name+' floor',x,-.005,z,w,.05,d,concrete,false);box(name+' roof',x,h,z,w,.4,d,steel);
 for(const side of [-1,1]){
  const wx=x+side*w/2, bottom=h*.68-1.05, top=bottom+2.1;
  for(const off of [-1,1]){
   const a=off<0?-d/2:3,b=off<0?-3:d/2;
   box(name+' lower wall',wx,bottom/2,z+(a+b)/2,.5,bottom,b-a,concrete);
   box(name+' upper wall',wx,(top+h)/2,z+(a+b)/2,.5,h-top,b-a,concrete);
   let cursor=a;
   for(let t=-d/2+5;t<d/2-3;t+=8){
    if(Math.abs(t)<5||t-1.9<a||t+1.9>b)continue;
    if(t-1.9>cursor)box(name+' window pier',wx,(bottom+top)/2,z+(cursor+t-1.9)/2,.5,2.1,t-1.9-cursor,concrete);
    cursor=t+1.9;
   }
   if(b>cursor)box(name+' window pier',wx,(bottom+top)/2,z+(cursor+b)/2,.5,2.1,b-cursor,concrete);
  }
box(name+' side lintel',x+side*w/2,(h+3.5)/2,z,.5,h-3.5,6,steel);for(const offset of [-1,1])box(name+' end',x+offset*(w+6)/4,h/2,z+side*d/2,(w-6)/2,h,.5,concrete);box(name+' lintel',x,(h+3.5)/2,z+side*d/2,6,h-3.5,.5,steel);}
 for(const side of [-1,1]){for(const offset of [-1,1]){box(name+' entry marker',x+offset*3.1,1.75,z+side*d/2,.12,3.5,.65,rust,false);box(name+' side entry marker',x+side*w/2,1.75,z+offset*3.1,.65,3.5,.12,rust,false);}}
 // Interior wall panels leave the central entrance routes clear.
 for(const side of [-1,1]){
  for(let t=-d/2+5;t<d/2-3;t+=8){
   if(Math.abs(t)<5)continue;
   if(t-1.9<-d/2||t+1.9>d/2||Math.abs(t)<4.9)continue;
   box(name+' sill',x+side*(w/2+.38),h*.68-1.08,z+t,.3,.16,4.1,steel,false);
   for(const v of [-1,1])box(name+' frame',x+side*(w/2+.28),h*.68,z+t+v*1.9,.05,2.2,.12,steel,false);
  }
  for(const off of [-1,1])box(name+' base stripe',x+side*(w/2-.26),.65,z+off*(d+6)/4,.025,.5,(d-6)/2,paint,false);
 }
 for(let t=-d/2+5;t<d/2;t+=10){for(const s of [-1,1])box(name+' column',x+s*(w/2-3),h/2,z+t,.6,h,.6,steel);box(name+' beam',x,h-1,z+t,w,.55,.55,steel);}
 }
 hall('production',-45,45,55,80,12);hall('warehouse',52,48,42,62,9);hall('admin',-48,-48,32,38,7);hall('maintenance',50,-50,38,48,8);
 // Accessible mezzanine: a continuous collision ramp, visible stair treads and guardrails.
 const rampLength=12, rise=3.2, rampAngle=Math.atan2(rise,rampLength);
 const ramp=box('mezzanine ramp',-62,rise/2-.16,35,3.2,.25,Math.hypot(rampLength,rise),steel);
 ramp.rotation.x=-rampAngle; ramp.computeWorldMatrix(true);
 for(let i=0;i<16;i++){
  const t=(i+.5)/16;
  box('stair tread',-62,t*rise-.035,29+t*rampLength,3.15,.08,rampLength/16,steel,false);
 }
 box('mezzanine deck',-62,3.05,50,5,.3,18,steel);
 for(const side of [-1,1]){
  box('mezzanine railing',-62+side*2.4,3.8,50,.12,1.2,18,steel);
  for(let z=42;z<59;z+=3)box('deck support',-62+side*2.1,1.5,z,.28,3,.28,steel);
 }
 // Machinery, benches, shelving and partitions; keep at least 3m main aisles.
 for(let i=0;i<5;i++){
  const z=15+i*11;
  box('machine base',-34,.35,z,4,.7,3,concrete);
  box('machine body',-34,1.25,z,3.4,1.2,2.6,paint);
  box('machine panel',-32.27,1.4,z,.08,.65,1.1,dark,false);
  box('workbench',-52,.9,z,2.5,.18,1.2,steel);
  for(const s of [-1,1])box('bench leg',-52+s, .4,z,.16,.8,1,steel);
 }
 for(let row=0;row<3;row++)for(let i=0;i<3;i++){
  const x=40+row*10,z=30+i*12;
  for(const s of [-1,1])box('rack post',x+s*2.1,2,z,.2,4,1.5,steel);
  for(let y=.4;y<4;y+=1.2)box('rack shelf',x,y,z,4.3,.16,1.5,steel);
  box('pallet cargo',x, .85,z,2.7,.7,1.2,rust);
 }
 for(const off of [-1,1]){
  box('office partition',-48+off*7,1.6,-53,.22,3.2,8,brick);
  box('office desk',-48+off*10,.75,-48,2,.15,1,paint);
  box('office cabinet',-48+off*10,1,-57,1.2,2,.6,steel);
 }
 for(let i=0;i<4;i++){
  const x=43+i*5;
  const pump=MeshBuilder.CreateCylinder('pump',{height:2.5,diameter:2,tessellation:16},scene);
  pump.position.set(x,1.25,-60);pump.material=rust;pump.checkCollisions=true;shadows.addShadowCaster(pump);
  box('pipe',x,3.1,-60,.5,.5,13,steel,false);
 }
 for(let i=0;i<8;i++){box('container',90,1.3,-80+i*9,12,2.6,3,rust);}
 for(let i=0;i<5;i++){const tank=MeshBuilder.CreateCylinder('tank',{height:9,diameter:8,tessellation:24},scene);tank.position=new Vector3(-100,4.5,-65+i*15);tank.material=steel;tank.receiveShadows=true;tank.checkCollisions=true;shadows.addShadowCaster(tank);}
 for(const s of [-1,1]){box('boundary',s*174,2,0,.4,4,350,concrete);box('boundary',0,2,s*174,350,4,.4,concrete);}
 for(let i=0;i<20;i++){box('rail sleeper',-110+i*10,.15,125,2,.3,5,steel);}
 for(const z of [123.5,126.5])box('rail',-15,.4,z,210,.25,.15,steel);
 for(let i=0;i<6;i++){
  const x=-100+i*18;
  box('wagon chassis',x,.85,125,14,.5,3.2,steel);
  box('freight wagon',x,2.45,125,13.8,2.7,3.2,rust);
  for(const off of [-1,1])box('wagon bogie',x+off*4,.45,125,2.2,.6,3,steel);
 }
 // Exterior details along unused yard margins.
 for(let i=0;i<10;i++){
  const z=-110+i*22;
  box('yard lamp post',12,3,z,.18,6,.18,steel);
  box('yard lamp head',12.7,5.9,z,1.5,.22,.35,paint,false);
 }
 // Visible grass clumps: opaque tapered blades in a shared mesh, batched into thin instances.
 const grass=material('grass green',.28,.39,.13), dry=material('dry grass',.49,.43,.22);
 grass.backFaceCulling=false;dry.backFaceCulling=false;
 function makeClumps(name:string,mat:StandardMaterial,phase:number){
  const blades:Mesh[]=[];
  for(let k=0;k<9;k++){
   const h=.30+(k%4)*.11,a=k*2.399+phase;
   const blade=MeshBuilder.CreatePlane(name+' blade',{width:.055+(k%3)*.015,height:h},scene);
   blade.position.set(Math.cos(a)*.10,h*.47,Math.sin(a)*.10);
   blade.rotation.set(.20+(k%3)*.13,a,.13*Math.sin(k));blades.push(blade);
  }
  const clump=Mesh.MergeMeshes(blades,true,true);
  if(!clump)return;
  clump.name=name;clump.material=mat;clump.isPickable=false;clump.checkCollisions=false;
  const matrices:number[]=[];
  const put=(x:number,z:number,i:number)=>{
   const s=.65+(i%7)*.10;
   const matrix=Matrix.Compose(new Vector3(s,s,s),Quaternion.RotationYawPitchRoll(i*2.399,0,0),new Vector3(x+phase*.28,.025,z+phase*.37));
   matrices.push(...matrix.toArray());
  };
  // Near spawn, along the main road, and around the exterior margins. No building interiors.
  for(let i=0;i<180;i++){
   const side=i%2===0?-1:1;
   const x=side*(8+(i*13%5)*.42),z=-155+(i*17%310);
   if(Math.abs(z)<9)continue;
   put(x,z,i+phase);
  }
  for(let i=0;i<240;i++){
   const side=i%2===0?-1:1;
   put(side*(145+(i*17%22)),-160+(i*37%320),i+phase);
  }
  clump.thinInstanceSetBuffer('matrix',new Float32Array(matrices),16,true);
  clump.thinInstanceRefreshBoundingInfo(true);
 }
 makeClumps('green grass clumps',grass,0);
 makeClumps('dry grass clumps',dry,1);
 for(let i=0;i<12;i++)box('crate',-25+(i%4)*3,.8,15+Math.floor(i/4)*4,1.6,1.6,1.6,rust);
}