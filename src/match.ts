import type {Participant,SessionConfig} from './session';

export class Match {
 readonly initial:SessionConfig;
 played=0;
 totals:{score:number;damage:number;shots:number;hits:number;wins:number}[]=[];
 constructor(config:SessionConfig){this.initial={...config};}
 get complete(){return this.played>=(this.initial.rounds??1);}
 next(){
  const c={...this.initial};
  if(c.mode==='team'&&c.swap&&this.played%2)c.side=c.side==='ct'?'t':'ct';
  return c;
 }
 record(players:Participant[],winner:string|null){
  if(this.complete)return;
  this.played++;
  this.totals=players.map((p,i)=>{
   const prev=this.totals[i];
   return {score:(prev?.score??0)+p.score,damage:(prev?.damage??0)+p.damage,
    hits:(prev?.hits??0)+p.hits,shots:(prev?.shots??0)+p.shots,wins:(prev?.wins??0)+Number(p.team===winner)};
  });
 }
 get ranking(){
  return this.totals.map((p,i)=>({...p,i})).sort((a,b)=>b.score-a.score||b.damage-a.damage||a.i-b.i);
 }
}
