import {Scene, MeshBuilder, StandardMaterial, Material, PBRMaterial, Color3, Vector3, ShadowGenerator, VertexBuffer} from '@babylonjs/core';
import {addInteriorModels} from './interiorModels';
import {industrialProps} from './industrialProps';
import {clayMaterial} from './debris';
import {addTurf} from './turf';
import {buildArtPilot,landscapeMaterial} from './artPilot';
import {addGrass} from './grass';
import {surface} from './materials';
export function buildFactory(scene:Scene, shadows:ShadowGenerator){
 const material=(name:string,r:number,g:number,b:number)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=new Color3(r,g,b);m.specularColor=new Color3(.06,.06,.06);return m};
 const brick=surface(scene,'brick',new Color3(.36,.25,.20)), paint=surface(scene,'paint',new Color3(.32,.42,.38)), dark=material('dark metal',.12,.15,.15);
 const concrete=surface(scene,'concrete',new Color3(.43,.44,.41)), steel=surface(scene,'steel',new Color3(.24,.29,.28)), rust=surface(scene,'rust',new Color3(.40,.23,.15)), earth=surface(scene,'earth',new Color3(.29,.34,.25)), asphalt=surface(scene,'asphalt',new Color3(.23,.25,.24));
 const landscape=landscapeMaterial(scene);
 const sheet=surface(scene,'sheet',new Color3(.4,.4,.4)), pipe=surface(scene,'pipe',new Color3(.3,.3,.3)), rail=surface(scene,'rail',new Color3(.3,.3,.3));
 function box(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:Material,solid=true){const o=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);// Tile each face in local meters instead of stretching one image over a whole building.
 const pos=o.getVerticesData(VertexBuffer.PositionKind), normals=o.getVerticesData(VertexBuffer.NormalKind), uv=o.getVerticesData(VertexBuffer.UVKind);
 if(pos&&normals&&uv&&m instanceof PBRMaterial){const scale=m===brick?2:m===paint?1:m===asphalt?30:m===earth?6:m===steel?.9:m===sheet?2:m===pipe?1:m===rail?.8:3;for(let i=0;i<pos.length/3;i++){const j=i*3,k=i*2;const nx=Math.abs(normals[j]),ny=Math.abs(normals[j+1]);uv[k]=(nx>.5?pos[j+2]:pos[j])/scale;uv[k+1]=(ny>.5?pos[j+2]:pos[j+1])/scale;if(m===earth&&ny>.5){uv[k]=(pos[j]+x)/scale;uv[k+1]=(pos[j+2]+z)/scale;}}o.setVerticesData(VertexBuffer.UVKind,uv);}
 o.position.set(x,y,z);o.material=(m===earth||m===asphalt)?landscape:m;o.checkCollisions=solid;o.receiveShadows=true;if(m!==earth&&solid&&h>0.5)shadows.addShadowCaster(o);return o;}
 // Ground tiles surround a genuine excavation, with no overlapping top faces.
 box('ground west',-142.5,-.5,0,65,1,350,earth);
 // Split the original flat ground around the pilot, leaving its collision foundation intact.
 box('ground east south',52.5,-.5,-87.5,245,1,175,earth);
 box('ground east north',52.5,-.5,102.5,245,1,145,earth);
 box('ground east left',-50.5,-.5,15,39,1,30,earth);
 box('ground east right',87,-.5,15,176,1,30,earth);
 box('ground pilot foundation',-20,-.5,15,22,1,30,earth).isVisible=false;
 box('ground pilot hall substrate',-24.25,-.5,17.5,13.5,1,25,earth,false);
 box('ground pilot road side',-5,-.5,15,8,1,30,earth);
 const clay=clayMaterial(scene);
 buildArtPilot(scene,shadows,concrete,brick,rust,sheet,clay,landscape);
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
 box('service pipe',-79,-1,-138,15,.35,.35,pipe,false);

 box('road',0,.025,0,13,.05,344,asphalt,false);box('cross road west',-89.25,.025,0,165.5,.05,13,asphalt,false);box('cross road east',89.25,.025,0,165.5,.05,13,asphalt,false);
 function hall(name:string,x:number,z:number,w:number,d:number,h:number){
 // Keep the decorative floor above the collision ground to prevent z-fighting.
 box(name+' floor',x,-.005,z,w,.05,d,concrete,false);box(name+' roof',x,h,z,w,.4,d,sheet);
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
 // Facade geometry: projecting pilasters, recessed window frames, plinths and roof profiles.
 function facade(name:string,x:number,z:number,w:number,d:number,h:number){
  for(const s of [-1,1]){
   const wx=x+s*w/2;
   for(const off of [-1,1]){
    const center=z+off*(d+6)/4, len=(d-6)/2;
    box(name+' plinth',wx+s*.36,.48,center,.26,.96,len,brick);
    box(name+' cornice',wx+s*.37,h-.28,center,.52,.36,len,concrete,false);
   }
   for(let t=-d/2+1;t<d/2;t+=8){
    if(Math.abs(t)<4.4)continue;
    // Keep pilasters away from window centers and preserve door opening.
    const windows=Array.from({length:Math.ceil(d/8)},(_,i)=>-d/2+5+i*8).filter(v=>v<d/2-3&&Math.abs(v)>=5);
    if(windows.some(v=>Math.abs(t-v)<2.4))continue;
    box(name+' exterior pilaster',wx+s*.43,h/2,z+t,.86,h,.72,concrete);
   }
   for(let t=-d/2+5;t<d/2-3;t+=8){
    if(Math.abs(t)<5)continue;
    const cy=h*.68;
    box(name+' window head',wx+s*.35,cy+1.18,z+t,.34,.23,4.35,concrete,false);
    box(name+' deep sill',wx+s*.45,cy-1.18,z+t,.65,.24,4.35,concrete,false);
    for(const v of [-1,1])box(name+' window jamb',wx+s*.32,cy,z+t+v*2.03,.30,2.45,.23,brick,false);
    box(name+' window mullion',wx,cy,z+t,.12,2.1,.10,steel,true);
    box(name+' window transom',wx,cy,z+t,.12,.10,3.8,steel,true);
   }
   // Canopies above doors are outside the clear passage.
   box(name+' side canopy',wx+s*1.35,3.85,z,2.65,.22,7.3,sheet,true);
   for(const v of [-1,1])box(name+' side portal column',wx+s*.45,1.85,z+v*3.48,.65,3.7,.58,steel,true);
   const ez=z+s*d/2;
   for(const off of [-1,1]){
    const cx=x+off*(w+6)/4,len=(w-6)/2;
    box(name+' end plinth',cx,.48,ez+s*.36,len,.96,.26,brick);
    box(name+' end cornice',cx,h-.28,ez+s*.37,len,.36,.52,concrete,false);
    for(let t=4.5;t<w/2-1;t+=7)box(name+' end buttress',x+off*t,h*.46,ez+s*.45,.68,h*.92,.9,concrete,true);
   }
   box(name+' entrance canopy',x,3.85,ez+s*1.45,7.5,.22,2.8,sheet,true);
   for(const v of [-1,1])box(name+' entrance frame',x+v*3.47,1.85,ez+s*.42,.60,3.7,.65,steel,true);
   box(name+' parapet side',wx,h+.65,z,.35,.95,d,brick,true);
   box(name+' parapet end',x,h+.65,ez,w,.95,.35,brick,true);
  }
  // Distinct rooftop equipment and silhouettes.
  if(name==='production'){
   for(let i=0;i<3;i++){
    const zz=z-d*.28+i*d*.27;
    box(name+' monitor roof',x,h+1.35,zz,w*.55,2.3,4.4,sheet);
    box(name+' monitor cap',x,h+2.6,zz,w*.58,.22,5.1,sheet);
   }
  }else if(name==='warehouse'){
   for(let i=0;i<3;i++)box(name+' roof vent',x-w*.25+i*w*.25,h+.8,z,2.8,1.4,2.8,pipe);
  }else{
   box(name+' rooftop service block',x+w*.21,h+1.4,z-d*.20,w*.28,2.5,d*.24,brick);
   box(name+' service roof',x+w*.21,h+2.75,z-d*.20,w*.32,.24,d*.28,sheet);
  }
 }
 facade('production',-45,45,55,80,12);facade('warehouse',52,48,42,62,9);
 facade('admin',-48,-48,32,38,7);facade('maintenance',50,-50,38,48,8);
 // Accessible mezzanine: a continuous collision ramp, visible stair treads and guardrails.
 const rampLength=12, rise=3.2, rampAngle=Math.atan2(rise,rampLength);
 const ramp=box('mezzanine ramp',-62,rise/2-.16,35,3.2,.25,Math.hypot(rampLength,rise),steel);
 ramp.rotation.x=-rampAngle; ramp.computeWorldMatrix(true);
 for(let i=0;i<16;i++){
  const t=(i+.5)/16;
  box('stair tread',-62,t*rise-.035,29+t*rampLength,3.15,.08,rampLength/16,sheet,false);
 }
 box('mezzanine deck',-62,3.05,50,5,.3,18,sheet);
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
  box('workbench',-52,.9,z,2.5,.18,1.2,sheet);
  for(const s of [-1,1])box('bench leg',-52+s, .4,z,.16,.8,1,steel);
 }
 for(let row=0;row<3;row++)for(let i=0;i<3;i++){
  const x=40+row*10,z=30+i*12;
  for(const s of [-1,1])box('rack post',x+s*2.1,2,z,.2,4,1.5,steel);
  for(let y=.4;y<4;y+=1.2)box('rack shelf',x,y,z,4.3,.16,1.5,sheet);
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
  pump.position.set(x,1.25,-60);pump.material=pipe;pump.checkCollisions=true;shadows.addShadowCaster(pump);
  box('pipe',x,3.1,-60, .5,.5,13,pipe,false);
 }
 const props=industrialProps(scene,shadows,box,steel,rust,rail,concrete);
 for(let i=0;i<8;i++)props.container(90,-80+i*9,i,i%3===0?6.06:12.19);
 props.interior();
 void addInteriorModels(scene,shadows);
 for(let i=0;i<5;i++){const tank=MeshBuilder.CreateCylinder('tank',{height:9,diameter:8,tessellation:24},scene);tank.position=new Vector3(-100,4.5,-65+i*15);tank.material=sheet;tank.receiveShadows=true;tank.checkCollisions=true;shadows.addShadowCaster(tank);}
 for(const s of [-1,1]){box('boundary',s*174,2,0,.4,4,350,concrete);box('boundary',0,2,s*174,350,4,.4,concrete);}
 for(let i=0;i<140;i++){box('rail sleeper',-119+i*1.5,.15,125,.26,.3,4.1,concrete,false);}
 for(const z of [123.5,126.5])box('rail',-15,.4,z,210,.25,.15,rail);
 for(let i=0;i<6;i++)props.wagon(-100+i*18,125,i);
 // Exterior details along unused yard margins.
 for(let i=0;i<10;i++){
  const z=-110+i*22;
  box('yard lamp post',12,3,z,.18,6,.18,steel);
  box('yard lamp head',12.7,5.9,z,1.5,.22,.35,paint,false);
 }
 // Weathered rubble around building margins; kept away from entrances and roads.
 let seed=8421;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(const [cx,cz,rx,rz] of [[-45,45,27.5,40],[52,48,21,31],[-48,-48,16,19],[50,-50,19,24]]){
  for(let i=0;i<24;i++){
   const s=i%2===0?-1:1, z=cz+(rand()-.5)*(rz*2-2);
   if(Math.abs(z-cz)<5)continue;
   const x=cx+s*(rx+1+rand()*1.7),size=.10+rand()*.28;
   const rubble=box('facade rubble',x,size*.28,z,size,size*.55,size*(.7+rand()),i%3===0?clay:concrete,false);
   rubble.rotation.y=rand()*6.28;rubble.rotation.z=(rand()-.5)*.4;rubble.isPickable=false;
  }
 }
 addGrass(scene);
 addTurf(scene);
 for(let i=0;i<12;i++)box('crate',-25+(i%4)*3,.8,15+Math.floor(i/4)*4,1.6,1.6,1.6,rust);
}