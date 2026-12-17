const preparation=3000;
const duration=300000;

export function clock(seconds:number){
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}

export class Round {
 static readonly duration=duration/1000;
 readonly limit:number;
 constructor(seconds=Round.duration){this.limit=[60,180,300,600].includes(seconds)?seconds*1000:duration;}
 private time=0;
 private ended=false;
 get elapsed(){return Math.max(0,Math.floor((this.time-preparation)/1000));}
 finish(){this.ended=true;this.last=null;}
 private last:number|null=null;
 distance=0;
 get phase(){
  if(this.ended)return 'finished';
  if(this.time<preparation)return 'ready';
  return this.time<preparation+this.limit?'playing':'finished';
 }
 get seconds(){
  return Math.ceil(((this.phase==='ready'?preparation:preparation+this.limit)-this.time)/1000);
 }
 resume(now:number){this.last=now;}
 pause(now:number){this.advance(now);this.last=null;}
 // Only the playing portion of a frame can move participants. The clock
 // tracks real active time even when physics has to cap catch-up steps.
 advance(now:number){
  if(this.ended||this.last===null)return 0;
  const before=this.time;
  this.time=Math.min(preparation+this.limit,before+Math.max(0,now-this.last));
  this.last=now;
  return Math.max(0,this.time-Math.max(preparation,before))/1000;
 }
}

export function victorySeconds(start:number,now:number){
 return Math.max(0,Math.ceil((start+10000-now)/1000));
}
