import {arsenal} from './rangeWeapons.ts';

export const betaWeapons=arsenal.map(({label},i)=>({
  name:label,shape:i,group:0,color:'#ffdd95',capacity:[18,30,5,30,12][i],
  gap:[.22,.12,.88,.15,.72][i],charge:[1.85,2.25,2.55,2.4,2.6][i],
  range:[65,145,230,155,40][i],zoom:[1.25,1.5,2.8,1.45,1.25][i]
 }));
