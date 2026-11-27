const M=require('./engine.js');const A2=require('./ai2.js');const A3=require('./ai3.js');const B=require('./ai1.js');
const rb=A3.newRBrain(),ab=A2.newBrain();
for(let g=0;g<12;g++){
const S=M.newGame({mode:'training',seed:900+g});let n=0;
while(!S.winner&&n++<4000){
  const d=M.decision(S);let a;
  const recSide=(d.who==='R'||(d.kind==='askans'));
  if(recSide)a=A3.recruiterAction(S,rb);else {
    if(d.kind==='aturn'&&!S.act&&!ab.queue.length){const b=A2.getBelief(S,ab);const m=A2.margOf(A2.normParts(b.parts)).m;const cur=M.recCur(S);
      let top=[...m.keys()].sort((x,y)=>m[y]-m[x]).slice(0,3);console.log('T',S.pub.T,'cur',cur,'mass@cur',m[cur].toFixed(3),'top',top.map(x=>x+':'+m[x].toFixed(2)).join(' '),'parts',b.parts.length);}
    a=A2.rogueAction(S,ab);
    if(a&&a.t==='ask')console.log('  ask',a.f);}
  M.act(S,a);}
console.log('game',g,S.winner,S.why,'T',S.pub.T,'path',S.rec.path.join());
}
