const M=require('./engine.js');const A=require('./ai1.js');
const S=M.newGame({mode:'training',seed:100});
let n=0,done=false;
while(!S.winner&&n++<3000&&!done){const o=M.options(S);const a=o[Math.floor(S.rng()*o.length)];M.act(S,a);
  if(S.phase==='A'&&!S.act&&S.pub.T>=9&&!S.winner)done=true;}
const obs=A.buildObs(S);
console.log('T',obs.T,'truth path',S.rec.path.join(),'hand',S.rec.hand,'pins',obs.pins,'alerts',obs.alerts,'slip',obs.slipTimes);
console.log('asks',JSON.stringify(obs.asks.map(a=>({L:a.L,f:a.f,placed:a.placed,none:a.none,tb:[...a.tokBefore]}))));
console.log('notHand',[...obs.notHand],'exp',obs.exposed);
// verificación manual de alertas
const cnt=(cell,len)=>{let k=0;for(const f of M.FEATS[cell])if(S.rec.hand.includes(f))k++;return k;};
let s=0;for(let i=1;i<=5;i++)s+=cnt(S.rec.path[i-1]);console.log('alert5 real',s);
console.log(S.pub.alerts);
