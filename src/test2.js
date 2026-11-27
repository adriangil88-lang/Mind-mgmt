const M=require('./engine.js');const A=require('./ai1.js');
let res=[];
for(let g=0;g<12;g++){
  const S=M.newGame({mode:g%2?'full':'training',seed:100+g});
  let n=0,done=false;
  while(!S.winner&&n++<3000&&!done){const o=M.options(S);const a=o[Math.floor(S.rng()*o.length)];M.act(S,a);
    if(S.phase==='A'&&!S.act&&S.pub.T>=9&&!S.winner){
      const obs=A.buildObs(S);const t0=Date.now();const b=A.sampleBelief(S,obs,{n:60,rng:S.rng,cap:500});
      res.push([S.cfg.mode,S.pub.T,b.parts.length,b.attempts,Date.now()-t0,obs.asks.length,obs.pins?Object.keys(obs.pins).length:0]);done=true;}}
}
console.log(res.map(r=>r.join(' ')).join('\n'));
