import {MeshBuilder,StandardMaterial,Color3,type Scene,type Vector3} from '@babylonjs/core';
import {Inventory,kits as classic} from './equipment';
import {orders,radial,type Point} from './orders';
import {callsigns,type createTraffic,type SessionConfig} from './session';
type Traffic=ReturnType<typeof createTraffic>;
const byId=(id:string)=>document.getElementById(id)!;
const stations=[[3,-44],[-3,44],[5,4],[-44,45],[52,48],[-48,-48],[50,-50]];
export function controls(scene:Scene,kits=classic){
 const slots=Math.min(6,kits.length);
 const panel=byId('overlay'),heading=byId('heading'),hint=byId('hint'),items=byId('items');
 const map=byId('plan') as HTMLCanvasElement;
 const ctx=map.getContext('2d')!;
 const supply=byId('supply'),info=byId('loadout'),message=byId('message');
 const marker={x:0,z:0};
 let recipient=0,serial=0;
 function groups(){
  const allies=traffic?.bots.filter(b=>b.member.team===traffic?.players[0].team)??[];
  const result=[{title:'Отряд',members:allies}];
  if(allies.length>2)for(const [i,title] of ['Альфа','Бета'].entries())result.push({title,members:allies.slice(i*2,i*2+2)});
  for(const b of allies)result.push({title:callsigns[b.index],members:[b]});
  return result;
 }
 const radio=new Audio();
 const enabled=byId('radio') as HTMLInputElement;
 function voice(kind:number){
  if(!enabled.checked)return;
  radio.src='./radio/'+kind+'.wav';
  radio.volume=.47;radio.playbackRate=.95+recipient*.022;
  void radio.play().catch(()=>{ /* The order is also shown in the HUD. */ });
 }
 let mode='',group=0,cursor=0,dx=0,dz=0,marked=false,zoom=false,health=true;
 let config:SessionConfig|null=null,traffic:Traffic|null=null,inv=new Inventory(kits);
 let remaining=0,station=-1,used=new Set<number>(),lastMap=0;
 const boxes:ReturnType<typeof MeshBuilder.CreateBox>[]=[];
 const white=new StandardMaterial('aid sign',scene),green=new StandardMaterial('first aid',scene);
 green.diffuseColor=Color3.FromHexString('#157763');white.emissiveColor=Color3.White();
 for(const [x,z] of stations){
  const box=MeshBuilder.CreateBox('aid',{width:.7,height:.46,depth:.48},scene);
  box.position.set(x,.26,z);box.material=green;box.isPickable=false;
  for(const [w,h,d] of [[.45,.1,.49],[.1,.35,.49],[.45,.47,.1],[.1,.47,.32]]){
   const patch=MeshBuilder.CreateBox('aid sign',{width:w,height:h,depth:d},scene);
   patch.parent=box;patch.material=white;patch.isPickable=false;
  }
  boxes.push(box);box.setEnabled(false);
 }
 function say(text:string){message.textContent=text;message.hidden=false;remaining=2;}
 function close(){mode='';panel.hidden=true;zoom=false;}
 function hide(){radio.pause();close();supply.hidden=info.hidden=message.hidden=true;remaining=0;}
 function reset(c:SessionConfig|null,t:Traffic|null){
  recipient=serial=0;health=!!t;config=c;traffic=t;inv=new Inventory(kits);group=cursor=0;marked=false;station=-1;used.clear();hide();
  boxes.forEach(b=>b.setEnabled(!!t));
  return inv;
 }
 function row(text:string,selected=false){
  const el=document.createElement('div');el.textContent=text;
  if(selected)el.className='chosen';
  items.append(el);
 }
 function draw(){
  items.replaceChildren();items.className=mode;map.hidden=mode!=='map';panel.hidden=false;
  if(mode==='bag'){
   heading.textContent=kits.length===5?'Оружие':'Экипировка   /   '+['Янтарь','Лёд','Спектр'][group];
   hint.textContent=kits.length===5?'↑ ↓ выбор · 1–5 или Enter взять · B закрыть':'← → серия   ·   ↑ ↓ выбор   ·   1–6 или Enter взять   ·   B закрыть';
   kits.slice(6*group,6*group+6).forEach((kit,i)=>{
    row((i+1)+'   '+kit.name+'   ·   '+kit.capacity+' ед.   ·   '+kit.range+' м   ·   '+kit.charge.toFixed(1)+' с',i===cursor);
   });
  }
  if(mode==='order'){
   const target=groups()[recipient];
   heading.textContent='←  '+target.title+'  →';
   if(target.members.length>1)heading.textContent+=' · '+target.members.filter(b=>b.member.hp).length;
   hint.textContent='← → адресат · мышь и отпускание V или 1–5 · 5 отменяет';
   orders.forEach((s,i)=>row((i+1)+'  '+s,i===cursor));
  }
  if(mode==='board'&&traffic){
   heading.textContent='Участники   /   Очки';
   hint.textContent='Отпустите Tab, чтобы вернуться';
   const list=traffic.players.map((p,i)=>({p,i})).sort((a,b)=>b.p.score-a.p.score);
   for(const {p,i} of list){const b=traffic.bots[i-1];row(callsigns[i]+'   ·   '+(config?.mode==='team'?p.team.toUpperCase()+'   ·   ':'')+
    (p.hp?p.hp+' HP':'выбыл')+'   /   '+p.score+(b&&p.hp&&p.team===traffic.players[0].team?' · '+(i<=2?'А':'Б')+' · '+orders[(b.order??traffic.order).kind]+' · '+b.state:''),!i);}
  }
  if(mode==='map'){
   heading.textContent='Завод   /   350 м';
   hint.textContent='Мышь и ЛКМ — метка   ·   M закрыть   ·   Бирюзовый — союзники   ·   + аптечка';
   lastMap=0;
  }
 }
 function order(kind:number,body:Point){
  close();
  if(!traffic||kind<0||kind>4)return;
  if(kind===3&&!marked){say('Сначала поставьте метку на карте M');return;}
  const {x,z}=kind===3?marker:body;
  const {members,title}=groups()[recipient];
  if(!members.some(b=>b.member.hp)){say('Нет доступных союзников');return;}
  const command={kind,point:{x,z},serial:++serial};
  if(!recipient)traffic.order=command;
  for(const b of members)b.order=recipient?command:null;
  say(title+' · '+orders[kind]);voice(kind);
 }
 function select(index:number){
  inv.select(index);close();say('Экипировка · '+inv.kit.name);
 }
 function key(code:string,down:boolean,body:Point){
  if(!down){
   if(code==='KeyV'&&mode==='order')order(cursor,body);
   if(code==='Tab'&&mode==='board')close();
   return;
  }
  if(code==='KeyM'||(code==='Tab'&&traffic)){
   const next=code==='KeyM'?'map':'board';
   if(mode===next){close();return;}
   mode=next;dx=body.x;dz=body.z;draw();return;
  }
  if(!traffic||!health)return;
  if(code==='KeyV'&&config?.mode==='team'){
   if(groups().length===1){say('В составе нет союзников');return;}
   mode='order';cursor=-1;dx=dz=0;draw();return;
  }
  if(code==='KeyB'){
   if(mode==='bag'){close();return;}
   mode='bag';group=inv.kit.group;cursor=inv.kit.shape;draw();return;
  }
  const digit=code.startsWith('Digit')?Number(code.slice(-1))-1:-1;
  if(mode==='order'&&(code==='ArrowLeft'||code==='ArrowRight')){
   const n=groups().length;recipient=(recipient+(code==='ArrowLeft'?n-1:1))%n;draw();return;
  }
  if(mode==='order'&&digit>=0&&digit<5){order(digit,body);return;}
  if(mode==='bag'){
   if(kits.length>6&&(code==='ArrowLeft'||code==='ArrowRight'))group=(group+(code==='ArrowLeft'?2:1))%3;
   if(code==='ArrowUp'||code==='ArrowDown')cursor=(cursor+(code==='ArrowUp'?-1:1)+slots)%slots;
   if(code==='Enter'||(digit>=0&&digit<slots)){select(group*6+(digit>=0?digit:cursor));return;}
   draw();return;
  }
  if(mode)return;
  if(digit>=0&&digit<slots)select(inv.kit.group*6+digit);
  if(code==='KeyR')inv.reload();
  if(code==='KeyF'&&station>=0&&!used.has(station)){
   const me=traffic.players[0];
   if(me.hp===100){say('Здоровье полное');return;}
   if(!me.hp)return;
   me.hp=Math.min(100,me.hp+40);
   used.add(station);boxes[station].setEnabled(false);say('Аптечка · '+me.hp+' HP');
  }
 }
 function mouse(x:number,y:number){
  if(mode==='order'){
   dx+=x;dz+=y;const k=radial(dx,dz);
   if(k!==cursor){cursor=k;draw();}
  }
  if(mode==='map'){
   dx=Math.max(-172,Math.min(172,dx+x*350/map.clientWidth));
   dz=Math.max(-172,Math.min(172,dz-y*350/map.clientHeight));lastMap=0;
  }
  return !!mode;
 }
 function click(button:number,down:boolean){
  if(button===2)zoom=down&&!mode;
  if(mode==='map'&&button===0&&down){
   if(dx>=-110&&dx<=-70&&dz>=-140&&dz<=-125){dx=-81;dz=-132.5;}
   if(dx>=-65&&dx<=-59&&dz>=29&&dz<=59){dx=-62;dz=49;}
   marker.x=dx;marker.z=dz;marked=true;close();say('Метка установлена · V + 4 направить отряд');
  }
 }
 function paint(body:Point,yaw:number){
  const c=ctx;c.setTransform(2,0,0,-2,350,350);
  c.fillStyle='#192628';c.fillRect(-175,-175,350,350);
  c.fillStyle='#243436';
  for(let n=-175;n<=175;n+=25){c.fillRect(n,-175,.5,350);c.fillRect(-175,n,350,.5);}
  c.fillStyle='#425154';c.fillRect(-175,-6.5,350,13);c.fillRect(-6.5,-175,13,350);
  for(const [x,z,w,d] of [[-45,45,55,80],[52,48,42,62],[-48,-48,32,38],[50,-50,38,48],[-90,-132,40,15]]){
   c.fillStyle='#657777';c.fillRect(x-w/2,z-d/2,w,d);
  }
  c.save();c.scale(1,-1);c.textAlign='center';c.font='bold 6px monospace';c.fillStyle='#f6ffff';
  for(const [name,x,z] of [['ЦЕХ',-45,54],['СКЛАД',52,57],['АБК',-48,-40],['ДЕПО',50,-42],['ПОДВАЛ',-90,-132]] as const)c.fillText(name,x,-z);
  c.restore();
  function dot(x:number,z:number,r:number,color:string){c.fillStyle=color;c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fill();}
  if(traffic){
   for(const b of traffic.bots)if(b.member.hp&&b.member.team===traffic.players[0].team)dot(b.pose.x,b.pose.z,2.4,'#47ecdf');
   stations.forEach(([x,z],i)=>{if(!used.has(i)){c.fillStyle='#91ef98';c.fillRect(x-3,z-1,6,2);c.fillRect(x-1,z-3,2,6);}});
  }
  if(marked)dot(marker.x,marker.z,4,'#ff815e');
  dot(body.x,body.z,3,'#ffcd79');dot(body.x+5*Math.sin(yaw),body.z+5*Math.cos(yaw),1.6,'#ffcd79');
  c.strokeStyle='white';c.lineWidth=.9;c.beginPath();c.arc(dx,dz,5,0,2*Math.PI);c.stroke();
 }
 function tick(body:Vector3,yaw:number,dt:number){
  health=!!traffic?.players[0].hp;
  if(remaining>0){remaining-=dt;if(remaining<=0)message.hidden=true;}
  if(mode==='map'&&(lastMap-=dt)<=0){paint(body,yaw);lastMap=.08;}
  if(mode==='board'&&(lastMap-=dt)<=0){draw();lastMap=.25;}
  station=health?stations.findIndex(([x,z],i)=>!used.has(i)&&Math.hypot(body.x-x,body.z-z,body.y-.85)<2):-1;
  supply.hidden=station<0||!!mode;
  info.hidden=!health||!!mode;
  if(health){
   const text=inv.kit.name+'   '+(inv.loading?'Заряд · '+inv.loading.toFixed(1)+' с':inv.left+' / '+inv.kit.capacity)+'   ·   B'+(config?.mode==='team'?'   V · '+(traffic!.bots.some(b=>b.order)?'Группы':orders[traffic!.order.kind]):'');
   if(info.textContent!==text)info.textContent=text;
  }else if(mode==='bag'||mode==='order')close();
 }
 return {reset,hide,close,key,mouse,click,tick,get preview(){return mode==='bag'?group*6+cursor:-1;},get busy(){return !!mode;},get zoom(){return zoom&&!mode;},get inv(){return inv;}};
}
