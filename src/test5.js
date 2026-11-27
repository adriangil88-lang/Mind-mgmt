const M=require('./engine.js');const A2=require('./ai2.js');const A3=require('./ai3.js');
const mode=process.argv[2]||'training',G=+process.argv[3]||10;
let rw=0,aw={},t0=Date.now(),why={};
const rb=A3.newRBrain(),ab=A2.newBrain();
for(let g=0;g<G;g++){
  const S=M.newGame({mode,seed:900+g,rogues:1});let n=0;ab.queue=[];rb.setupPath=null;
  while(!S.winner&&n++<4000){
    const d=M.decision(S);let a;
    const recSide=(d.who==='R'||(d.kind==='askans'));
    if(d.kind==='mayhem'){a=(d.who==='R')?A3.recruiterAction(S,rb):A2.rogueAction(S,ab);}
    else if(recSide)a=A3.recruiterAction(S,rb);else a=A2.rogueAction(S,ab);
    if(!a){console.log('null',d.kind);process.exit(1);}
    M.act(S,a);}
  if(S.winner==='R')rw++;why[S.why]=(why[S.why]||0)+1;
}
console.log(mode,'recruiter wins',rw,'/',G,why,'ms',Date.now()-t0);
