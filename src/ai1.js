// MIND MGMT — IA, parte 1: observaciones públicas y creencia (filtro de partículas por restricciones)
(function(root,factory){ if(typeof module==='object'&&module.exports) module.exports=factory(require('./engine.js')); else root.MMAI1=factory(root.MM); })(this,function(M){
'use strict';
const {FEATS,TEMPLE,TEMPLES,N,rc,idx,stepNbrs,ORTH,DIAG}=M;
const CENTER=[3,2.5];
function cheb(a,b){const [r,c]=rc(a),[r2,c2]=rc(b);return Math.max(Math.abs(r-r2),Math.abs(c-c2));}
// ---------- modelo de transición del Reclutador (aprendible) ----------
const NF=8;
const DEFAULT_W=[0.25,0.9,-0.15,0.15,0.2,0.1,0.0,0.0];
function stepFeat(S0,prev2,prev,to,hand,exposedAt,len,slip,visitedSet){ // vector de rasgos
  const [r,c]=rc(prev),[r2,c2]=rc(to);
  let straight=0;if(prev2!=null){const [pr,pc]=rc(prev2);straight=(pr-r===r-r2&&pc-c===c-c2)?1:0;}
  let circ=0;for(const f of FEATS[to]){if(!hand.includes(f))continue;const ex=exposedAt[f];if(ex!=null&&ex<=len)continue;circ++;}
  const edge=M.isEdge(to)?1:0;
  const dc=Math.hypot(r-CENTER[0],c-CENTER[1])-Math.hypot(r2-CENTER[0],c2-CENTER[1]);
  const diag=(!slip&&r!==r2&&c!==c2)?1:0;
  let nv=0;for(const n of stepNbrs(S0,to))if(visitedSet.has(n))nv++;
  return [straight,circ,edge,dc,diag,nv/3,slip?1:0,len<=3?1:0];
}
function dot(w,x){let s=0;for(let i=0;i<w.length;i++)s+=w[i]*x[i];return s;}
// ---------- construcción de observaciones desde los eventos públicos ----------
function buildObs(S){
  const o={T:S.pub.T,mode:S.cfg.mode,mayhem:S.pub.mayhem,asks:[],extras:[],misses:[],twObs:[],twRegion:null,mbPos:[],mbNeg:[],netIv:[],psiOut:[],cardPool:null,cross:[],shakes:[],alerts:[],pins:{},pinCells:{},slipTimes:S.pub.slipTrack.map(x=>x.T),
    slip2Cell:S.pub.slip2Cell,notHand:new Set(),exposed:S.pub.exposed.map(e=>e.f),exposedAt:{},tok:new Set()};
  for(const e of S.pub.exposed)o.exposedAt[e.f]=e.at;
  o.rhm=(S.cfg.shift||[]).includes('rhm');
  o.cardPool=M.cardPool?M.cardPool(S):['karl','pipe'];
  for(const f of S.pub.immCards)o.notHand.add(f);for(const f of S.pub.immDiscard)o.notHand.add(f);
  let tok=new Set(),cur=null;
  for(const e of S.ev){ if(e.vis!=='pub')continue;
    switch(e.t){
      case 'startnote':o.pins[1]=e.to;tok.add(e.to);break;
      case 'ask':cur={L:e.T,f:e.f,dolphin:!!e.dolphin,placed:[],none:false,tokBefore:new Set(tok)};o.asks.push(cur);break;
      case 'stepplace':
        if(e.extra){o.extras.push({L:e.T+1,cell:e.to,tokBefore:new Set(tok)});tok.add(e.to);}
        else{if(cur)cur.placed.push(e.to);tok.add(e.to);}break;
      case 'nostep':if(cur)cur.none=true;break;
      case 'reveal':o.pins[+(e.time)]=e.cell;tok.add(e.cell);break;
      case 'capture':if(!e.hit)o.misses.push({L:e.T,cell:e.cell,f:e.f});break;
      case 'mindweb':{cur={L:e.T,f:null,cells:e.cells,dolphin:true,placed:e.placed.slice(),none:e.placed.length===0,tokBefore:new Set(tok)};o.asks.push(cur);for(const c of e.placed)tok.add(c);break;}
      case 'maploc':o.startSet=[];{const [vr,vc]=e.v;for(const [dr,dc] of [[-1,-1],[-1,0],[0,-1],[0,0]]){const r=vr+dr,c=vc+dc;if(r>=0&&r<7&&c>=0&&c<6)o.startSet.push(r*6+c);}}break;
      case 'net':o.netIv.push({a:e.T+1,b:1e9,cell:e.cell});break;
      case 'netremoved':{for(let i=o.netIv.length-1;i>=0;i--)if(o.netIv[i].b===1e9&&o.netIv[i].cell===e.cell){o.netIv[i].b=e.T;break;}break;}
      case 'mbplace':if(!(S.cfg.shift||[]).includes('distraction'))o.mbPos.push({cell:e.cell,dir:e.dir});break;
      case 'mbdiscard':o.mbNeg.push({dir:e.dir,marked:e.marked,len:e.len});break;
      case 'perrier':o.notHand.add(e.f);break;
      case 'twset':o.twRegion=M.twRegion(M.twEdges(e.verts));break;
      case 'twalert':o.twObs.push({lo:e.lo,hi:e.hi,n:e.n});break;
      case 'oidraw':o.notHand.add(e.f);break;
      case 'psiscan':o.psiOut.push(e.card);break;
      case 'revealdb':{tok.delete(e.cell);for(let i=o.asks.length-1;i>=0;i--){if(o.asks[i].placed.includes(e.cell)){o.asks.splice(i,1);break;}}o.dbSeen=true;break;}
      case 'cross':o.cross.push({L:e.T,cell:e.cell,yes:e.yes});break;
      case 'shake':o.shakes.push({L:e.T,f:e.f,hit:e.hit});if(!e.hit)o.notHand.add(e.f);break;
      case 'alert':o.alerts.push({T:e.T,n:e.n});break;
    }}
  for(const k in o.pins)o.pinCells[o.pins[k]]=+k;
  o.tok=tok;
  return o;}
// ---------- muestreo de trayectorias consistentes ----------
const TYPE_OF={karl:'orth',pipe:'diag',magician:'magic',eraser:'eraser'};
function pickType(obs,rng){const pool=(obs.cardPool||['karl','pipe']).filter(k=>!(obs.psiOut||[]).includes(k)).map(k=>TYPE_OF[k]);return pool[Math.floor(rng()*pool.length)];}
function slipTargetsOf(ctype,from,vis,mayS){const [r,c]=rc(from),out=[];
  if(ctype==='orth'||ctype==='diag'){const dirs=ctype==='orth'?ORTH:DIAG;for(const [dr,dc] of dirs){const r2=r+2*dr,c2=c+2*dc;if(r2>=0&&r2<7&&c2>=0&&c2<6)out.push(idx(r2,c2));}return out;}
  if(ctype==='magic'){const fs=FEATS[from],res=[];for(const [dr,dc] of ORTH.concat(DIAG)){for(let k=1;;k++){const r2=r+dr*k,c2=c+dc*k;if(r2<0||r2>6||c2<0||c2>5)break;const j=idx(r2,c2);if(vis.has(j)||TEMPLES.includes(j))continue;
      if(FEATS[j].some(f=>fs.includes(f))&&!res.includes(j))res.push(j);}}return res;}
  if(ctype==='eraser'){for(const [dr,dc] of ORTH){let cr=r,cc=c;while(true){const nr=cr+dr,nc=cc+dc;if(nr<0||nr>6||nc<0||nc>5)break;if(mayS.mayhem.includes(M.ekey(idx(cr,cc),idx(nr,nc))))break;cr=nr;cc=nc;}
      if(!(cr===r&&cc===c))out.push(idx(cr,cc));}return out;}
  return out;}
function sampleBelief(S,obs,opts){
  opts=opts||{};const NP=opts.n||120,W=opts.w||DEFAULT_W,rng=opts.rng||Math.random,cap=opts.cap||2500;
  const T=obs.T,parts=[];const slipSet=new Set(obs.slipTimes);
  const handPool=[];for(let f=0;f<16;f++)if(!obs.notHand.has(f)&&!obs.exposed.includes(f))handPool.push(f);
  const needExp=obs.exposed.slice();
  const alertsByT={};for(const a of obs.alerts)alertsByT[a.T]=a.n;
  const asksAt={},extrasAt={},missAt={},crossAt={};
  for(const a of obs.asks)(asksAt[a.L]=asksAt[a.L]||[]).push(a);
  for(const a of obs.extras)(extrasAt[a.L]=extrasAt[a.L]||[]).push(a);
  for(const a of obs.misses)(missAt[a.L]=missAt[a.L]||[]).push(a);
  for(const a of obs.cross)(crossAt[a.L]=crossAt[a.L]||[]).push(a);
  const pinTimes=Object.keys(obs.pins).map(Number).sort((a,b)=>a-b);
  const mayS={mayhem:obs.mayhem,pub:{mayhem:obs.mayhem}};
  const slipN=slipSet.size;
  let attempts=0;const good=[];
  const maxAtt=NP*40;
  while(parts.length<NP&&attempts<maxAtt){
    attempts++;
    const ctype=pickType(obs,rng);
    // mano
    let hand=needExp.slice();
    if(good.length&&rng()<0.75){hand=good[Math.floor(rng()*good.length)].slice();
      if(rng()<0.25){const free=hand.filter(f=>!needExp.includes(f));if(free.length){const rem=free[Math.floor(rng()*free.length)];hand.splice(hand.indexOf(rem),1);
        const pool=handPool.filter(f=>!hand.includes(f));hand.push(pool[Math.floor(rng()*pool.length)]);}}}
    else{const pool=handPool.slice();while(hand.length<3&&pool.length){const k=Math.floor(rng()*pool.length);hand.push(pool.splice(k,1)[0]);}}
    const path=[],vis=new Set();let nodes=0,wlog=0,found=false;
    const eAt=obs.exposedAt;
    function countAt(cell,len){const tt=len+1;for(const iv of obs.netIv){if(tt>=iv.a&&tt<=iv.b&&Math.abs(Math.floor(cell/6)-Math.floor(iv.cell/6))+Math.abs(cell%6-iv.cell%6)<=1)return 0;}let n=0;for(const f of FEATS[cell]){if(!hand.includes(f))continue;const ex=eAt[f];if(ex!=null&&ex<=len)continue;n++;}return n;}
    function okAt(t,cell){ // restricciones al colocar la casilla en el tiempo t (path.length==t ya incluye)
      const pc=obs.pinCells[cell];if(pc!=null&&pc!==t)return false;
      if(obs.pins[t]!=null&&obs.pins[t]!==cell)return false;
      if(missAt[t])for(const m of missAt[t])if(m.cell===cell&&(m.f==null||hand.includes(m.f)))return false;
      if(crossAt[t])for(const x of crossAt[t]){const [r,c]=rc(x.cell),[r2,c2]=rc(cell);const yes=(r===r2&&Math.abs(c-c2)<=2)||(c===c2&&Math.abs(r-r2)<=2);if(yes!==x.yes)return false;}
      // pines futuros alcanzables
      for(const pt of pinTimes){if(pt>t){const d=cheb(cell,obs.pins[pt]);const slipsLeft=0;const dt=pt-t;let lim=dt;
          // saltos de Mind Slip futuros desconocidos: permitir 2 por salto
          if(lim*2<d)return false;
        }}
      return true;}
    function checkSets(t){ // restricciones de ASK/extra en el instante L==t; devuelve peso log o null si falla
      let lw=0;
      if(asksAt[t]){for(const a of asksAt[t]){
        const el=[];for(const v of path){if((a.cells?a.cells.includes(v):FEATS[v].includes(a.f))&&!a.tokBefore.has(v)&&!el.includes(v))el.push(v);}
        if(a.none){if(el.length)return null;}
        else{ if(!el.length)return null;
          for(const x of a.placed)if(!el.includes(x))return null;
          if(a.dolphin){if(el.length!==a.placed.length)return null;}
          else lw-=Math.log(el.length);}}}
      if(extrasAt[t]){for(const a of extrasAt[t]){if(!path.includes(a.cell)||a.tokBefore.has(a.cell))return null;}}
      return lw;}
    function alertOk(t){
      if(obs.twObs.length)for(const w of obs.twObs){if(w.hi===t){let n=0;for(let k=w.lo+1;k<=w.hi;k++){if(k>=2){const A0=path[k-2],B0=path[k-1];let seq=[A0,B0];if(slipSet.has(k)){const [r1,c1]=rc(A0),[r2,c2]=rc(B0),dr=Math.sign(r2-r1),dc=Math.sign(c2-c1),m=Math.max(Math.abs(r2-r1),Math.abs(c2-c1));if(r1===r2||c1===c2||Math.abs(r2-r1)===Math.abs(c2-c1)){seq=[A0];for(let q=1;q<=m;q++)seq.push(idx(r1+dr*q,c1+dc*q));}}for(let q=1;q<seq.length;q++)if(obs.twRegion[seq[q-1]]!==obs.twRegion[seq[q]])n++;}}if(n!==w.n)return false;}}
      if(t===5&&alertsByT[5]!=null){let s=0;for(let i=1;i<=5;i++)s+=countAt(path[i-1],i-1);if(obs.rhm?s>alertsByT[5]:s!==alertsByT[5])return false;}
      if(t>=7&&t%2===1&&alertsByT[t]!=null){const s=countAt(path[t-2],t-2)+countAt(path[t-1],t-1);if(obs.rhm?s>alertsByT[t]:s!==alertsByT[t])return false;}
      return true;}
    function slipTargets(from){const [r,c]=rc(from),out=[];const dirs=ctype==='orth'?ORTH:DIAG;
      for(const [dr,dc] of dirs){const r2=r+2*dr,c2=c+2*dc;if(r2>=0&&r2<7&&c2>=0&&c2<6)out.push(idx(r2,c2));}return out;}
    function rec(t,lwAcc){
      if(found)return;
      if(++nodes>cap)return;
      if(t>T){ // fin: restricciones globales
        // segundo Mind Slip: si hubo 2, la casilla del token se visitó antes del segundo
        if(slipN>=2&&obs.slip2Cell!=null){const t2=Math.max(...obs.slipTimes);const k=path.indexOf(obs.slip2Cell);if(k<0||k>=t2-1)return;}
        // fichas STEP actuales deben estar visitadas (ya garantizado por asks) y notas confirmadas
        for(const n of obs.mbPos){let ok=false;for(let k=0;k+1<path.length;k++)if(path[k]===n.cell&&M.dirOf(path[k],path[k+1])===n.dir){ok=true;break;}if(!ok)return;}
        found=true;wlog=lwAcc;return;}
      let cands;
      if(t===1){cands=obs.pins[1]!=null?[obs.pins[1]]:(obs.startSet?obs.startSet.slice():[...Array(N).keys()]);}
      else{const prev=path[t-2];
        if(slipSet.has(t))cands=slipTargetsOf(ctype,prev,vis,mayS).filter(c=>!vis.has(c));
        else cands=stepNbrs(mayS,prev).filter(c=>!vis.has(c));
        if(obs.mbNeg.length)cands=cands.filter(c=>{for(const n of obs.mbNeg){if(t-1<n.len&&n.marked.includes(prev)&&M.dirOf(prev,c)===n.dir)return false;}return true;});}
      // orden por muestreo softmax del modelo
      const sc=cands.map(c=>{if(t===1)return 0;const prev=path[t-2],p2=t>=3?path[t-3]:null;
        return dot(W,stepFeat(mayS,p2,prev,c,hand,eAt,t-1,slipSet.has(t),vis));});
      const order=[];const items=cands.map((c,i)=>({c,s:sc[i]}));
      while(items.length){let mx=-1e9;for(const it of items)if(it.s>mx)mx=it.s;let z=0;const ps=items.map(it=>{const v=Math.exp(it.s-mx);z+=v;return v;});
        let u=rng()*z,k=0;for(;k<items.length-1;k++){u-=ps[k];if(u<=0)break;}order.push(items[k].c);items.splice(k,1);}
      for(const c of order){
        if(!okAt(t,c))continue;
        path.push(c);vis.add(c);
        let ok=alertOk(t);let lw=lwAcc;
        if(ok){const r=checkSets(t);if(r===null)ok=false;else lw+=r;}
        if(ok){rec(t+1,lw);if(found)return;}
        path.pop();vis.delete(c);
        if(nodes>cap)return;}
    }
    rec(1,0);
    if(found){parts.push({path:path.slice(),hand:hand.slice(),w:Math.exp(wlog),ctype});good.push(hand.slice());}
  }
  // normalizar
  let z=0;for(const p of parts)z+=p.w;
  const marg=new Float64Array(N);
  if(parts.length){for(const p of parts)marg[p.path[p.path.length-1]]+=p.w/z;}
  return{parts,marg,ok:parts.length>0,attempts};
}
// aprendizaje: ajusta los pesos del modelo con la trayectoria real del Reclutador (descenso de gradiente softmax)
function learnFromGame(W,S,lr,epochs){
  const path=S.rec.path,hand=S.rec.hand;const w=W.slice();
  const slipT=new Set(S.pub.slipTrack.map(x=>x.T));const eAt={};for(const e of S.pub.exposed)eAt[e.f]=e.at;
  const mayS={mayhem:S.pub.mayhem,pub:{mayhem:S.pub.mayhem}};
  const type=TYPE_OF[S.rec.card]||'diag';
  for(let ep=0;ep<(epochs||3);ep++){
    for(let t=2;t<=path.length;t++){
      const prev=path[t-2],p2=t>=3?path[t-3]:null;const vis=new Set(path.slice(0,t-1));
      let cands;
      if(slipT.has(t)){cands=slipTargetsOf(type,prev,vis,mayS).filter(c=>!vis.has(c));}
      else cands=stepNbrs(mayS,prev).filter(c=>!vis.has(c));
      if(cands.length<2||!cands.includes(path[t-1]))continue;
      const X=cands.map(c=>stepFeat(mayS,p2,prev,c,hand,eAt,t-1,slipT.has(t),vis));
      const sc=X.map(x=>dot(w,x));const mx=Math.max(...sc);const ex=sc.map(v=>Math.exp(v-mx));const z=ex.reduce((a,b)=>a+b,0);
      const k=cands.indexOf(path[t-1]);
      for(let j=0;j<w.length;j++){let e=0;for(let i=0;i<cands.length;i++)e+=ex[i]/z*X[i][j];w[j]+=lr*(X[k][j]-e);}
    }}
  for(let j=0;j<w.length;j++)w[j]=Math.max(-3,Math.min(3,w[j]));
  return w;}

// ---- bandido Thompson genérico: decisiones opcionales aprendidas del resultado ----
function _gauss(r){let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function _beta(a,b,r){const m=a/(a+b),sd=Math.sqrt(a*b/((a+b)*(a+b)*(a+b+1)));return m+sd*_gauss(r);}
function gate(brain,key,prior,ctx,rnd){ // sí/no; se decide una vez por contexto (activación)
  brain.gc=brain.gc||{};const ck=key+'|'+ctx;if(ck in brain.gc)return brain.gc[ck];
  const t=brain.bd||(brain.bd={});const c=t[key]||(t[key]={y:[2*prior,2*(1-prior)],n:[1,1]});
  const r=rnd||Math.random;const ty=_beta(c.y[0]+0.5,c.y[1]+0.5,r),tn=_beta(c.n[0]+0.5,c.n[1]+0.5,r);
  const v=ty>tn;brain.gc[ck]=v;(brain.dlog=brain.dlog||[]).push([key,v]);return v;}
function learnDecisions(table,dlog,won){ // won: la parte que decidió ganó
  for(const [k,v] of dlog){const c=table[k]||(table[k]={y:[1,1],n:[1,1]});const a=v?c.y:c.n;if(won)a[0]++;else a[1]++;
    for(const q of [c.y,c.n]){const s=q[0]+q[1];if(s>60){q[0]*=0.9;q[1]*=0.9;}}}}
return{gate,learnDecisions,buildObs,sampleBelief,stepFeat,dot,DEFAULT_W,NF,cheb,learnFromGame,stepFeat,dot,DEFAULT_W,NF,cheb};
});
