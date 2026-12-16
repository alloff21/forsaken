export const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function hash(x:number,z:number){let h=Math.imul(x,374761393)+Math.imul(z,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
export function noise(x:number,z:number){const a=Math.floor(x),b=Math.floor(z),u=smooth(x-a),v=smooth(z-b);return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v;}
export function coverage(x:number,z:number){
 const road=Math.min(Math.abs(x),Math.abs(z))-6.5;
 const path=smooth((road+.1)/2.3);
 const broad=noise(x*.065,z*.065)*.78+noise(x*.24+19,z*.24)*.22;
 return path*smooth((broad-.12)/.29);
}

const exclusions=[
 [-45,45,28,40.5],[52,48,21.5,31.5],[-48,-48,16.5,19.5],[50,-50,19.5,24.5],
 [-90,-132.5,20.5,8],[90,-49,7,36],[-15,125,106,2.6]
];
export function plantable(x:number,z:number){
 if(Math.max(Math.abs(x),Math.abs(z))>=173.5||Math.min(Math.abs(x),Math.abs(z))<6.9)return false;
 for(const [cx,cz,w,d] of exclusions)if(Math.abs(x-cx)<w&&Math.abs(z-cz)<d)return false;
 for(let i=0;i<5;i++)if((x+100)**2+(z+65-15*i)**2<19)return false;
 return true;
}
