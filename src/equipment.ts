const names=[
 'Искра','Рой','Скат','Риф','Кварц','Атлас',
 'Вектор','Зенит','Буран','Призма','Гранит','Орион',
 'Пульсар','Заря','Фотон','Мираж','Каскад','Полюс'
];
export const kits=names.map((name,i)=>{
 const group=Math.floor(i/6),shape=i%6;
 return {name,shape,group,color:['#ffc262','#63dbea','#c7a6ff'][group],
  capacity:[18,32,12,24,8,16][shape]+group*3,
  gap:[.2,.15,.29,.18,.39,.25][shape]+group*.015,
  range:[105,64,126,82,160,114][shape]+group*7,
  charge:[1.35,2.4,1.15,1.95,.95,1.55][shape]+group*.16,
  zoom:[1.3,1.2,1.6,1.45,2,1.7][shape]+group*.1};
});
export class Inventory{
 index=0;
 cells:number[];
 readonly catalog:typeof kits;
 constructor(catalog=kits){
  this.catalog=catalog;this.cells=catalog.map(k=>k.capacity);
 }
 wait=0;
 loading=0;
 get kit(){return this.catalog[this.index];}
 get left(){return this.cells[this.index];}
 select(i:number){
  if(!Number.isInteger(i)||i<0||i>=this.catalog.length||i===this.index)return;
  this.index=i;this.loading=0;this.wait=.32;
 }
 reload(){
  if(!this.loading&&this.left<this.kit.capacity)this.loading=this.kit.charge;
 }
 tick(dt:number){
  this.wait=Math.max(0,this.wait-dt);
  if(this.loading){
   this.loading=Math.max(0,this.loading-dt);
   if(!this.loading)this.cells[this.index]=this.kit.capacity;
  }
 }
 fire(){
  if(this.wait||this.loading)return false;
  if(!this.left){this.reload();return false;}
  this.cells[this.index]--;this.wait=this.kit.gap;
  if(!this.left)this.reload();
  return true;
 }
}
