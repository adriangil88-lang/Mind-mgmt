// MIND MGMT — IA, parte 3: Reclutador MIND MGMT
(function(root,factory){ if(typeof module==='object'&&module.exports) module.exports=factory(require('./engine.js'),require('./ai1.js'),require('./ai2.js')); else root.MMAI3=factory(root.MM,root.MMAI1,root.MMAI2); })(this,function(M,B,R){
'use strict';
const {FEATS,N,rc,idx,stepNbrs,reach}=M;
const rnd=S=>S.rng?S.rng():Math.random();
function pick(S,arr){return arr[Math.floor(rnd(S)*arr.length)];}
function sigmoid(x){return 1/(1+Math.exp(-x));}
function newRBrain(){return {safety:5,risk:{k:14,tau:0.10},plan:null,setupPath:null,temp:0.05,cap:{n:0,sum:0},mc:null};}
function circCount(S,cell){return M.circledNow(S,cell).length;}
// belief del rival tras un movimiento hipotético
function rogueBeliefAfter(S,brain,slipNow){
  const obs=B.buildObs(S);const o2=Object.assign({},obs);o2.T=obs.T+1;
  o2.slipTimes=obs.slipTimes.concat(slipNow?[obs.T+1]:[]);
  // el reclutador ya conoce su camino: la creencia del rival solo usa info pública
  const b=B.sampleBelief(S,o2,{n:S.cfg.mode==='full'?35:45,rng:rnd.bind(null,S),W:brain.Wopp||B.DEFAULT_W,cap:400});
  return b.ok?R.margOf(R.normParts(b.parts)).m:null;}
function agentReach(S){const A=S.pub.agents;const set=new Set();A.forEach(g=>{if(!g.done&&g.cell!=null)for(const q of reach(S,g.cell,2)){set.add(q);if(S.pub.umbGot>=2&&!S.pub.umbUsed)for(const [dr,dc] of M.ORTH){const [r,c]=rc(q);if(r+dr>=0&&r+dr<7&&c+dc>=0&&c+dc<6)set.add(M.idx(r+dr,c+dc));}}});return set;}
// riesgo determinista: un ASK obligaría a revelar justo mi casilla y otro Agente podría capturar
function forcedRisk(S,cell,shieldCell){
  const A=S.pub.agents,full=S.cfg.mode==='full';
  if(full&&M.immOccupied(S,cell)&&!shieldCell)return 0;
  const und=[];A.forEach((g,i)=>{if(!g.done&&g.cell!=null)und.push(i);});
  if(und.length<2)return 0;
  const path=S.rec.path;
  for(const f of FEATS[cell]){
    if(full&&M.immFeatureBlocked(S,f))continue;
    let other=false;for(const v of path){if(v===cell)continue;if(!FEATS[v].includes(f))continue;
      if(S.pub.step[v])continue;if(S.pub.notes.some(n=>n.cell===v&&n.conf))continue;other=true;break;}
    if(other)continue;
    for(const a1 of und){let askOk=false;for(const q of reach(S,A[a1].cell,2)){if(FEATS[q].includes(f)&&!(full&&M.immOccupied(S,q))){askOk=true;break;}}
      if(!askOk)continue;
      for(const a2 of und){if(a2===a1)continue;if(reach(S,A[a2].cell,2).includes(cell))return 1;}}
  }
  return 0;}
function riskOf(S,brain,cell,m,shield){
  const rs=agentReach(S);if(!rs.has(cell))return 0;
  if(!m)return 0.1;
  // los Agentes atacarán las 2 casillas alcanzables de mayor masa (si superan un mínimo)
  const ms=[];for(const q of rs)ms.push(m[q]);ms.sort((a,b)=>b-a);
  const thr=Math.max(brain.risk.tau*0.5,(ms[1]!==undefined?ms[1]:ms[0])*0.75);
  let p=sigmoid(brain.risk.k*(m[cell]-thr));
  if(shield)p*=0.2;
  return Math.min(1,p);}
// territorio alcanzable y camino largo
function territory(S,cell,visitedSet){const seen=new Set([cell]);let fr=[cell];while(fr.length){const nx=[];for(const u of fr)for(const v of stepNbrs(S,u))if(!seen.has(v)&&!visitedSet.has(v)){seen.add(v);nx.push(v);}fr=nx;}return seen.size-1;}
function lookahead(S,cell,depth){ // mejor suma ponderada de reclutas en caminos de 'depth' pasos
  const vis=new Set(S.rec.path);vis.add(cell);let best=0;
  const dfs=(c,d,acc,wgt)=>{if(acc>best)best=acc;if(d===depth)return;for(const n of stepNbrs(S,c)){if(vis.has(n))continue;vis.add(n);dfs(n,d+1,acc+wgt*circCount(S,n),wgt*0.65);vis.delete(n);}};
  dfs(cell,0,0,0.8);return best;}
function longestUpTo(S,cell,cap,nodeCap){const vis=new Set(S.rec.path);vis.add(cell);let best=0,nodes=0;
  const dfs=(c,d)=>{if(d>best)best=d;if(best>=cap||nodes++>nodeCap)return;for(const n of stepNbrs(S,c)){if(vis.has(n))continue;vis.add(n);dfs(n,d+1);vis.delete(n);if(best>=cap||nodes>nodeCap)return;}};
  dfs(cell,0);return best;}
function scoreMoves(S,brain){
  const moves=M.recMoves(S);const out=[];
  const mStep=rogueBeliefAfter(S,brain,false);
  const hasSlip=moves.some(m=>m.t==='slip');const mSlip=hasSlip?rogueBeliefAfter(S,brain,true):null;
  const remaining=S.cfg.endT-S.pub.T-1;
  for(const mv of moves){
    const c=mv.to;const g=circCount(S,c);
    // simular visita para lookahead
    S.rec.path.push(c);
    const look=lookahead(S,c,3);
    const terr=territory(S,c,new Set(S.rec.path));
    const lp=longestUpTo(S,c,Math.max(1,remaining),1500);
    S.rec.path.pop();
    const m=mv.t==='slip'?mSlip:mStep;
    S.rec.path.push(c);const fr=forcedRisk(S,c,false);S.rec.path.pop();
    const risk=Math.min(1,Math.max(riskOf(S,brain,c,m,false),fr));
    let sc=1.0*g+0.9*look+0.05*Math.min(terr,12);
    if(S.pub.tw){const pv=M.recCur(S);if(S.pub.tw.region[pv]!==S.pub.tw.region[c])sc-=0.7;}
    sc-=brain.safety*risk;
    if(lp<remaining)sc-=0.8*(remaining-lp)/Math.max(1,remaining)*3;
    if(mv.t==='slip'){sc-=0.45;if(terr<4)sc+=1.2; if(lp<remaining)sc+=1.5;}
    out.push({mv,sc,g,risk,c});
  }
  return out;}
function softPick(S,arr,temp){arr.sort((a,b)=>b.sc-a.sc);if(temp<=0||arr.length===1)return arr[0];
  const mx=arr[0].sc;const top=arr.filter(x=>x.sc>mx-4*temp);let z=0;const ps=top.map(x=>{const v=Math.exp((x.sc-mx)/temp);z+=v;return v;});
  let u=rnd(S)*z,k=0;for(;k<top.length-1;k++){u-=ps[k];if(u<=0)break;}return top[k];}
// mejor opción de Inmortal dado que el reclutador estará en 'cell'
function bestImm(S,brain,cell,m,after){
  const moves=M.immAllMoves(S);if(!moves.length)return null;
  const A=S.pub.agents;let best=null;
  const baseRisk=riskOf(S,brain,cell,m,false);
  for(const mv of moves){
    const old=S.pub.imm[mv.i];S.pub.imm[mv.i]=mv.to;
    let sc=0;
    // escudo
    if(S.pub.imm.includes(cell)){sc+=brain.safety*baseRisk*(1-0.2);}
    // contactos inmediatos y potenciales
    const co=M.contactOptions(S).length;sc+=1.1*co;
    for(const f of S.pub.immCards){let on=0,near=0;S.pub.imm.forEach(c=>{if(c!=null&&FEATS[c].includes(f)){on++;}});if(on===1)sc+=0.25;
      if(on===0){S.pub.imm.forEach(c=>{if(c!=null)for(const n of M.immNbrs(S,c))if(FEATS[n].includes(f)){near=1;}});sc+=0.05*near;}}
    // molestar agentes cercanos a la masa de creencia
    if(m){A.forEach(g=>{if(g.cell==null||g.done&&false)return;if(S.pub.imm.includes(g.cell)){let mass=0;for(const q of reach(S,g.cell,2))mass+=m[q];sc+=0.35*Math.min(1,mass*2);}});}
    // Lyme anula reclutamiento cerca
    S.pub.imm.forEach(c=>{if(c!=null&&M.lymeBlocks(S,c))sc-=0.3;});
    sc+=rnd(S)*0.05;
    S.pub.imm[mv.i]=old;
    if(!best||sc>best.sc)best={mv,sc};
  }
  return best;}
// qué casilla visitada revelar con STEP (ASK / extra): minimiza la creencia del rival sobre mi posición
function chooseReveal(S,brain,cells,extra){
  if(cells.length===1)return cells[0];
  const cur=M.recCur(S);let best=null,bs=1e9;
  const obs0=B.buildObs(S);
  for(const x of cells){
    // creencia hipotética tras colocar el STEP en x (se aproxima con un 'extra' / paso en x sin ask)
    const o=Object.assign({},obs0);o.extras=obs0.extras.concat([{L:obs0.T,cell:x,tokBefore:new Set(obs0.tok)}]);
    const b=B.sampleBelief(S,o,{n:28,rng:rnd.bind(null,S),W:brain.Wopp||B.DEFAULT_W,cap:350});
    let mass=1/20;if(b.ok){mass=0;const it=R.normParts(b.parts);for(const e of it){const e0=e.p.path[e.p.path.length-1];if(e0===cur)mass+=e.w;}}
    // cercanía del lugar revelado a mi posición (más cercano = más información)
    const t=M.recCur(S);const k=S.rec.path.indexOf(x);const age=S.rec.path.length-1-k;
    const sc=mass*3+(age<=2?0.8:0)-0.02*age+rnd(S)*0.02;
    if(sc<bs){bs=sc;best=x;}}
  return best;}
function recruiterAction(S,brain){
  const d=M.decision(S);const full=S.cfg.mode==='full';
  switch(d.kind){
    case 'mayhem':{const w=d.opts.map(e=>{const [r1,c1]=rc(e[0]);const dist=Math.hypot(r1-3,c1-2.5);return Math.exp(-dist*0.25)+rnd(S)*0.6;});let bi=0;for(let i=1;i<w.length;i++)if(w[i]>w[bi])bi=i;return{a:d.opts[bi][0],b:d.opts[bi][1]};}
    case 'rcard':return{card:pick(S,d.opts)};
    case 'dw':return{to:pick(S,d.opts)};
    case 'rhmc':return{ok:B.gate(brain,'rhmc',0.9,S.pub.T+'/'+(S.rec.path.length),()=>rnd(S))};
    case 'hm':return{to:pick(S,d.opts)};
    case 'oi':{let best=d.opts[0],bs=-1e9;for(const q of d.opts){let s=rnd(S)*0.5;for(const o of d.opts)if(o!==q)s+=B.cheb(q,o)*0.2;if(s>bs){bs=s;best=q;}}return{to:best};}
    case 'umb':{let best=d.opts[0],bs=-1e9;for(const q of d.opts){let s=rnd(S)*0.5+B.cheb(q,S.pub.oi)*0.6;for(const u of S.pub.umb)s+=B.cheb(q,u)*0.2;if(s>bs){bs=s;best=q;}}return{to:best};}
    case 'chaos':{const cur=M.recCur(S);let best=d.opts[0],bs=-1e9;for(const v of d.opts){let s=rnd(S)*0.5;for(const [dr,dc] of [[-1,-1],[-1,0],[0,-1],[0,0]]){const q=M.idx(v[0]+dr,v[1]+dc);s-=B.cheb(q,cur)*0.5;}if(s>bs){bs=s;best=v;}}return{v:best};}
    case 'chaosdir':{const cur=M.recCur(S);let best=d.opts[0],bs=-1e9;for(const q of d.opts){const s=B.cheb(q,cur)+rnd(S)*0.3;if(s>bs){bs=s;best=q;}}return{to:best};}
    case 'mbplace':{if(S.rec.db!=null&&d.opts.includes(S.rec.db)&&B.gate(brain,'mbbluff',0.5,S.pub.T+'/'+d.opts.length,()=>rnd(S)))return{to:S.rec.db};const o=d.opts.filter(x=>x!==S.rec.db);return{to:pick(S,o.length?o:d.opts)};}
    case 'maploc':return{v:pick(S,d.opts)};
    case 'rstart':{ // elegir el mejor camino de 5 casillas por reclutas con algo de azar
      const paths=[];const seen=[];
      const dfs=(path)=>{ if(path.length===5){let s=0;for(const c of path)s+=circCount2(S,c);paths.push({path:path.slice(),s});return;}
        const last=path[path.length-1];for(const n of stepNbrs(S,last)){if(path.includes(n))continue;path.push(n);dfs(path);path.pop();}};
      for(const st of d.opts)dfs([st]);
      paths.forEach(p=>{p.s+=rnd(S)*1.2-(M.isEdge(p.path[0])?0.4:0);let t=0;for(const c of p.path)if(M.TEMPLE[c])t+=0.1;p.s+=t;});
      paths.sort((a,b)=>b.s-a.s);const top=paths.slice(0,Math.max(1,Math.floor(paths.length*0.02)));const ch=pick(S,top);
      brain.setupPath=ch.path;return{to:ch.path[0]};}
    case 'rstep':{const sp=brain.setupPath;if(sp&&d.opts.includes(sp[d.n-1]))return{to:sp[d.n-1]};return{to:pick(S,d.opts)};}
    case 'imm':{let best=null,bs=-1e9;for(const c of d.opts){let s=rnd(S)*1.0;const [r,cc]=rc(c);s-=Math.hypot(r-3,cc-2.5)*0.4;
        for(const o of S.pub.imm){const dd=B.cheb(c,o);if(dd<2)s-=1.5;else s+=Math.min(dd,4)*0.2;}
        if(M.TEMPLE[c])s+=0.3;if(s>bs){bs=s;best=c;}}return{to:best};}
    case 'askans':{const x=chooseReveal(S,brain,d.opts,false);if(d.mwOk&&d.opts.length&&S.pub.exposed.length<3&&B.gate(brain,'mw',0.3,S.pub.T+'/'+S.pub.exposed.length,()=>rnd(S)))return{to:x,mw:true};if(d.opts.length===0&&d.dbOpts.length===0)return{to:null};return{to:x};}
    case 'extra':{ // decisión previa tomada en rturn; aquí ejecutamos el plan
      const p=brain.extraPlan;if(p){brain.extraPlan=null;return p;}return{cancel:true};}
    case 'rturn':return rturn(S,brain,d);
  }
  return null;}
function circCount2(S,c){if(M.netZone&&M.netZone(S,c))return 0;let n=0;for(const f of FEATS[c])if(S.rec.hand.includes(f))n++;return n;}
function escUpdate(S,brain){
  const E=brain.esc||(brain.esc={p:[.25,.25,.25,.25],i:0,thr:((typeof PROFILE!=='undefined'&&PROFILE.esc&&PROFILE.esc.thr)||0.35),tries:0});
  const norm=()=>{let z=E.p.reduce((a,b)=>a+b,0);if(z<=0)E.p=[.25,.25,.25,.25];else E.p=E.p.map(x=>x/z);};
  for(;E.i<S.ev.length;E.i++){const e=S.ev[E.i];if(e.vis!=='pub')continue;
    if(e.t==='elimmiss'){E.p[e.a]=0;E.tries++;norm();}
    else if(e.t==='time'){const m=E.p.reduce((a,b)=>a+b,0)/4;E.p=E.p.map(x=>0.93*x+0.07*m);norm();}
    else if(e.t==='inquire'){
      E.p=E.p.map((x,j)=>{const cell=S.pub.agents[j].cell;if(cell==null)return x;const fs=FEATS[cell];
        const sh=S.pub.imm.some(c2=>c2!=null&&FEATS[c2].some(f=>fs.includes(f)));return x*(sh===e.yes?0.92:0.08);});norm();}}
  return E;}
function escAct(S,brain,d){
  if(!S.sec||!S.sec.escort)return null;const t=S.turn,E=escUpdate(S,brain);
  const el=d.acts.find(a=>a.t==='elim');
  if(el){const cell=el.via==='imm'?t.lastImm:S.rec.path[S.rec.path.length-1];const j=S.pub.agents.findIndex(g=>g.cell===cell);
    if(j>=0){const pr=1/(1+Math.exp(-(E.p[j]-E.thr)/0.06));if(rnd(S)<pr)return el;}}
  return null;}
function rturn(S,brain,d){
  const t=S.turn,full=S.cfg.mode==='full';
  // contactos inmediatos
  const co=d.acts.find(a=>a.t==='contact');if(co)return co;
  {const x=escAct(S,brain,d);if(x){if(brain.esc)brain.esc.did=true;return x;}}
  if(!t.acted){
    const sc=scoreMoves(S,brain);const ch=softPick(S,sc,brain.temp);
    brain.plan={cell:ch.c,m:null};
    // creencia hipotética para decidir el Inmortal
    brain.plan.m=rogueBeliefAfter(S,brain,ch.mv.t==='slip');
    return Object.assign({},ch.mv);}
  if(full&&t.imm===0&&d.acts.some(a=>a.t==='wind')&&S.pub.umb.length&&S.pub.oi!=null){const dn=q=>Math.min(...S.pub.umb.map(u=>B.cheb(q,u)));const d0=dn(S.pub.oi);let best=null,bs=0;
    for(const a of d.acts.filter(a=>a.t==='wind')){const g=dn(a.to)-d0+rnd(S)*0.2;if(g>bs){bs=g;best=a;}}if(best&&rnd(S)<0.6)return best;}
  if(full&&t.stepElim&&!t.hmDone&&brain.hmSeen!==S.pub.T+'-'+S.pub.rturn&&d.acts.some(a=>a.t==='hm')){brain.hmSeen=S.pub.T+'-'+S.pub.rturn;const cur=M.recCur(S);const hm=d.acts.filter(a=>a.t==='hm');let best=null,bs=-1e9;
    for(const a of hm){const ag=S.pub.agents.some(g=>g.cell===a.to);let s=rnd(S)*0.3;
      if(ag){let near=0;for(const g of S.pub.agents)if(g.cell===a.to&&B.cheb(g.cell,cur)<=3)near=1;s+=near?2:0.3;}
      else{let dm=9;for(const g of S.pub.agents)dm=Math.min(dm,B.cheb(a.to,g.cell));s+=(5-dm)*0.15;}
      if(s>bs){bs=s;best=a;}}
    if(best&&bs>0.6&&rnd(S)<0.8)return best;}
  if(full&&t.imm===0){const rh=d.acts.filter(a=>a.t==='rhm');if(rh.length){let best=null,bs=0;for(const a of rh){if(M.visited(S,a.to)||S.rec.rhmCells[a.to]!=null)continue;const n=circCount2(S,a.to);const sc=n+rnd(S)*0.3;if(n>0&&sc>bs){bs=sc;best=a;}}
      if(best&&rnd(S)<0.9)return best;}}
  if(full&&t.imm===0&&d.acts.some(a=>a.t==='inquire')){const E=escUpdate(S,brain);const mx=Math.max(...E.p);
    if(mx<0.7&&rnd(S)<0.3)return {t:'inquire'};}
  if(full&&t.imm===0){
    const cell=M.recCur(S);const m=brain.plan?brain.plan.m:null;
    const b=bestImm(S,brain,cell,m);if(b){brain.imm=b;return{t:'imm',i:b.mv.i,to:b.mv.to};}}
  if(full&&t.imm===1&&!t.extra&&d.acts.some(a=>a.t==='extra')){
    // ¿merece la pena un segundo movimiento de Inmortal revelando una casilla?
    const cell=M.recCur(S);const m=brain.plan?brain.plan.m:null;const moves=M.immAllMoves(S);
    const cur0=M.contactOptions(S).length;const baseRisk=riskOf(S,brain,cell,m,S.pub.imm.includes(cell));
    let best=null;
    for(const mv of moves){const old=S.pub.imm[mv.i];S.pub.imm[mv.i]=mv.to;
      let gain=1.1*(M.contactOptions(S).length-cur0);
      if(!S.pub.imm.includes(cell)&&mv.to===cell)gain+=brain.safety*baseRisk*0.8;
      S.pub.imm[old===undefined?mv.i:mv.i]=old;if(!best||gain>best.gain)best={mv,gain};}
    const opts=M.extraOptions(S);
    if(best&&best.gain>0.9&&opts.length){const at=chooseReveal(S,brain,opts,true);brain.extraPlan={at,i:best.mv.i,to:best.mv.to};return{t:'extra'};}
  }
  return {t:'end'};
}
// ---- aprendizaje del modelo de riesgo a partir de las capturas observadas del rival
function observeRogue(S,brain,ev,mRogue){ /* gancho opcional */ }
return{newRBrain,recruiterAction,riskOf,rogueBeliefAfter,chooseReveal};
});
