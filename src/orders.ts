export type Point={x:number;z:number};
export const orders=['За мной','Стоп','Собраться','К метке','Самостоятельно'];
export type Order={kind:number;point:Point;serial:number};
export function destination(order:Order,leader:Point,index:number){
 if(order.kind===1||order.kind===4)return null;
 const center=order.kind===0?leader:order.point;
 const spread=order.kind===0?3:1.55;
 return {x:center.x+(index%2?1:-1)*spread,z:center.z+(index<=2?1:-1)*spread};
}
export function radial(x:number,z:number){
 if(Math.hypot(x,z)<16)return -1;
 return (Math.round(Math.atan2(x,-z)*5/(2*Math.PI))+5)%5;
}
