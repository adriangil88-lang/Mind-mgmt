const M=require('./engine.js');const A=require('./ai2.js');
// Agentes IA vs Reclutador aleatorio-sensato (elige movimientos al azar), modo entrenamiento
function recRandom(S){const o=M.options(S);const d=M.decision(S);
  if(d.kind==='rturn'){const mv=o.filter(a=>a.t==='step'||a.t==='slip');const rest=o.filter(a=>a.t!=='step'&&a.t!=='slip'&&a.t!=='end');
    if(!S.turn.acted)return mv[Math.floor(S.rng()*mv.length)];
    const e=o.filter(a=>a.t==='imm');if(e.length)return e[Math.floor(S.rng()*e.length)];return o.find(a=>a.t==='end');}
  return o[Math.floor(S.rng()*o.length)];}
const mode=process.argv[2]||'training',G=+process.argv[3]||20;
let wins=0,t0=Date.now(),turns=0;const brain=A.newBrain();
for(let g=0;g<G;g++){
  const S=M.newGame({mode,seed:500+g});let n=0;brain.queue=[];
  while(!S.winner&&n++<4000){
    const d=M.decision(S);
    let a;
    if(d.who==='R'||(d.kind==='askans'))a=recRandom(S);
    else{a=A.rogueAction(S,brain);}
    if(!a){console.log('null action',d.kind);process.exit(1);}
    if(d.kind==='mayhem'&&a.b==null){a={a:a.a,b:a.b}}
    M.act(S,a);}
  if(S.winner==='A')wins++;turns+=S.pub.T;
}
console.log(mode,'rogue wins',wins,'/',G,'avg T',turns/G,'ms',Date.now()-t0);
