import {Scene, MeshBuilder, StandardMaterial, Color3, Vector3, ShadowGenerator} from '@babylonjs/core';
export function buildFactory(scene:Scene, shadows:ShadowGenerator){
 const material=(name:string,r:number,g:number,b:number)=>{const m=new StandardMaterial(name,scene);m.diffuseColor=new Color3(r,g,b);m.specularColor=new Color3(.06,.06,.06);return m};
 const concrete=material('concrete',.43,.44,.41), steel=material('steel',.24,.29,.28), rust=material('rust',.40,.23,.15), earth=material('earth',.29,.34,.25), asphalt=material('asphalt',.23,.25,.24);
 function box(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:StandardMaterial,solid=true){const o=MeshBuilder.CreateBox(name,{width:w,height:h,depth:d},scene);o.position.set(x,y,z);o.material=m;o.checkCollisions=solid;o.receiveShadows=true;if(h>0.5)shadows.addShadowCaster(o);return o;}
 box('ground',0,-.5,0,350,1,350,earth);
 box('road',0,.025,0,13,.05,344,asphalt,false);box('cross road west',-89.25,.025,0,165.5,.05,13,asphalt,false);box('cross road east',89.25,.025,0,165.5,.05,13,asphalt,false);
 function hall(name:string,x:number,z:number,w:number,d:number,h:number){
 // Keep the decorative floor above the collision ground to prevent z-fighting.
 box(name+' floor',x,-.005,z,w,.05,d,concrete,false);box(name+' roof',x,h,z,w,.4,d,steel);
 for(const side of [-1,1]){for(const offset of [-1,1])box(name+' side',x+side*w/2,h/2,z+offset*(d+6)/4,.5,h,(d-6)/2,concrete);box(name+' side lintel',x+side*w/2,(h+3.5)/2,z,.5,h-3.5,6,steel);for(const offset of [-1,1])box(name+' end',x+offset*(w+6)/4,h/2,z+side*d/2,(w-6)/2,h,.5,concrete);box(name+' lintel',x,(h+3.5)/2,z+side*d/2,6,h-3.5,.5,steel);}
 for(const side of [-1,1]){for(const offset of [-1,1]){box(name+' entry marker',x+offset*3.1,1.75,z+side*d/2,.12,3.5,.65,rust,false);box(name+' side entry marker',x+side*w/2,1.75,z+offset*3.1,.65,3.5,.12,rust,false);}}
 for(let t=-d/2+5;t<d/2;t+=10){for(const s of [-1,1])box(name+' column',x+s*(w/2-3),h/2,z+t,.6,h,.6,steel);box(name+' beam',x,h-1,z+t,w,.55,.55,steel);}
 }
 hall('production',-45,45,55,80,12);hall('warehouse',52,48,42,62,9);hall('admin',-48,-48,32,38,7);hall('maintenance',50,-50,38,48,8);
 for(let i=0;i<8;i++){box('container',90,1.3,-80+i*9,12,2.6,3,rust);}
 for(let i=0;i<5;i++){const tank=MeshBuilder.CreateCylinder('tank',{height:9,diameter:8,tessellation:24},scene);tank.position=new Vector3(-100,4.5,-65+i*15);tank.material=steel;tank.checkCollisions=true;shadows.addShadowCaster(tank);}
 for(const s of [-1,1]){box('boundary',s*174,2,0,.4,4,350,concrete);box('boundary',0,2,s*174,350,4,.4,concrete);}
 for(let i=0;i<20;i++){box('rail sleeper',-110+i*10,.15,125,2,.3,5,steel);}
 for(const z of [123.5,126.5])box('rail',-15,.4,z,210,.25,.15,steel);
 for(let i=0;i<12;i++)box('crate',-25+(i%4)*3,.8,15+Math.floor(i/4)*4,1.6,1.6,1.6,rust);
}