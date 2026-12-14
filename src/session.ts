export type Mode = 'team' | 'royale';
export type Difficulty = 'beginner'|'easy'|'normal'|'hard'|'expert';
export interface SessionConfig { mode: Mode; difficulty: Difficulty; side: 'ct'|'t'; }
export interface Participant { id: string; human: boolean; team: string; }
export function roster(config: SessionConfig): Participant[] {
 return Array.from({length:10},(_,i)=>({id:i===0?'player':`bot-${i}`,human:i===0,team:config.mode==='royale'?`solo-${i}`:i<5?config.side:config.side==='ct'?'t':'ct'}));
}