export const smooth=(t:number)=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function hash(x:number,z:number){let h=Math.imul(x,374761393)+Math.imul(z,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
export function noise(x:number,z:number){const a=Math.floor(x),b=Math.floor(z),u=smooth(x-a),v=smooth(z-b);return (hash(a,b)*(1-u)+hash(a+1,b)*u)*(1-v)+(hash(a,b+1)*(1-u)+hash(a+1,b+1)*u)*v;}
export function coverage(x:number,z:number){
 const road=Math.min(Math.abs(x),Math.abs(z))-6.5;
 const path=smooth((road+.1)/2.3);
 return path*smooth((noise(x*.075,z*.075)*.65+noise(x*.27+19,z*.27)*.35-.20)/.39);
}
