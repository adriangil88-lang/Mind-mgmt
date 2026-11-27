const M=require('./engine.js');
let stats={R:0,A:0,capture:0,recruits:0,evade:0,boxed:0};
for(let g=0;g<3000;g++){
  const mode=g%2?'full':'training';
  const S=M.newGame({mode,rogues:1+g%4,seed:g});
  let n=0;
  while(!S.winner&&n++<5000){
    const o=M.options(S);
    if(!o.length){console.log('sin opciones',JSON.stringify(M.decision(S)).slice(0,200),S.phase,S.pend);process.exit(1);}
    // sesgo: preferir acabar turnos
    let a=o[Math.floor(S.rng()*o.length)];
    M.act(S,a);
    // invariantes
    const path=S.rec.path;if(new Set(path).size!==path.length){console.log('camino repite');process.exit(1);}
    for(let i=1;i<path.length;i++){}
  }
  if(!S.winner){console.log('no termina',mode,S.phase,S.pub.T);process.exit(1);}
  stats[S.winner]++;stats[S.why]=(stats[S.why]||0)+1;
}
console.log(stats);
