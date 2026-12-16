import {Scene,Mesh,MeshBuilder,Material,PBRMaterial,StandardMaterial,Color3,Vector3,Quaternion,ShadowGenerator,DynamicTexture,Texture} from '@babylonjs/core';
type B=(name:string,x:number,y:number,z:number,w:number,h:number,d:number,m:Material,solid?:boolean)=>Mesh;
export function industrialProps(scene:Scene,shadows:ShadowGenerator,box:B,metal:Material,rust:Material,rail:Material,concrete:Material){
 const colors=[[.42,.12,.08],[.10,.23,.39],[.15,.30,.18],[.57,.43,.12],[.45,.46,.43],[.38,.22,.11]];
 const palette=colors.map((c,i)=>{const m=new PBRMaterial('faded transport paint '+i,scene);m.albedoColor=new Color3(...c as [number,number,number]);m.metallic=.35;m.roughness=.76;
 if(rust instanceof PBRMaterial){m.albedoTexture=rust.albedoTexture;m.bumpTexture=rust.bumpTexture;}return m;});
 const dark=new StandardMaterial('chassis steel',scene);dark.diffuseColor=new Color3(.13,.14,.13);dark.specularColor=new Color3(.18,.18,.18);
 const yellow=new StandardMaterial('industrial safety yellow',scene);yellow.diffuseColor=new Color3(.72,.49,.09);
 const wood=new StandardMaterial('aged pallet timber',scene);wood.diffuseColor=new Color3(.28,.20,.13);
 const lamp=new StandardMaterial('lamp glass',scene);lamp.diffuseColor=new Color3(.83,.78,.62);lamp.emissiveColor=new Color3(.68,.57,.37);
 function cyl(name:string,x:number,y:number,z:number,d:number,h:number,m:Material,axis='y'){
  const o=MeshBuilder.CreateCylinder(name,{diameter:d,height:h,tessellation:12},scene);o.position.set(x,y,z);o.material=m;o.isPickable=false;
  if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;return o;
 }
 function batch(name:string,parts:Mesh[]){
  const groups=new Map<Material,Mesh[]>();for(const p of parts){if(!p.material)continue;const a=groups.get(p.material)??[];a.push(p);groups.set(p.material,a);}
  for(const [m,a] of groups){const out=Mesh.MergeMeshes(a,true,true);if(out){out.name=name;out.material=m;out.checkCollisions=false;out.isPickable=false;out.receiveShadows=true;}}
 }
 function label(text:string,x:number,y:number,z:number,w:number,h:number,rot=0){
  const t=new DynamicTexture('transport stencil '+text,{width:512,height:128},scene,true,Texture.TRILINEAR_SAMPLINGMODE);const c=t.getContext();c.clearRect(0,0,512,128);c.fillStyle='#ded9c8';c.font='bold 54px monospace';c.fillText(text,15,68);c.font='24px monospace';c.fillText('MAX GROSS / TARE',15,108);t.update(false);t.hasAlpha=true;
  const m=new StandardMaterial('stencil '+text,scene);m.diffuseTexture=t;m.useAlphaFromDiffuseTexture=true;m.specularColor=Color3.Black();m.backFaceCulling=false;
  const p=MeshBuilder.CreatePlane('transport lettering',{width:w,height:h},scene);p.position.set(x,y,z);p.rotation.y=rot;p.material=m;p.isPickable=false;
 }
 function container(x:number,z:number,i:number,length=12.19,y=0){
  const h=2.59,d=2.44,m=palette[i%6],a:Mesh[]=[];
  const doorX=x+length/2;
  const hull=box('container shell',x,y+h/2,z,length-.07,h-.12,d-.10,m,true);
  const b=(n:string,xx:number,yy:number,zz:number,w:number,hh:number,dd:number,mat:Material=m)=>a.push(box(n,xx,yy,zz,w,hh,dd,mat,false));
  for(const s of [-1,1]){
   for(let xx=-length/2+.24;xx<length/2-.16;xx+=.28)b('corrugated side',x+xx,y+h/2,z+s*(d/2-.016),.10,h-.29,.075);
   for(const yy of [.10,h-.10])b('side frame',x,y+yy,z+s*d/2,length,.17,.13,metal);
   for(const end of [-1,1]){b('corner post',x+end*(length/2-.08),y+h/2,z+s*(d/2-.08),.16,h,.16,metal);for(const yy of [.10,h-.10])b('corner casting',x+end*(length/2-.08),y+yy,z+s*(d/2-.08),.22,.20,.22,metal);}
   b('door leaf',doorX+.015,y+h/2,z+s*.60,.09,h-.27,1.14);
   // Compression gasket and raised door perimeter. Real lock gear is mounted outboard of the panel.
   for(const zz of [s*.045,s*1.16])b('door seal',doorX+.066,y+h/2,z+zz,.026,h-.22,.028,dark);
   for(const yy of [.14,h-.14])b('door end seal',doorX+.066,y+yy,z+s*.60,.026,.028,1.11,dark);
   for(const off of [-.29,.29]){
    const zz=z+s*.60+off,rx=doorX+.133;
    a.push(cyl('galvanized locking tube',rx,y+h/2,zz,.034,h-.24,metal));
    for(const yy of [.32,1.32,h-.32]){
     b('guide mounting plate',doorX+.080,y+yy,zz,.045,.112,.14,metal);
     a.push(cyl('locking tube guide collar',rx,y+yy,zz,.064,.071,metal));
     for(const v of [-1,1])a.push(cyl('guide bolt',doorX+.110,y+yy,zz+v*.049,.017,.024,dark,'x'));
    }
    for(const yy of [.115,h-.115]){
     b('forged cam keeper base',doorX+.096,y+yy,zz,.105,.105,.145,metal);
     b('keeper jaw',doorX+.164,y+yy,zz-.052,.060,.095,.045,metal);
     const cam=box('offset locking cam',rx+.020,y+yy,zz+.032,.078,.073,.093,dark,false);cam.rotation.x=.30;a.push(cam);
    }
    const hy=y+.87,dir=off<0?1:-1;
    a.push(cyl('lever hub',rx,hy,zz,.075,.09,metal));
    const lever=box('forged horizontal handle',doorX+.165,hy,zz+dir*.145,.047,.045,.29,metal,false);lever.rotation.x=dir*.045;a.push(lever);
    b('handle retainer backing',doorX+.080,hy,zz+dir*.267,.045,.12,.08,metal);
    b('handle retainer catch',doorX+.188,hy,zz+dir*.267,.075,.085,.050,dark);
    a.push(cyl('retainer pivot',doorX+.207,hy+.026,zz+dir*.267,.023,.032,metal,'x'));
   }
   for(const yy of [.35,1.04,1.75,2.24]){
    b('hinge blade',doorX+.083,y+yy,z+s*1.075,.055,.11,.21,metal);
    a.push(cyl('hinge knuckle',doorX+.123,y+yy,z+s*1.17,.085,.19,metal),cyl('hinge pin',doorX+.123,y+yy,z+s*1.17,.038,.23,dark));
   }
  }
  for(let zz=-.95;zz<1;zz+=.24)b('closed end rib',x-length/2,y+h/2,z+zz,.07,h-.26,.10);
  b('roof rim',x,y+h-.025,z,length,.07,d,metal);
  batch('container hardware '+i,a);label('FSKU '+String(410020+i*137),x,y+1.66,z+d/2+.03,3.8,.72,Math.PI);
  label('FS '+String(410020+i*137),x+length/2+.13,y+1.85,z+.55,.85,.30,-Math.PI/2);
  return hull;
 }
 function wagon(x:number,z:number,i:number){
  const a:Mesh[]=[],m=palette[(i+2)%6],w=13.8,d=3.12,base=1.53;
  const b=(n:string,xx:number,yy:number,zz:number,ww:number,hh:number,dd:number,mat:Material=m)=>a.push(box(n,xx,yy,zz,ww,hh,dd,mat,false));
  box('wagon solid body',x,base+1.34,z,w,2.68,d,m,true);
  box('wagon underframe',x,base-.17,z,w+.3,.34,d-.12,dark,true);
  b('roof center',x,base+2.74,z,w+.12,.14,d-.28,metal);
  for(const s of [-1,1]){
   b('roof shoulder',x,base+2.65,z+s*(d/2-.11),w+.08,.16,.30,metal);
   for(let t=-6.55;t<6.7;t+=1.05)b('wagon upright rib',x+t,base+1.32,z+s*(d/2+.02),.085,2.60,.10,metal);
   b('sliding door',x,base+1.32,z+s*(d/2+.08),3.4,2.45,.12,m);
   for(let yy=.25;yy<2.5;yy+=.28)b('door horizontal rib',x,base+yy,z+s*(d/2+.16),3.30,.06,.05,metal);
   for(const yy of [.14,2.61])b('door slide track',x+.6,base+yy,z+s*(d/2+.18),5.2,.09,.13,dark);
   b('door handle',x+1.1,base+1.12,z+s*(d/2+.23),.10,.35,.08,metal);
   for(let yy=.40;yy<2.5;yy+=.35)b('end ladder rung',x+6.40,base+yy,z+s*(d/2+.12),.36,.045,.10,metal);
  }
  // Existing track spacing is 3m. Keep wheel treads centered over these rails.
  for(const bogie of [-4.3,4.3]){
   b('bogie bolster',x+bogie,.99,z,2.9,.26,2.9,dark);
   for(const off of [-.92,.92]){
    const xx=x+bogie+off;a.push(cyl('wheel axle',xx,.98,z,.15,3.2,dark,'z'));
    for(const s of [-1,1]){
     const zz=z+s*1.50;
     a.push(cyl('wheel tread',xx,.98,zz,.91,.20,rail,'z'),cyl('wheel flange',xx,.98,zz-s*.10,.99,.065,dark,'z'),cyl('wheel hub',xx,.98,zz+s*.13,.26,.18,metal,'z'));
     b('axle bearing',xx,.98,zz+s*.17,.32,.28,.16,dark);
    }
   }
   for(const s of [-1,1]){
    b('bogie side frame',x+bogie,1.10,z+s*1.48,2.75,.22,.18,dark);
    for(const off of [-.30,.30]){a.push(cyl('suspension core',x+bogie+off,1.23,z+s*1.43,.23,.38,dark));for(let k=0;k<5;k++){const spring=MeshBuilder.CreateTorus('coil suspension',{diameter:.27,thickness:.045,tessellation:12},scene);spring.position.set(x+bogie+off,1.08+k*.067,z+s*1.43);spring.material=metal;a.push(spring);}}
   }
  }
  for(const s of [-1,1]){b('coupler shank',x+s*7.18,1.35,z,.70,.22,.25,dark);b('coupler head',x+s*7.55,1.35,z,.28,.28,.42,metal);for(const zz of [-1.02,1.02]){a.push(cyl('buffer shaft',x+s*7.05,1.38,z+zz,.18,.40,dark,'x'),cyl('buffer plate',x+s*7.28,1.38,z+zz,.36,.10,metal,'x'));}}
  batch('wagon details '+i,a);label('FR '+String(527864+i*207),x-3.8,base+1.70,z+d/2+.08,2.4,.48,Math.PI);
 }
 function interior(){
  // First functional pass: overhead cranes, pendants, pallet racks, shop tools, floor safety stripes. Preserve center entrances and mezzanine route.
  const a:Mesh[]=[];const b=(n:string,x:number,y:number,z:number,w:number,h:number,d:number,m:Material)=>a.push(box(n,x,y,z,w,h,d,m,false));
  for(const z of [22,62]){b('production crane girder',-45,9.3,z,47,.80,.85,yellow);b('production crane trolley',-35,9.85,z,2.0,.38,1.4,dark);b('production hoist cable',-35,7.8,z,.055,2.9,.055,dark);b('production hoist block',-35,6.25,z,.55,.42,.55,yellow);}
  for(const [cx,cz,w,d,h] of [[-45,45,55,80,12],[52,48,42,62,9],[50,-50,38,48,8],[-48,-48,32,38,7]]){
   for(let z=cz-d/2+9;z<cz+d/2-5;z+=12){
    for(const s of [-1,1]){
     b('interior conduit',cx+s*(w/2-1),h-2,z,.17,.17,12,metal);
     const xx=cx+s*w*.22;b('lamp drop',xx,h-1.6,z,.055,1.2,.055,dark);
     a.push(cyl('pendant shade',xx,h-2.25,z,.70,.26,dark),cyl('pendant lens',xx,h-2.41,z,.53,.06,lamp));
     b('floor safety line',cx+s*4.0,.027,z,.10,.009,9,yellow);
    }
   }
  }
  // Open lattice roof trusses with diagonal bracing, rather than a solid beam silhouette.
  function member(p:Vector3,q:Vector3,r:number,mat:Material){
   const delta=q.subtract(p),o=MeshBuilder.CreateCylinder('truss diagonal',{diameter:r,height:delta.length(),tessellation:6},scene);
   o.position.copyFrom(p.add(q).scale(.5));const dir=delta.normalize(),axis=Vector3.Cross(Vector3.Up(),dir);o.rotationQuaternion=axis.lengthSquared()<1e-8?Quaternion.RotationAxis(Vector3.Right(),dir.y<0?Math.PI:0):Quaternion.RotationAxis(axis.normalize(),Math.acos(Math.max(-1,Math.min(1,dir.y))));o.material=mat;a.push(o);
  }
  for(const [cx,cz,w,d,h] of [[-45,45,55,80,12],[52,48,42,62,9],[50,-50,38,48,8]]){
   for(let z=cz-d/2+8;z<cz+d/2-5;z+=12){
    const span=w-5,n=8,left=cx-span/2,lo=h-2.0,hi=h-.43;
    for(let i=0;i<n;i++){const x0=left+i*span/n,x1=left+(i+1)*span/n;
     member(new Vector3(x0,lo,z),new Vector3(x1,lo,z),.14,metal);
     member(new Vector3(x0,hi,z),new Vector3(x1,hi,z),.14,metal);
     member(new Vector3(x0,i%2?hi:lo,z),new Vector3(x1,i%2?lo:hi,z),.12,metal);
     member(new Vector3(x0,lo,z),new Vector3(x0,hi,z),.095,metal);
    }
   }
  }
  for(const z of [22,62]){
   const curve=[];for(let i=0;i<=24;i++){const t=i/24*Math.PI*1.65;curve.push(new Vector3(-35+Math.sin(t)*.24,5.91-Math.cos(t)*.24,z));}
   const hook=MeshBuilder.CreateTube('forged crane hook',{path:curve,radius:.055,tessellation:10},scene);hook.material=metal;a.push(hook);
  }
  // Solid additional equipment placed away from the established access routes.
  for(let i=0;i<4;i++){const z=22+i*12;box('production switch cabinet',-67,1.05,z,1.25,2.1,.65,metal,true);b('cabinet face',-66.34,1.1,z,.045,1.65,.53,dark);}
  for(let i=0;i<4;i++){const z=24+i*12;for(let sl=0;sl<5;sl++)b('warehouse pallet plank',33+(sl-2)*.22,.10,z,.18,.10,1.1,wood);box('warehouse cargo stack',33,.65,z,1.0,1.0,1.05,wood,true);}
  for(let i=0;i<3;i++){const z=-68+i*8;box('service bench',34,.91,z,1.7,.16,1.1,metal,true);for(const s of [-1,1])b('service bench leg',34+s*.65,.40,z,.10,.8,.85,dark);box('service tool cabinet',36,.72,z,.75,1.44,.65,palette[0],true);for(let j=0;j<4;j++)b('drawer handle',36,.32+j*.29,z+.35,.43,.055,.07,metal);}
  for(let i=0;i<3;i++){const x=-57+i*7;box('admin filing cabinet',x,.95,-63,.7,1.9,.65,palette[4],true);for(let j=0;j<4;j++)b('filing handle',x,.35+j*.40,-62.64,.32,.05,.07,dark);}
  batch('interior fixtures',a);
 }
 return {container,wagon,interior};
}
