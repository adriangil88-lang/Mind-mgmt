const M=require('/home/claude/work/src/engine.js'),A1=require('/home/claude/work/src/ai1.js'),A2=require('/home/claude/work/src/ai2.js'),A3=require('/home/claude/work/src/ai3.js');
const fs=require('fs');const N=+process.argv[2]||40,tmax=+process.argv[3]||900;
const ALL=['mayhem','distraction','dreamwalker','mindweb','mindmap','psychicnet','psiscan','escort','mentalblast','rhm','homemaker','oi','mindwipe','tripwire'];
let P={W:A1.DEFAULT_W.slice(),risk:{k:14,tau:0.10},games:0,bd:{},esc:{thr:0.35}};try{P=JSON.parse(fs.readFileSync('/home/claude/work/tools/profile_trained.json'));}catch(e){}
let w={R:0,A:0},t0=Date.now();
for(let g=0;g<N&&(Date.now()-t0)/1000<tmax;g++){
 const sh=g%3===0?['mayhem']:ALL.filter(()=>Math.random()<0.6);
 const S=M.newGame({mode:'full',rogues:1,seed:700+P.games,shift:sh});
 const bA=A2.newBrain(),bR=A3.newRBrain();bA.W=P.W.slice();bR.Wopp=P.W.slice();bR.risk=Object.assign({},P.risk);bA.bd=P.bd;bR.bd=P.bd;
 if(bR.esc===undefined)bR.escThr=P.esc.thr;
 let k=0;while(!S.winner&&k++<4000){const d=M.decision(S);const a=d.who==='R'?A3.recruiterAction(S,bR):A2.rogueAction(S,bA);if(!a)break;M.act(S,a);}
 w[S.winner||'-']=(w[S.winner||'-']||0)+1;P.games++;
 P.W=A1.learnFromGame(P.W,S,0.02,3);
 if(S.winner==='A'&&S.why==='capture')P.risk.tau=Math.max(0.04,P.risk.tau*0.97);else if(S.winner==='R')P.risk.tau=Math.min(0.25,P.risk.tau*1.02);
 if(bA.dlog)A1.learnDecisions(P.bd,bA.dlog,S.winner==='A');if(bR.dlog)A1.learnDecisions(P.bd,bR.dlog,S.winner==='R');
 if(bR.esc&&S.sec&&S.sec.escort){if(S.why==='eliminate')P.esc.thr=Math.max(0.12,P.esc.thr-0.03);else if(bR.esc.tries>0&&S.winner==='A')P.esc.thr=Math.min(0.8,P.esc.thr+0.03*bR.esc.tries);}
 if(g%5===4)console.log(g+1,JSON.stringify(w),((Date.now()-t0)/1000|0)+'s');
}
fs.writeFileSync('/home/claude/work/tools/profile_trained.json',JSON.stringify(P));
console.log('FIN',JSON.stringify(w),JSON.stringify(P.bd),P.risk,P.esc);
