// Local synthesis keeps the test build self-contained. Share one noise buffer
// and vary the impulse, low end and decay by weapon and distance.
export function betaAudio(){
 let ctx:AudioContext|undefined,noise:AudioBuffer|undefined;
 function start(){
  if(!window.AudioContext)return;
  ctx??=new AudioContext();
  void ctx.resume().catch(()=>{});
  if(noise)return;
  noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.55),ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
 }
 function shot(id:number,distance=0){
  if(!ctx||!noise||ctx.state!=='running')return;
  const now=ctx.currentTime,decay=[.16,.24,.46,.32,.41][id];
  const level=.34/(1+distance*.17);
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  source.buffer=noise;
  filter.frequency.value=[5500,4600,3100,3800,2400][id]/(1+distance*.03);
  filter.frequency.exponentialRampToValueAtTime(240,now+decay);
  gain.gain.value=level;gain.gain.exponentialRampToValueAtTime(.0001,now+decay);
  source.connect(filter).connect(gain).connect(ctx.destination);
  source.start();source.stop(now+decay);
  const thump=ctx.createOscillator(),bass=ctx.createGain();
  thump.frequency.value=[205,165,123,145,105][id];
  thump.frequency.exponentialRampToValueAtTime(45,now+.085);
  bass.gain.value=level*.6;bass.gain.exponentialRampToValueAtTime(.0001,now+.14);
  thump.connect(bass).connect(ctx.destination);
  thump.start();thump.stop(now+.14);
 }
 return {start,shot};
}
