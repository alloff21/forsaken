import {Color3,DynamicTexture,MeshBuilder,Scene,ShadowGenerator,StandardMaterial,TransformNode} from '@babylonjs/core';
import {createTraffic,type SessionConfig} from './session';

type Traffic=ReturnType<typeof createTraffic>;
export function createPatrol(scene:Scene,shadows:ShadowGenerator){
 function fabric(name:string,color:string){
  const m=new StandardMaterial(name,scene);
  m.diffuseColor=Color3.FromHexString(color);
  m.specularColor=new Color3(.07,.07,.07);
  return m;
 }
 const boots=fabric('rubber','#20262a'),cloth=fabric('workwear','#424b50');
 const trim=fabric('reflector','#eedfc1');
 const blue=fabric('blue jacket','#368ac1'),orange=fabric('amber jacket','#d27532');
 const neutral=fabric('olive jacket','#848851');
 // Custom road shader does not sample the dynamic shadow map.
 const falloff=new DynamicTexture('boot contact',64,scene,false);
 const ctx=falloff.getContext();
 const gradient=ctx.createRadialGradient(32,32,0,32,32,32);
 gradient.addColorStop(0,'rgba(0,0,0,.62)');
 gradient.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);falloff.update();falloff.hasAlpha=true;
 const shade=fabric('patrol contact','#000000');
 shade.disableLighting=true;shade.diffuseTexture=falloff;shade.useAlphaFromDiffuseTexture=true;
 function figure(index:number){
  const root=new TransformNode('patrol '+index,scene);
  const contact=MeshBuilder.CreateGround('footprint',{width:.88,height:1.08},scene);
  contact.material=shade;contact.parent=root;contact.position.y=.012;contact.isPickable=false;
  function joint(parent:TransformNode,x:number,y:number,z=0){
   const pivot=new TransformNode('joint',scene);
   pivot.parent=parent;pivot.position.set(x,y,z);
   return pivot;
  }
  function part(parent:TransformNode,y:number,w:number,h:number,d:number,mat:StandardMaterial,z=0){
   const mesh=MeshBuilder.CreateSphere('uniform',{segments:4,diameterX:w,diameterY:h,diameterZ:d},scene);
   mesh.parent=parent;mesh.position.set(0,y,z);mesh.material=mat;
   mesh.isPickable=false;mesh.receiveShadows=true;
   shadows.addShadowCaster(mesh);
   return mesh;
  }
  const trunk=joint(root,.0,.91);
  part(trunk,.04,.39,.29,.28,cloth);
  const coat=part(trunk,.33,.47,.65,.31,neutral);
  part(trunk,.16,.43,.09,.3,boots);
  part(trunk,.46,.452,.083,.301,trim);
  part(trunk,.725,.23,.31,.25,boots);
  const helmet=part(trunk,.81,.276,.19,.31,neutral);
  part(trunk,.736,.245,.07,.15,cloth,.075);
  const limbs=[-1,1].map(side=>{
   const hip=joint(trunk,side*.102,0);
   part(hip,-.196,.19,.50,.215,cloth);
   const knee=joint(hip,0,-.415);
   part(knee,-.18,.15,.46,.173,cloth);
   part(knee,-.388,.166,.149,.303,boots,.048);
   const shoulder=joint(trunk,side*.24,.535);
   const sleeve=part(shoulder,-.13,.151,.407,.18,neutral);
   const elbow=joint(shoulder,0,-.306);
   elbow.rotation.x=-.48;
   part(elbow,-.135,.121,.34,.14,cloth);
   part(elbow,-.315,.11,.17,.126,boots);
   return {side,hip,knee,shoulder,sleeve};
  });
  root.setEnabled(false);
  return {
   root,
   dress(team:string){
    const material=team==='ct'?blue:team==='t'?orange:neutral;
    coat.material=helmet.material=material;
    for(const limb of limbs)limb.sleeve.material=material;
   },
   update(bot:Traffic['bots'][number]){
    root.setEnabled(bot.member.hp>0);
    if(!bot.member.hp)return;
    const {x,z,yaw,travel}=bot.pose;
    root.position.set(x,.05,z);
    root.rotation.y=bot.facing??yaw;
    const stride=travel*4.3+index;
    const motion=Number(bot.walking);
    trunk.position.y=.91-.032*motion*Math.sin(stride)**2;
    trunk.rotation.y=.095*motion*Math.cos(stride);
    for(const {side,hip,knee,shoulder} of limbs){
     const swing=motion*side*Math.sin(stride);
     const lift=Math.max(0,motion*side*Math.cos(stride));
     hip.rotation.x=-.4*swing-.32*lift;
     knee.rotation.x=.06+.7*lift;
     shoulder.rotation.x=.37*swing;
    }
   }
  };
 }
 // Allocate once on the first practice run. Reuse across side and mode changes.
 const actors:ReturnType<typeof figure>[]=[];
 function start(config:SessionConfig|null){
  if(config&&actors.length===0)for(let i=1;i<10;i++)actors.push(figure(i));
  const traffic=config?createTraffic(config):null;
  for(const [i,actor] of actors.entries()){
   actor.root.setEnabled(!!config);
   if(traffic){actor.dress(traffic.bots[i].member.team);actor.update(traffic.bots[i]);}
  }
  return traffic;
 }
 return {start,update(traffic:Traffic){
  for(let i=0;i<actors.length;i++)actors[i].update(traffic.bots[i]);
 }};
}
