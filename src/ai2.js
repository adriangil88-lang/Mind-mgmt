// MIND MGMT — IA, parte 2: Agentes Rebeldes (planificación por valor esperado sobre la creencia)
(function(root,factory){ if(typeof module==='object'&&module.exports) module.exports=factory(require('./engine.js'),require('./ai1.js')); else root.MMAI2=factory(root.MM,root.MMAI1); })(this,function(M,B){
'use strict';
const {FEATS,N,rc,idx,stepNbrs,reach}=M;
function newBrain(){return {W:B.DEFAULT_W.slice(),risk:{k:14,tau:0.10},strat:{},queue:[],beliefCache:null,obsSeen:{caps:[]},profile:null,temp:0.02};}
// ---------- utilidades de creencia ----------
function getBelief(S,brain,n){const obs=B.buildObs(S);const b=B.sampleBelief(S,obs,{n:n||(S.cfg.mode==='full'?45:60),rng:S.rng||Math.random,W:brain.W,cap:500});b.obs=obs;return b;}
function normParts(parts){let z=0;for(const p of parts)z+=p.w;return parts.map(p=>({p,w:p.w/z}));}
function margOf(items){const m=new Float64Array(N);let z=0;for(const it of items){m[it.p.path[it.p.path.length-1]]+=it.w;z+=it.w;}if(z>0)for(let i=0;i<N;i++)m[i]/=z;return {m,z};}
// distribución de la posición siguiente de una partícula (para predecir)
function nextCells(S,p,obs,slipPossible){const path=p.path,cur=path[path.length-1];const vis=new Set(path);const out=stepNbrs({pub:{mayhem:obs.mayhem},mayhem:obs.mayhem},cur).filter(c=>!vis.has(c));
  return out;}
function advanceMarg(S,items,obs){const m=new Float64Array(N);let z=0;
  for(const it of items){const nc=nextCells(S,it.p,obs);if(!nc.length){continue;}const w=it.w/nc.length;for(const c of nc){m[c]+=w;z+=w;}}
  if(z>0)for(let i=0;i<N;i++)m[i]/=z;return m;}
// cobertura: mejor suma de dos capturas distintas con dos agentes distintos
function coverage(S,m,agentCells,k){ // agentCells: lista de celdas de agentes disponibles
  const tops=agentCells.map(c=>{const rs=reach(S,c,2);const arr=rs.map(q=>({q,v:m[q]})).sort((a,b)=>b.v-a.v).slice(0,3);return arr;});
  let best=0;
  for(let i=0;i<tops.length;i++){for(const a of tops[i]){if(a.v>best)best=a.v;
    for(let j=i+1;j<tops.length;j++)for(const b of tops[j])if(a.q!==b.q&&a.v+b.v>best)best=a.v+b.v;}}
  return Math.min(1,best);}
function immBlockCap(S,q){return S.cfg.mode==='full'&&M.immOccupied(S,q);}
function canAsk(S,q,f){return !(S.cfg.mode==='full'&&(M.immOccupied(S,q)||M.immFeatureBlocked(S,f)));}
// valor de un bucket (mapa de masa, partículas) dado el resto de agentes
function valOf(S,m,items,obs,remCells,nextCells_,gamma,mkAdv){
  let v1=0;if(remCells.length){const set=new Set();for(const c of remCells)for(const q of reach(S,c,2))set.add(q);
    let mx=0;for(const q of set){if(!immBlockCap(S,q)&&m[q]>mx)mx=m[q];}v1=mx;}
  const adv=mkAdv?mkAdv(items):advanceMarg(S,items,obs);
  const cov=coverage(S,adv,nextCells_);
  return v1+(1-v1)*gamma*cov;}
function planActivation(S,brain){
  const bel=getBelief(S,brain);
  const A=S.pub.agents,full=S.cfg.mode==='full';
  const undone=[];A.forEach((g,i)=>{if(!g.done)undone.push(i);});
  if(!bel.ok){return fallbackPlan(S,brain,undone);}
  const items=normParts(bel.parts),obs=bel.obs;
  const mAll=margOf(items).m;
  const gamma=0.85;
  let best=null;const cands=[];
  for(const a of undone){
    const wiped=!!A[a].mw;
    const others=undone.filter(x=>x!==a);
    const remNow=S.aleft>=2?others.slice(0,1).length?others:[]:[]; // si queda otra activación este turno
    const remAgents=S.aleft>=2?others:[]; // solo cuenta si aún hay segunda activación en este turno
    const allCellsExcept=(posA)=>A.map((g,i)=>i===a?posA:g.cell);
    for(const q of reach(S,A[a].cell,2)){
      const posOthers=remAgents.map(i=>A[i].cell);
      const nextAgents=allCellsExcept(q);
      const evalBuckets=(buckets)=>{ // buckets: [{w, items}]
        let tot=0;for(const bk of buckets){const mm=margOf(bk.items).m;tot+=bk.w*valOf(S,mm,bk.items,obs,posOthers,nextAgents,gamma);}return tot;};
      const mk=(act,score,extra)=>{cands.push({a,q,act,score:score+(extra||0)});};
      // mover y nada
      mk(null,valOf(S,mAll,items,obs,posOthers,nextAgents,gamma)-0.002);
      const withImm=full&&M.immOccupied(S,q);
      if(!withImm){
        if(!wiped){// CAPTURE
        const pHit=mAll[q];
        const miss=items.filter(it=>it.p.path[it.p.path.length-1]!==q);
        let zmiss=0;for(const it of miss)zmiss+=it.w;
        let vmiss=0;if(zmiss>0){const nm=miss.map(it=>({p:it.p,w:it.w/zmiss}));vmiss=valOf(S,margOf(nm).m,nm,obs,posOthers,nextAgents,gamma);}
        if(S.cfg.shift&&S.cfg.shift.indexOf('distraction')>=0){ // NUEVA CAPTURA: acertar casilla Y una de sus 3 características
          let bf=0,bp=-1;for(let f=0;f<16;f++){let p=0;for(const it of items)if(it.p.path[it.p.path.length-1]===q&&it.p.hand.includes(f))p+=it.w;if(p>bp){bp=p;bf=f;}}
          const hitMass=bp;const miss2=items.filter(it=>!(it.p.path[it.p.path.length-1]===q&&it.p.hand.includes(bf)));let z2=0;for(const it of miss2)z2+=it.w;
          let v2=0;if(z2>0){const nm=miss2.map(it=>({p:it.p,w:it.w/z2}));v2=valOf(S,margOf(nm).m,nm,obs,posOthers,nextAgents,gamma);}
          mk({t:'capture',f:bf},hitMass+(1-hitMass)*v2);
        } else
        mk({t:'capture'},pHit+(1-pHit)*vmiss);}
        // ASK
        for(const f of FEATS[q]){ if(!canAsk(S,q,f))continue;
          const buckets=askBuckets(S,items,f,obs,false);
          mk({t:'ask',f,dolphin:false},evalBuckets(buckets),0.0005);
          if(S.pub.ally.dolphin){const bd=askBuckets(S,items,f,obs,true);mk({t:'ask',f,dolphin:true},evalBuckets(bd),-0.03);}
        }
        // REVEAL
        if(!wiped&&S.pub.step[q]&&!S.pub.dwOn){const bk={};for(const it of items){const k=it.p.path.indexOf(q);if(k<0)continue;(bk[k]=bk[k]||[]).push(it);}
          const bs=[];for(const k in bk){let z=0;for(const it of bk[k])z+=it.w;bs.push({w:z,items:bk[k].map(it=>({p:it.p,w:it.w/z}))});}
          let zt=0;for(const b of bs)zt+=b.w;for(const b of bs)b.w/=zt||1;
          mk({t:'reveal'},evalBuckets(bs),0.002);}
        if(A[a].id==='duncan'&&!wiped&&!S.pub.dwOn){const [r0,c0]=rc(q);for(const [dr,dc] of M.ORTH)for(let k=1;k<=2;k++){const r2=r0+dr*k,c2=c0+dc*k;if(r2<0||r2>6||c2<0||c2>5)break;const j=M.idx(r2,c2);if(!S.pub.step[j])continue;
          const bk={};for(const it of items){const kk=it.p.path.indexOf(j);if(kk<0)continue;(bk[kk]=bk[kk]||[]).push(it);}
          const bs=[];for(const kk in bk){let z=0;for(const it of bk[kk])z+=it.w;bs.push({w:z,items:bk[kk].map(it=>({p:it.p,w:it.w/z}))});}
          let zt=0;for(const b2 of bs)zt+=b2.w;if(!zt)continue;for(const b2 of bs)b2.w/=zt;
          mk({t:'reveal',at:j},evalBuckets(bs),0.002);}}
        // CROSS (Meru)
        if(full&&A[a].id==='meru'&&!wiped){const bs=crossBuckets(items,q);mk({t:'cross'},evalBuckets(bs),0.001);}
      } else if(!wiped){
        // SHAKEDOWN: mejor característica por probabilidad de acierto
        let bf=-1,bp=-1;for(let f=0;f<16;f++){if(S.pub.exposed.some(e=>e.f===f)||obs.notHand.has(f))continue;let p=0;for(const it of items)if(it.p.hand.includes(f))p+=it.w;if(p>bp){bp=p;bf=f;}}
        if(bf>=0)mk({t:'shake',f:bf},valOf(S,mAll,items,obs,posOthers,nextAgents,gamma)+0.05*bp+0.01,0);
      }
    }
  }
  // elección por softmax de baja temperatura (autoadaptación/variedad)
  cands.sort((x,y)=>y.score-x.score);
  let pick=cands[0];
  if(brain.temp>0&&cands.length>1){const mx=cands[0].score;const top=cands.filter(c=>c.score>mx-3*brain.temp);let z=0;const ps=top.map(c=>{const v=Math.exp((c.score-mx)/brain.temp);z+=v;return v;});
    let u=(S.rng?S.rng():Math.random())*z,k=0;for(;k<top.length-1;k++){u-=ps[k];if(u<=0)break;}pick=top[k];}
  return buildQueue(S,brain,pick);
}
function askBuckets(S,items,f,obs,dolphin){
  const map=new Map();
  for(const it of items){
    const el=[];for(const v of it.p.path){if(FEATS[v].includes(f)&&!obs.tok.has(v)&&!el.includes(v))el.push(v);}
    if(!el.length){addB(map,'none',it,it.w);continue;}
    if(dolphin){addB(map,el.slice().sort().join(','),it,it.w);}
    else for(const x of el)addB(map,'c'+x,it,it.w/el.length);}
  return finalizeB(map);}
function addB(map,k,it,w){let b=map.get(k);if(!b){b={w:0,items:[]};map.set(k,b);}b.w+=w;b.items.push({p:it.p,w});}
function finalizeB(map){const out=[];let z=0;for(const b of map.values())z+=b.w;for(const b of map.values()){let zz=0;for(const it of b.items)zz+=it.w;out.push({w:b.w/z,items:b.items.map(it=>({p:it.p,w:it.w/zz}))});}return out;}
function crossBuckets(items,q){const map=new Map();const [r,c]=rc(q);
  for(const it of items){const cur=it.p.path[it.p.path.length-1];const [r2,c2]=rc(cur);const yes=(r===r2&&Math.abs(c-c2)<=2)||(c===c2&&Math.abs(r-r2)<=2);addB(map,yes?'y':'n',it,it.w);}
  return finalizeB(map);}
function buildQueue(S,brain,pick){
  const q=[];const A=S.pub.agents[pick.a];
  q.push({t:'activate',a:pick.a});
  if(pick.q!==A.cell)q.push({t:'move',to:pick.q});
  if(M.hasShift&&S.pub.oi!=null&&S.pub.umb&&S.pub.umb.length){const d=M.distAg(S,A.cell,pick.q,2);const left=2-(d==null?2:d);
    if(left>0){const dn=q=>Math.min(...S.pub.umb.map(u=>B.cheb(q,u)));let best=null,bs=dn(S.pub.oi);for(const to of reach(S,S.pub.oi,left)){const v=dn(to);if(v<bs||(v===bs&&best&&Math.random()<.3)){bs=v;best=to;}}
      if(best!=null&&best!==S.pub.oi)q.push({t:'oimove',to:best});}}
  if(pick.act){q.push(Object.assign({},pick.act));}
  q.push({t:'endact'});
  brain.queue=q;return q;}
function fallbackPlan(S,brain,undone){
  const a=undone[Math.floor((S.rng?S.rng():Math.random())*undone.length)];
  const A=S.pub.agents[a];const q=[{t:'activate',a}];
  const f=FEATS[A.cell][0];q.push({t:'ask',f,dolphin:false});q.push({t:'endact'});brain.queue=q;return q;}
// ---------- decisiones de preparación de los Agentes ----------
function rogueSetup(S,brain,d){
  const r=S.rng||Math.random;
  switch(d.kind){
    case 'mayhem':{const o=d.opts;return {a:o[Math.floor(r()*o.length)][0],b:null,_pick:true};}
    case 'agent':{ // repartir por el borde maximizando separación
      const placed=S.pub.agents.filter(g=>g.cell!=null).map(g=>g.cell);
      let best=null,bs=-1e9;for(const c of d.opts){let s=r()*0.5;for(const p of placed){s+=Math.min(6,B.cheb(c,p))*0.6;}
        const [rr,cc]=rc(c);s-=Math.hypot(rr-3,cc-2.5)*0.15; if(s>bs){bs=s;best=c;}}
      return {to:best};}
    case 'slip3':case 'slip2':{const o=d.opts;return {to:o[Math.floor(r()*o.length)]};}
  }
}
// ---------- API ----------
function rogueAction(S,brain){
  const d=M.decision(S);
  if(d.kind==='mayhem'){const o=d.opts;const e=o[Math.floor((S.rng?S.rng():Math.random())*o.length)];return{a:e[0],b:e[1]};}
  if(d.kind==='agent'||d.kind==='slip2'||d.kind==='slip3')return rogueSetup(S,brain,d);
  if(d.kind==='mwrec'){const bel=getBelief(S,brain);const o=d.opts;let best=o[0],bs=-1;let m=null;if(bel.ok)m=margOf(normParts(bel.parts)).m;for(const c of o){let s=(S.rng?S.rng():Math.random())*0.1;if(m)for(const q of reach(S,c,2))s+=m[q]*0.3;if(s>bs){bs=s;best=c;}}return{to:best};}
  if(d.kind==='agsub'){const o=d.opts;return {to:o[Math.floor((S.rng?S.rng():Math.random())*o.length)]};}
  if(d.kind==='army'){return {use:(S.rng?S.rng():Math.random())<0.8};}
  if(d.kind==='push'){// empujar al Inmortal lejos de la creencia: elegir según no estorbar; aquí: opción más cercana a la masa
    const o=d.opts;return {to:o[Math.floor((S.rng?S.rng():Math.random())*o.length)]};}
  if(d.kind==='aturn'){
    if(!brain.queue.length){ if(S.act)brain.queue=[{t:'endact'}]; else planActivation(S,brain);}
    if(S.act&&brain.queue.length===1&&brain.queue[0].t==='endact'){const ex=optionalExtras(S,brain,d);if(ex)return ex;}
    // validar que la acción encolada sigue siendo legal
    const a=brain.queue.shift();
    const legal=d.acts.some(x=>sameAct(x,a));
    if(!legal){ // replanificar mínimo
      brain.queue=[];if(S.act)return {t:'endact'};planActivation(S,brain);return brain.queue.shift();}
    return a;}
  return null;}
// acciones gratuitas/añadidas de los módulos SHIFT (heurística; usan la creencia actual)
function visitedMass(S,brain){const bel=getBelief(S,brain);if(!bel.ok)return null;const items=normParts(bel.parts);const m=new Float64Array(42);for(const it of items)for(const c of it.p.path)m[c]+=it.w;return m;}
function dwCandidates(S){const out=[];for(let c=0;c<42;c++){let ok=true;for(const s of (S.pub.searches||[])){const t=M.vertTouch(s.v);const [r,cc]=rc(c);
  if(s.found){if(!t.includes(c))ok=false;}else{if(t.includes(c))ok=false;else{const q=(r<s.v[0]?'N':'S')+(cc<s.v[1]?'O':'E');if(q!==s.quad)ok=false;}}}if(ok)out.push(c);}return out;}
function optionalExtras(S,brain,d){
  const rnd=S.rng||Math.random;const acts=d.acts;
  const se=acts.filter(a=>a.t==='search');
  if(se.length){const cand=dwCandidates(S);let best=null,bs=-1;for(const a of se){const t=M.vertTouch(a.v);let n=0;for(const c of t)if(cand.includes(c))n++;
      const [vr,vc]=a.v;const q={};for(const c of cand){if(t.includes(c))continue;const [r,cc]=rc(c);const k=(r<vr?'N':'S')+(cc<vc?'O':'E');q[k]=(q[k]||0)+1;}
      let split=0;for(const k in q)split+=q[k]*q[k];const sc=n*2-split/Math.max(1,cand.length)*0.5+rnd()*0.1;if(sc>bs){bs=sc;best=a;}}
    if(best)return best;}
  const mw=acts.filter(a=>a.t==='mindweb');
  if(mw.length){const vm=visitedMass(S,brain);let best=null,bs=-1;for(const a of mw){const t=M.vertTouch(a.v);let s=rnd()*0.1;if(vm)for(const c of t)if(!S.pub.step[c])s+=vm[c];if(s>bs){bs=s;best=a;}}
    if(best&&bs>0.9&&B.gate(brain,'mindweb',0.8,S.pub.T+'/'+S.act.a,rnd))return best;}
  if(acts.some(a=>a.t==='net')){const vm=visitedMass(S,brain);if(vm){const cell=S.pub.agents[S.act.a].cell;let s=0;for(let c=0;c<42;c++)if(Math.max(Math.abs(Math.floor(c/6)-Math.floor(cell/6)),Math.abs(c%6-cell%6))<=1)s+=Math.max(0,1-vm[c])*0+ (1-Math.min(1,vm[c]))*0.0;
      // masa de futuro contacto: casillas cercanas a la creencia actual, no visitadas aún
      const m=margOf(normParts(getBelief(S,brain).parts)).m;let near=0;for(let c=0;c<42;c++)if(Math.max(Math.abs(Math.floor(c/6)-Math.floor(cell/6)),Math.abs(c%6-cell%6))<=2)near+=m[c];
      if(near>0.3&&B.gate(brain,'net',0.8,S.pub.T+'/'+S.act.a,rnd))return {t:'net'};}}
  if(acts.some(a=>a.t==='perrier')&&B.gate(brain,'perrier',0.9,S.pub.T+'/'+S.act.a,rnd))return acts.find(a=>a.t==='perrier'&&a.bonus)||acts.find(a=>a.t==='perrier');
  if(acts.some(a=>a.t==='tw')&&B.gate(brain,'tw',0.8,S.pub.T+'/'+S.act.a,rnd)){const bel=getBelief(S,brain);if(bel.ok){const items=normParts(bel.parts);const ps=M.twPaths();const vis=new Set();let best=null,bs=-1;
      const samp=[];for(let i=0;i<120;i++)samp.push(ps[Math.floor(rnd()*ps.length)]);
      for(const v of samp){const reg=M.twRegion(M.twEdges(v));let sc=0;
        for(const it of items){const p=it.p.path,cur=p[p.length-1];const nb=M.stepNbrs(S,cur).filter(c=>!p.includes(c));if(!nb.length)continue;let x=0;for(const c of nb)if(reg[c]!==reg[cur])x++;const q=x/nb.length;sc+=it.w*q*(1-q);}
        sc+=rnd()*0.01;if(sc>bs){bs=sc;best=v;}}
      if(best)return {t:'tw',v:best};}}
  const mbs=acts.filter(a=>a.t==='mb');
  if(mbs.length){const bel=getBelief(S,brain);if(bel.ok){const items=normParts(bel.parts);const marked=[];for(let c=0;c<42;c++)if(M.hasMark?M.hasMark(S,c):(S.pub.step[c]))marked.push(c);
      let best=null,bs=-1;for(const a of mbs){let pr=0;for(const it of items){const p=it.p.path;let hit=false;for(let k=0;k+1<p.length;k++)if(marked.includes(p[k])&&M.dirOf(p[k],p[k+1])===a.dir){hit=true;break;}if(hit)pr+=it.w;}
        const sc=pr*(1-pr)+rnd()*0.05;if(sc>bs){bs=sc;best=a;}}
      if(best&&rnd()<0.7)return best;}}
  const wps=acts.filter(a=>a.t==='wp');
  if(wps.length&&S.sec&&S.sec.escort){const m=margOf(normParts(getBelief(S,brain).parts)).m;const me=S.act.a;
    const danger=j=>{const c=S.pub.agents[j].cell;let s=m[c]*3;for(const o of S.pub.imm)if(o!=null&&B.cheb(o,c)<=1)s+=0.6;return s;};
    const ag=S.sec.escort.indexOf('animal');let best=null,bs=0.15;
    for(const a of wps){// me y a.with: ¿quién tiene a Animal Girl? tras el intercambio, debe quedar en la casilla menos peligrosa
      const holdsMe=ag===me,holdsOther=ag===a.with;if(!holdsMe&&!holdsOther)continue;
      const from=holdsMe?me:a.with,to=holdsMe?a.with:me;const gain=danger(from)-danger(to)+(rnd()-0.5)*0.1;if(gain>bs){bs=gain;best=a;}}
    if(best)return best;}
  const am=acts.filter(a=>a.t==='addmayhem');
  if(am.length){const vm=visitedMass(S,brain);const bel=brain.bel;
    if(vm){const m=margOf(normParts(getBelief(S,brain).parts)).m;let top=0;for(let c=0;c<42;c++)if(m[c]>m[top])top=c;
      if(m[top]>0.12){let best=null,bs=-1;for(const a of am){if(a.a!==top&&a.b!==top)continue;const o=a.a===top?a.b:a.a;const sc=m[o]+rnd()*0.01;if(sc>bs){bs=sc;best=a;}}if(best)return best;}}}
  return null;}
function sameAct(x,y){if(x.t!==y.t)return false;for(const k of ['a','to','f','dolphin','i','at','bonus'])if(y[k]!==undefined&&x[k]!==y[k])return false;return true;}
return{newBrain,rogueAction,getBelief,planActivation,normParts,margOf,advanceMarg,coverage,nextCells,sameAct};
});
