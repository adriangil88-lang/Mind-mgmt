// MIND MGMT — motor de reglas (Training Mission + Full Game). UMD: Node y navegador.
(function(root,factory){ if(typeof module==='object'&&module.exports) module.exports=factory(); else root.MM=factory(); })(this,function(){
'use strict';
const ROWS=7, COLS=6, N=42;
const FEAT_ES=['Librería Subversiva','Autobús Onírico','Valla Subliminal','Loro de Reconocimiento','Fuente de Deseos','Árbol Mental de Faraday','Piscina Mental Colectiva','Sombrilla Escudo-Mental','Ídolo de Confusión','Antorchas Alucinógenas','Jardín de Ideas','Cafetería Flux','Monjes Observadores','Perros Asesinos C-4 K-9','Mensajero del Pensamiento','Grafiti Sugestivo'];
const FEAT_EN=['Subversion Bookstore','Dream Bus','Subliminal Billboard','Reconnaissance Parrot','Wish Fountain','Faraday Mind-Tree','Collective Mind-Pool','Thought-Shield Umbrella','Confusion Idol','Hallucinogenic Torches','Idea Garden','Flux Coffee Shop','Observation Monks','C-4 K-9 Assassination Dogs','Thought Courier','Suggestive Graffiti'];
const T='T';
const GRID=[
 [[0,2],[11,1],[5,7],[8,15],[10,13],[4,6]],
 [[15,4],[3,13],[12,9],[11,2],[1,14],[9,0]],
 [[9,6],[10,7],T,[3,5],[6,15],[8,13]],
 [[12,14],[2,5],[8,6],[4,7],[0,12],[11,3]],
 [[0,15],[11,9],[12,13],[10,2],T,[6,14]],
 [[1,5],[7,8],[14,15],[0,1],[3,4],[5,10]],
 [[3,10],[4,12],[2,9],[7,11],[13,14],[8,1]]];
const FEATS=[], TEMPLE=[];
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const g=GRID[r][c];if(g===T){FEATS.push([]);TEMPLE.push(true);}else{FEATS.push(g.slice());TEMPLE.push(false);}}
const TEMPLES=[];TEMPLE.forEach((t,i)=>{if(t)TEMPLES.push(i);});
const rc=i=>[Math.floor(i/COLS),i%COLS], idx=(r,c)=>r*COLS+c, inb=(r,c)=>r>=0&&r<ROWS&&c>=0&&c<COLS;
const isEdge=i=>{const [r,c]=rc(i);return r===0||c===0||r===ROWS-1||c===COLS-1;};
const ekey=(a,b)=>a<b?a+'-'+b:b+'-'+a;
const ORTH=[[-1,0],[1,0],[0,-1],[0,1]], DIAG=[[-1,-1],[-1,1],[1,-1],[1,1]];
// aristas Mayhem: extremos (vértices) para la regla de no tocarse
function edgeVerts(a,b){ if(a>b){const t=a;a=b;b=t;} const [r,c]=rc(a),[r2,c2]=rc(b);
  if(r===r2) return [[r,c+1],[r+1,c+1]]; return [[r+1,c],[r+1,c+1]]; }
function allEdges(){const e=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){ if(c+1<COLS)e.push([idx(r,c),idx(r,c+1)]); if(r+1<ROWS)e.push([idx(r,c),idx(r+1,c)]);}return e;}
const ALL_EDGES=allEdges();
function mayhemLegal(S,a,b){ const k=ekey(a,b); if(Math.abs(a-b)!==1&&Math.abs(a-b)!==COLS)return false; if(Math.abs(a-b)===1&&Math.floor(a/COLS)!==Math.floor(b/COLS))return false;
  if(S.pub.mayhem.includes(k))return false; const v=edgeVerts(a,b);
  for(const m of S.pub.mayhem){const [x,y]=m.split('-').map(Number);const w=edgeVerts(x,y);
    for(const p of v)for(const q of w) if(p[0]===q[0]&&p[1]===q[1]) return false;}
  return true; }
const blocked=(S,a,b)=>S.pub.mayhem.includes(ekey(a,b));
// vecinos de movimiento (Reclutador/Agentes): orto + diag solo desde/hacia Templo
function stepNbrs(S,i){const [r,c]=rc(i),out=[];
  for(const [dr,dc] of ORTH){const r2=r+dr,c2=c+dc;if(!inb(r2,c2))continue;const j=idx(r2,c2);if(!blocked(S,i,j))out.push(j);}
  for(const [dr,dc] of DIAG){const r2=r+dr,c2=c+dc;if(!inb(r2,c2))continue;const j=idx(r2,c2);if(TEMPLE[i]||TEMPLE[j])out.push(j);}
  // desde un Templo también se permiten las orto (ya incluidas)
  return out;}
// vecinos de Inmortal: 8 direcciones; Mayhem solo bloquea ortogonal
function immNbrs(S,i){const [r,c]=rc(i),out=[];
  for(const [dr,dc] of ORTH){const r2=r+dr,c2=c+dc;if(!inb(r2,c2))continue;const j=idx(r2,c2);if(!blocked(S,i,j))out.push(j);}
  for(const [dr,dc] of DIAG){const r2=r+dr,c2=c+dc;if(inb(r2,c2))out.push(idx(r2,c2));}
  return out;}
function orthNbrsNoBlock(S,i){const [r,c]=rc(i),out=[];for(const [dr,dc] of ORTH){const r2=r+dr,c2=c+dc;if(inb(r2,c2)){const j=idx(r2,c2);if(!blocked(S,i,j))out.push(j);}}return out;}
function orthAdj(i,j){const [a,b]=rc(i),[c,d]=rc(j);return Math.abs(a-c)+Math.abs(b-d)===1;}
// destinos de agente hasta k pasos
function reach(S,from,k){const seen=new Map([[from,0]]);let fr=[from];
  for(let d=1;d<=k;d++){const nx=[];for(const u of fr)for(const v of stepNbrs(S,u))if(!seen.has(v)&&!(S.pub.chaos&&S.pub.chaos.includes(v))){seen.set(v,d);nx.push(v);}fr=nx;}
  return [...seen.keys()];}
// --- RNG determinista opcional
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function shuffle(a,rng){for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const AGENTS=[{id:'meru',name:'Meru',ab:'Crosshairs'},{id:'lyme',name:'Henry Lyme',ab:'MentalBlock'},{id:'bill',name:'Bill Falls',ab:'Detect'},{id:'dusty',name:'Dusty',ab:'Neuro'}];
const RCARDS={karl:{name:'Karl Box, el Publicista',slip:'orth'},pipe:{name:'Pipe Girl',slip:'diag'},magician:{name:'Prof. Agement «El Mago»',slip:'magic'},eraser:{name:'The Eraser',slip:'eraser'}};

function newGame(opts){
  opts=opts||{};
  const full=opts.mode!=='training';
  const rng=opts.rng||mulberry(opts.seed==null?(Math.random()*4294967296)>>>0:opts.seed);
  const S={cfg:{mode:full?'full':'training',goal:full?12:9,endT:full?16:14,rogues:opts.rogues||1,shift:opts.shift||[]},
    rng,
    pub:{mayhem:[],T:5,step:{},notes:[],noteId:1,recruits:0,immRecruits:{},immCards:[],immDiscard:[],imm:[],
      agents:AGENTS.map(a=>({id:a.id,cell:null,done:false})),slip1:true,slip2Cell:null,slipTrack:[],exposed:[],
      alerts:[],ally:{dolphin:full,punks:full&&hasShift({cfg:{shift:opts.shift||[]}},'mindmap'),army:full&&hasShift({cfg:{shift:opts.shift||[]}},'psychicnet')},darkLeft:full&&hasShift({cfg:{shift:opts.shift||[]}},'mindmap'),startKnown:!full,round:1,rturn:1,log:[]},
    sec:{escort:null},rec:{mw:{avail:hasShift({cfg:{shift:opts.shift||[]}},'mindwipe')&&full,cell:null},rhmCells:{},psi:null,dw:null,db:null,card:null,path:[],hand:[],slip3Got:false,slip3Used:false,slip2Got:false,slip2Used:false,slip1Used:false,pending:0},
    deck:[],phase:'setup',setup:null,turn:null,act:null,pend:null,winner:null,why:null,ev:[]};
  if(full&&hasShift(S,'perrier'))S.pub.perrier=[];
  if(full&&hasShift(S,'tripwire')){S.pub.tw=null;S.pub.twLast=0;}
  if(full&&hasShift(S,'oi')){S.pub.oi=null;S.pub.umb=[];S.pub.umbGot=0;S.pub.umbUsed=false;S.pub.oiF=null;}
  if(full&&hasShift(S,'homemaker')){S.pub.hm=null;S.pub.hmOn=true;S.pub.chaos=[];}
  if(full&&hasShift(S,'mentalblast')){S.pub.mbSupply=['U','D','L','R'];S.pub.mb=[];}
  if(full&&hasShift(S,'mindweb'))S.cfg.goal=13;
  if(full&&hasShift(S,'dreamwalker')){S.pub.dwOn=true;S.pub.searches=[];}
  S.deck=shuffle([...Array(16).keys()],rng);
  const seq=[];
  if(full){const n=S.cfg.rogues;let k=0;const seats=['R'];for(let i=1;i<=n;i++)seats.push('A'+i);
    for(let i=0;i<5;i++)seq.push({k:'mayhem',who:seats[k++%seats.length]});}
  seq.push({k:'rcard',who:'R'});
  if(full&&hasShift(S,'dreamwalker'))seq.push({k:'dw',who:'R'});
  seq.push({k:'rstart',who:'R'});
  seq.push({k:'rstep',who:'R',n:2},{k:'rstep',who:'R',n:3},{k:'rstep',who:'R',n:4},{k:'rstep',who:'R',n:5});
  if(full)for(let i=0;i<4;i++)seq.push({k:'imm',who:'R',i});
  if(full&&hasShift(S,'homemaker'))seq.push({k:'hm',who:'R'});
  if(full&&hasShift(S,'duncan'))seq.push({k:'agsub',who:'A',id:'duncan'});
  if(full&&hasShift(S,'perrier'))seq.push({k:'agsub',who:'A',id:'perrier'});
  for(let a=0;a<4;a++)seq.push({k:'agent',who:'A',a});
  if(full)seq.push({k:'slip2',who:'A'});
  if(full&&hasShift(S,'oi')){seq.push({k:'oi',who:'R'},{k:'umb',who:'R',n:0},{k:'umb',who:'R',n:1});}
  if(full&&hasShift(S,'mayhem'))seq.push({k:'slip3',who:'A'});
  S.setup={seq,i:0};
  return S;
}
// ---- eventos
function ev(S,e){e.T=S.pub.T;e.i=S.ev.length;S.ev.push(e);
  if(e.t==='immmove'&&S.pub.net!=null&&S.pub.net===e.to){S.pub.net=null;const x={t:'netremoved',cell:e.to,vis:'pub',T:S.pub.T,i:S.ev.length};S.ev.push(x);}
  return e;}
const chebD=(a,b)=>{const [r,c]=rc(a),[r2,c2]=rc(b);return Math.max(Math.abs(r-r2),Math.abs(c-c2));};
function netZone(S,c){if(S.pub.net==null)return false;const [r,k]=rc(c),[r2,k2]=rc(S.pub.net);return Math.abs(r-r2)+Math.abs(k-k2)<=1;}
function visited(S,c){return S.rec.path.includes(c);}
function recCur(S){return S.rec.path[S.rec.path.length-1];}
function pathIndexOf(S,c){return S.rec.path.indexOf(c);} // 0-based; número escrito = +1
function circled(S,cell,atLen){ // características rodeadas de la casilla para el reclutador (no expuestas antes de atLen)
  const out=[];for(const f of FEATS[cell]){ if(!S.rec.hand.includes(f))continue; const ex=S.pub.exposed.find(e=>e.f===f); if(ex&&ex.at<=atLen)continue; out.push(f);} return out;}
function circledNow(S,cell){return circled(S,cell,S.rec.path.length);}
function lineCells(a,b){const [r1,c1]=rc(a),[r2,c2]=rc(b),dr=Math.sign(r2-r1),dc=Math.sign(c2-c1),n=Math.max(Math.abs(r2-r1),Math.abs(c2-c1)),o=[a];
  if(r1!==r2&&c1!==c2&&Math.abs(r2-r1)!==Math.abs(c2-c1))return[a,b];for(let k=1;k<=n;k++)o.push(idx(r1+dr*k,c1+dc*k));return o;}
function visit(S,cell,viaSetup,slip){
  if(S.pub.tw&&!viaSetup&&S.rec.path.length){const pv=S.rec.path[S.rec.path.length-1];const seq=slip?lineCells(pv,cell):[pv,cell];for(let q=1;q<seq.length;q++)if(S.pub.tw.region[seq[q-1]]!==S.pub.tw.region[seq[q]])S.rec.twCross=(S.rec.twCross||0)+1;}
  S.rec.path.push(cell);
  const n=(netZone(S,cell)||S.rec.rhmCells[cell]!=null)?0:circledNow(S,cell).length; // se cuenta al visitar (Psychic Net y RHM lo anulan)
  S.rec.pending+=n;
  if(cell===S.pub.slip2Cell) S.rec.slip2Got=true;
  if(S.pub.slip3Cell!=null&&cell===S.pub.slip3Cell) S.rec.slip3Got=true;
  return n;}
function totalRecruits(S){return S.pub.recruits+Object.keys(S.pub.immRecruits).length;}
function immAt(S,c){return S.pub.imm.indexOf(c);}
function immOccupied(S,c){return S.pub.imm.includes(c);}
function immFeatureBlocked(S,f){return S.pub.imm.some(c=>c!=null&&FEATS[c].includes(f));}

// ---------- decisión actual y acciones legales ----------
function decision(S){
  if(S.winner)return{kind:'end'};
  if(S.phase==='setup'){const s=S.setup.seq[S.setup.i];return setupDecision(S,s);}
  if(S.pend)return pendDecision(S);
  if(S.phase==='R')return{kind:'rturn',who:'R',acts:rActions(S)};
  if(S.phase==='A')return{kind:'aturn',who:'A',acts:aActions(S)};
  return{kind:'none'};
}
function setupDecision(S,s){
  switch(s.k){
    case 'mayhem':{const o=ALL_EDGES.filter(e=>mayhemLegal(S,e[0],e[1]));return{kind:'mayhem',who:s.who,opts:o};}
    case 'dw':{const o=[];for(let i=0;i<N;i++)o.push(i);return{kind:'dw',who:'R',opts:o};}
    case 'rcard':return{kind:'rcard',who:'R',opts:cardPool(S)};
    case 'rstart':{const o=[];for(let i=0;i<N;i++)if(hasPath4(S,i))o.push(i);return{kind:'rstart',who:'R',opts:o};}
    case 'rstep':{const rem=5-s.n;const o=recStepOptions(S).filter(c=>canFinish(S,c,rem));return{kind:'rstep',who:'R',n:s.n,opts:o};}
    case 'imm':{const o=[];for(let i=0;i<N;i++)if(!isEdge(i)&&!S.pub.imm.includes(i)){if(hasShift(S,'homemaker')&&TEMPLE[i]&&!TEMPLES.some(t=>t!==i&&!S.pub.imm.includes(t)))continue;o.push(i);}return{kind:'imm',who:'R',i:s.i,opts:o};}
    case 'agsub':return{kind:'agsub',who:'A',id:s.id,opts:S.pub.agents.map((g,i)=>i).filter(i=>['meru','lyme','bill','dusty'].includes(S.pub.agents[i].id))};
    case 'oi':return{kind:'oi',who:'R',f:S.pub.oiF,opts:[...Array(N).keys()].filter(c=>FEATS[c].includes(S.pub.oiF))};
    case 'umb':return{kind:'umb',who:'R',f:S.pub.oiF,n:s.n,opts:[...Array(N).keys()].filter(c=>FEATS[c].includes(S.pub.oiF)&&c!==S.pub.oi&&!S.pub.umb.includes(c))};
    case 'hm':return{kind:'hm',who:'R',opts:TEMPLES.filter(c=>!S.pub.imm.includes(c))};
    case 'agent':{const o=[];for(let i=0;i<N;i++)if(isEdge(i))o.push(i);return{kind:'agent',who:'A',a:s.a,opts:o};}
    case 'slip3':{const adj=t=>{const [tr,tc]=rc(t),[r,c]=rc(S.pub.slip2Cell);return Math.max(Math.abs(tr-r),Math.abs(tc-c))===1;};const t1=TEMPLES.find(adj);const oth=TEMPLES.find(t=>t!==t1)!=null?TEMPLES.find(t=>t!==t1):TEMPLES[0];const o=[];for(let i=0;i<N;i++){if(TEMPLE[i]||i===S.pub.slip2Cell)continue;const [r,c]=rc(i),[tr,tc]=rc(oth);if(Math.max(Math.abs(tr-r),Math.abs(tc-c))===1)o.push(i);}return{kind:'slip3',who:'A',opts:o};}
    case 'slip2':{const o=[];for(let i=0;i<N;i++){if(TEMPLE[i])continue;const [r,c]=rc(i);if(TEMPLES.some(t=>{const [tr,tc]=rc(t);return Math.max(Math.abs(tr-r),Math.abs(tc-c))===1;}))o.push(i);}return{kind:'slip2',who:'A',opts:o};}
  }
}
function hasPath4(S,start){ // existe camino de 4 pasos desde start (con Mayhem ya colocado)
  const vis=new Set([start]);
  const dfs=(c,d)=>{if(d===4)return true;for(const n of stepNbrs(S,c)){if(vis.has(n))continue;vis.add(n);if(dfs(n,d+1))return true;vis.delete(n);}return false;};
  return dfs(start,0);}
function canFinish(S,cell,rem){ if(rem<=0)return true; const vis=new Set(S.rec.path);vis.add(cell);
  const dfs=(c,d)=>{if(d===rem)return true;for(const n of stepNbrs(S,c)){if(vis.has(n))continue;vis.add(n);if(dfs(n,d+1))return true;vis.delete(n);}return false;};
  return dfs(cell,0);}
function recStepOptions(S){const cur=recCur(S);return stepNbrs(S,cur).filter(n=>!visited(S,n));}
function slipTargets(S){const cur=recCur(S),[r,c]=rc(cur),out=[];
  if(S.rec.card==='magician'){const res=[];const fs=FEATS[cur]; // FAQ: elige dirección y cualquier casilla de esa línea que comparta característica (puede saltarse coincidencias previas)
    for(const [dr,dc] of ORTH.concat(DIAG)){for(let k=1;;k++){const r2=r+dr*k,c2=c+dc*k;if(!inb(r2,c2))break;const j=idx(r2,c2);if(visited(S,j)||TEMPLE[j])continue;
      if(FEATS[j].some(f=>fs.includes(f))&&!res.includes(j))res.push(j);}}
    return res;}
  if(S.rec.card==='eraser'){const res=[];for(const [dr,dc] of ORTH){let cr=r,cc=c;while(true){const nr=cr+dr,nc=cc+dc;if(!inb(nr,nc))break;if(blocked(S,idx(cr,cc),idx(nr,nc)))break;cr=nr;cc=nc;}
      if(cr===r&&cc===c)continue;const j=idx(cr,cc);if(!visited(S,j))res.push(j);}return res;}
  const dirs=S.rec.card==='karl'?ORTH:DIAG;
  for(const [dr,dc] of dirs){const r2=r+2*dr,c2=c+2*dc;if(inb(r2,c2)){const j=idx(r2,c2);if(!visited(S,j))out.push(j);}}
  return out;}
function slipTokens(S){const o=[];if(S.pub.slip1&&!S.rec.slip1Used)o.push('main');if(S.rec.slip2Got&&!S.rec.slip2Used)o.push('board');if(S.rec.slip3Got&&!S.rec.slip3Used)o.push('board3');return o;}
function recMoves(S){ // movimientos posibles para la acción del Reclutador
  const out=[];for(const n of recStepOptions(S))out.push({t:'step',to:n});
  const toks=slipTokens(S);for(const tk of toks)for(const to of slipTargets(S))out.push({t:'slip',to,tok:tk});
  return out;}
function immMovesOf(S,i){const c=S.pub.imm[i];if(c==null)return[];return immNbrs(S,c).filter(n=>!S.pub.imm.includes(n));}
function immAllMoves(S){const o=[];S.pub.imm.forEach((c,i)=>{for(const to of immMovesOf(S,i))o.push({i,to});});return o;}
function lymeAg(S){return S.pub.agents.find(g=>g.id==='lyme');}
function lymeCell(S){const g=lymeAg(S);return S.cfg.mode==='full'&&g&&!g.mw?g.cell:null;}
function immEffective(S,c){ // ¿cuenta este Inmortal para reclutar? (Bloqueo Mental de Lyme)
  const l=lymeCell(S);if(l==null)return true;return !(c===l||orthAdj(c,l)&&true);}
function lymeBlocks(S,c){const g=lymeAg(S);const l=g?g.cell:null;if(l==null||g.mw)return false;return c===l||orthAdj(c,l);}
function contactOptions(S){ // tarjetas con las que se puede reclutar ahora
  if(S.cfg.mode!=='full')return[];const o=[];
  for(const f of S.pub.immCards){
    const cells=[];S.pub.imm.forEach(c=>{if(c!=null&&!lymeBlocks(S,c)&&!netZone(S,c)&&FEATS[c].includes(f))cells.push(c);});
    if(cells.length>=2)o.push(f);}
  return o;}
function extraOptions(S){ // casillas visitadas válidas para colocar STEP
  const o=[];for(const c of S.rec.path){if(S.pub.step[c])continue;if(S.pub.notes.some(n=>n.cell===c&&n.conf))continue;o.push(c);}return o;}
function rActions(S){
  const t=S.turn,acts=[];
  if(!t.acted)acts.push(...recMoves(S));
  if(S.cfg.mode==='full'){
    const im=immAllMoves(S);
    if(t.imm===0&&!t.inq&&hasShift(S,'oi'))for(const m of windMoves(S))acts.push({t:'wind',i:m.i,to:m.to});
    if(hasShift(S,'homemaker')&&t.stepElim&&!t.hmDone&&S.pub.hm!=null)for(const to of hmReach(S))acts.push({t:'hm',to});
    if(t.imm===0&&!t.inq&&im.length)acts.push(...im.map(m=>({t:'imm',i:m.i,to:m.to})));
    if(t.imm===0&&!t.inq&&hasShift(S,'rhm')&&S.pub.imm[0]!=null)for(const to of rhmReach(S))acts.push({t:'rhm',to});
    if((t.imm===1||t.inq)&&!t.extra&&im.length&&extraOptions(S).length)acts.push({t:'extra'});
    for(const f of contactOptions(S))acts.push({t:'contact',f});
    if(hasShift(S,'escort')&&S.sec.escort){
      if(t.imm===0&&!t.inq)acts.push({t:'inquire'});
      if(t.lastImm!=null&&!t.elimI&&S.pub.agents.some(g=>g.cell===t.lastImm))acts.push({t:'elim',via:'imm'});
      if(t.stepElim&&!t.elimS&&S.pub.agents.some(g=>g.cell===S.rec.path[S.rec.path.length-1]))acts.push({t:'elim',via:'step'});}
    const mustImm=t.imm===0&&!t.inq&&(im.length>0||(hasShift(S,'oi')&&windMoves(S).length>0)||(hasShift(S,'rhm')&&S.pub.imm[0]!=null&&rhmReach(S).length>0));
    if(t.acted&&!mustImm)acts.push({t:'end'});
  } else if(t.acted)acts.push({t:'end'});
  return acts;}
function pendDecision(S){const p=S.pend;
  if(p.k==='maploc'){const st=S.rec.path[0];const o=[];for(const v of cornerVerts(st))if(vertTouch(v).length===4)o.push(v);return{kind:'maploc',who:'R',opts:o};}
  if(p.k==='rhmc')return{kind:'rhmc',who:'R',cell:p.cell,n:p.n};
  if(p.k==='mwrec')return{kind:'mwrec',who:'A',opts:p.opts,agent:p.agent};
  if(p.k==='chaos')return{kind:'chaos',who:'R',opts:p.opts,cell:p.cell};
  if(p.k==='chaosdir')return{kind:'chaosdir',who:'R',opts:p.opts,agent:p.agent};
  if(p.k==='mbplace')return{kind:'mbplace',who:'R',opts:p.opts,dir:p.dir};
  if(p.k==='army')return{kind:'army',who:'A',cell:p.cell};
  if(p.k==='askans')return{kind:'askans',who:'R',opts:p.eligible,dbOpts:p.dbOpts||[],mwOk:!!p.mwOk,canNone:!!(p.dbOpts&&p.dbOpts.length&&p.eligible.length===0),agent:p.agent,f:p.f};
  if(p.k==='push')return{kind:'push',who:'A',opts:p.opts,agent:p.agent};
  if(p.k==='extra'){return{kind:'extra',who:'R',stepOpts:extraOptions(S),moves:immAllMoves(S)};}
}
function vertTouch(v){const out=[];for(const [dr,dc] of [[-1,-1],[-1,0],[0,-1],[0,0]]){const r=v[0]+dr,c=v[1]+dc;if(inb(r,c))out.push(idx(r,c));}return out;}
function cornerVerts(cell){const [r,c]=rc(cell);return [[r,c],[r,c+1],[r+1,c],[r+1,c+1]];}
function cardPool(S){const p=['karl','pipe'];if(hasShift(S,'distraction'))p.push('magician');if(hasShift(S,'escort'))p.push('eraser');return p;}
const SHIFT_ALIAS={duncan:'mindmap',perrier:'oi'};
// ---- Tripwire: caminos de 6-7 segmentos entre casillas, de borde a borde
const TWV=(r,c)=>r*7+c;
function twSegCells(a,b){ // segmento entre vértices a=[r,c], b=[r,c] -> [cellA,cellB] o null si es del borde
  if(a[0]===b[0]){const r=a[0],c=Math.min(a[1],b[1]);if(r<1||r>ROWS-1)return null;return [idx(r-1,c),idx(r,c)];}
  const c=a[1],r=Math.min(a[0],b[0]);if(c<1||c>COLS-1)return null;return [idx(r,c-1),idx(r,c)];}
const twBoundary=v=>v[0]===0||v[0]===ROWS||v[1]===0||v[1]===COLS;
let TW_CACHE=null;
function twPaths(){if(TW_CACHE)return TW_CACHE;const out=[];
  const dfs=(path,segs)=>{const last=path[path.length-1];
    if(path.length>1&&twBoundary(last)){if(segs.length>=6)out.push(path.map(v=>v.slice()));return;}
    if(segs.length>=7)return;
    for(const [dr,dc] of [[-1,0],[1,0],[0,-1],[0,1]]){const nv=[last[0]+dr,last[1]+dc];if(nv[0]<0||nv[0]>ROWS||nv[1]<0||nv[1]>COLS)continue;
      if(path.some(p=>p[0]===nv[0]&&p[1]===nv[1]))continue;const sc=twSegCells(last,nv);if(!sc)continue;
      path.push(nv);segs.push(sc);dfs(path,segs);path.pop();segs.pop();}};
  for(let r=0;r<=ROWS;r++)for(let c=0;c<=COLS;c++)if(twBoundary([r,c]))dfs([[r,c]],[]);
  // cada camino aparece dos veces (ambos sentidos): quedarse con una
  const seen=new Set(),res=[];for(const p of out){const k=JSON.stringify(p),k2=JSON.stringify(p.slice().reverse());if(seen.has(k)||seen.has(k2))continue;seen.add(k);res.push(p);}
  TW_CACHE=res;return res;}
function twEdges(verts){const e=[];for(let i=0;i+1<verts.length;i++){const sc=twSegCells(verts[i],verts[i+1]);e.push(ekey(sc[0],sc[1]));}return e;}
function twRegion(edges){const reg=new Array(N).fill(-1);let k=0;
  for(let s=0;s<N;s++){if(reg[s]>=0)continue;reg[s]=k;const st=[s];while(st.length){const u=st.pop();const [r,c]=rc(u);for(const [dr,dc] of ORTH){const r2=r+dr,c2=c+dc;if(!inb(r2,c2))continue;const v=idx(r2,c2);if(reg[v]>=0)continue;if(edges.includes(ekey(u,v)))continue;reg[v]=k;st.push(v);}}k++;}
  return reg;}
function twValid(verts){if(!Array.isArray(verts)||verts.length<7||verts.length>8)return false;const ps=twPaths();const k=JSON.stringify(verts),k2=JSON.stringify(verts.slice().reverse());return ps.some(p=>{const q=JSON.stringify(p);return q===k||q===k2;});}
function hasShift(S,k){k=SHIFT_ALIAS[k]||k;return S.cfg.shift&&S.cfg.shift.indexOf(k)>=0;}
function aActions(S){
  const a=S.act,acts=[];
  if(!a){S.pub.agents.forEach((g,i)=>{if(!g.done)acts.push({t:'activate',a:i});});return acts;}
  const g=S.pub.agents[a.a],cell=g.cell,full=S.cfg.mode==='full',withImm=full&&immOccupied(S,cell);
  if(hasShift(S,'oi')&&full){const left=2-(a.used||0);
    if(!a.acted&&left>0){for(const to of reach(S,cell,left))if(to!==cell)acts.push({t:'move',to});
      if(S.pub.oi!=null)for(const to of reach(S,S.pub.oi,left))if(to!==S.pub.oi)acts.push({t:'oimove',to});}}
  else if(!a.moved&&!a.acted)for(const to of reach(S,cell,2))if(to!==cell)acts.push({t:'move',to});
  if(!a.acted){
    if(!withImm){
      for(const f of FEATS[cell])if(!(full&&immFeatureBlocked(S,f)))acts.push({t:'ask',f,dolphin:false});
      if(S.pub.ally.dolphin)for(const f of FEATS[cell])if(!(full&&immFeatureBlocked(S,f)))acts.push({t:'ask',f,dolphin:true});
      if(S.pub.darkLeft&&g.id==='meru'&&!g.mw&&FEATS[cell].length===2&&FEATS[cell].every(f=>!(full&&immFeatureBlocked(S,f))))acts.push({t:'ask',both:true});
      if(S.pub.step[cell]&&!S.pub.dwOn&&!g.mw)acts.push({t:'reveal'});
      if(g.id==='duncan'&&!g.mw&&!S.pub.dwOn){const [r0,c0]=rc(cell);for(const [dr,dc] of ORTH)for(let k=1;k<=2;k++){const r2=r0+dr*k,c2=c0+dc*k;if(!inb(r2,c2))break;const j=idx(r2,c2);if(S.pub.step[j])acts.push({t:'reveal',at:j});}}
      if(!g.mw){if(hasShift(S,'distraction')){for(let f=0;f<16;f++)acts.push({t:'capture',f});}else acts.push({t:'capture'});}
      if(!g.mw&&hasShift(S,'oi')&&S.pub.umbGot>=2&&!S.pub.umbUsed){if(hasShift(S,'distraction')){for(let f=0;f<16;f++)acts.push({t:'capture',f,umb:true});}else acts.push({t:'capture',umb:true});}
      if(full&&g.id==='meru'&&!g.mw)acts.push({t:'cross'});
    }
    if(full&&withImm&&!g.mw)for(let f=0;f<16;f++)acts.push({t:'shake',f});
  }
  if(full&&!a.free){
    if(g.id==='bill'&&!g.mw){for(const m of billMoves(S))acts.push({t:'bill',i:m.i,to:m.to});}
    if(g.id==='dusty'&&!g.mw){const n=1+S.pub.exposed.length;for(let k=0;k<4;k++){if(k===a.a&&false)continue;
      for(const to of reach(S,S.pub.agents[k].cell,n))if(to!==S.pub.agents[k].cell)acts.push({t:'dusty',a:k,to});}}
  }
  if(g.id==='perrier'&&!g.mw&&S.deck.length){if(!a.perr)acts.push({t:'perrier'});if(a.revealed&&!a.perrB)acts.push({t:'perrier',bonus:true});}
  if(a.mbOffer&&!a.mbDone&&S.pub.mbSupply&&S.pub.mbSupply.length)for(const d of S.pub.mbSupply)acts.push({t:'mb',dir:d});
  if(hasShift(S,'escort')&&S.sec.escort&&!a.wp){S.pub.agents.forEach((y,j)=>{if(j!==a.a&&wpOk(S,cell,y.cell))acts.push({t:'wp',with:j});});}
  if(hasShift(S,'tripwire')&&full&&!S.pub.tw&&!a.acted&&!g.mw)acts.push({t:'tw'});
  if(hasShift(S,'psychicnet')&&S.pub.net==null&&!a.acted)acts.push({t:'net'});
  if(S.pub.ally.punks){S.pub.agents.forEach((x,k)=>{S.pub.agents.forEach((y,j)=>{if(j!==k&&x.cell!==y.cell&&y.cell!=null&&!(S.pub.chaos&&S.pub.chaos.includes(y.cell)))acts.push({t:'punks',a:k,to:y.cell});});});}
  if(hasShift(S,'dreamwalker')&&S.pub.dwOn&&a.asked&&!a.searched){for(const v of cornerVerts(cell))if(vertTouch(v).length===4)acts.push({t:'search',v});}
  if(hasShift(S,'mindweb')&&!S.pub.mwUsed&&a.revealed){for(const v of cornerVerts(cell))acts.push({t:'mindweb',v});}
  if(hasShift(S,'mayhem')&&!S.pub.blueUsed&&!a.addMay){for(const e of ALL_EDGES)if(!S.pub.mayhem.includes(ekey(e[0],e[1])))acts.push({t:'addmayhem',a:e[0],b:e[1]});}
  acts.push({t:'endact'});
  return acts;}
function wpOk(S,c1,c2){if(c1==null||c2==null)return false;if(c1===c2)return true;const [r1,k1]=rc(c1),[r2,k2]=rc(c2);const dr=Math.abs(r1-r2),dc=Math.abs(k1-k2);
  if(dr+dc===1)return !blocked(S,c1,c2);if(dr===1&&dc===1)return !!(TEMPLE[c1]||TEMPLE[c2]);return false;}
function rhmReach(S){const c=S.pub.imm[0];if(c==null)return[];const [r,k]=rc(c),o=[];
  for(let r2=0;r2<ROWS;r2++)for(let k2=0;k2<COLS;k2++){const d=Math.abs(r2-r)+Math.abs(k2-k);if(d<1||d>2)continue;const j=idx(r2,k2);if(S.pub.imm.includes(j))continue;o.push(j);}
  return o;}
function hmReach(S){const c=S.pub.hm;if(c==null)return[];const [r,k]=rc(c),o=[];
  for(const [dr,dc] of ORTH){const r2=r+dr,k2=k+dc;if(inb(r2,k2)){const j=idx(r2,k2);if(!S.pub.imm.includes(j))o.push(j);}}
  for(const [dr,dc] of DIAG){const r2=r+dr,k2=k+dc;if(inb(r2,k2)){const j=idx(r2,k2);if((TEMPLE[c]||TEMPLE[j])&&!S.pub.imm.includes(j))o.push(j);}}
  return o;}
function checkHM(S){if(S.pend||S.pub.hm==null)return;const c=S.pub.hm;const k=S.pub.agents.findIndex(g=>g.cell===c);if(k<0)return;
  const [r,cc]=rc(c),o=[];for(const r0 of [r-1,r])for(const c0 of [cc-1,cc])if(r0>=0&&c0>=0&&r0+1<ROWS&&c0+1<COLS)o.push([r0+1,c0+1]);
  ev(S,{t:'hmhit',a:k,cell:c,vis:'pub'});
  if(o.length===1){S.pend={k:'chaos',opts:o,cell:c,agent:k};doPend(S,{v:o[0]});}else S.pend={k:'chaos',opts:o,cell:c,agent:k};}
function chaosMove(S,k){const g=S.pub.agents[k],ch=S.pub.chaos,[r,c]=rc(g.cell),cand=[];
  for(const [dr,dc] of ORTH){let n=1;while(true){const r2=r+dr*n,c2=c+dc*n;if(!inb(r2,c2))break;const j=idx(r2,c2);if(!ch.includes(j)){cand.push({to:j,n});break;}n++;}}
  if(!cand.length)return;const mn=Math.min(...cand.map(x=>x.n));const o=cand.filter(x=>x.n===mn).map(x=>x.to);
  if(o.length===1){const from=g.cell;g.cell=o[0];ev(S,{t:'agentmove',a:k,to:o[0],from,chaos:true,vis:'pub'});checkHM(S);}else S.pend={k:'chaosdir',opts:o,agent:k};}
function distAg(S,from,to,k){const seen=new Map([[from,0]]);let fr=[from];for(let d=1;d<=k;d++){const nx=[];for(const u of fr)for(const v of stepNbrs(S,u))if(!seen.has(v)&&!(S.pub.chaos&&S.pub.chaos.includes(v))){if(v===to)return d;seen.set(v,d);nx.push(v);}fr=nx;}return from===to?0:null;}
function oiArrive(S){const c=S.pub.oi;if(c==null)return;const k=S.pub.umb.indexOf(c);if(k<0)return;S.pub.umb.splice(k,1);S.pub.umbGot++;ev(S,{t:'umbget',cell:c,n:S.pub.umbGot,vis:'pub'});
  if(S.pub.umbGot>=2){S.pub.oi=null;ev(S,{t:'oiout',cell:c,vis:'pub'});}}
function windMoves(S){const o=S.pub.oi;if(o==null)return[];const [r,c]=rc(o),res=[];
  S.pub.imm.forEach((ic,i)=>{if(ic==null||ic===o)return;const [r2,c2]=rc(ic);let dr=0,dc=0;if(r2===r)dc=Math.sign(c2-c);else if(c2===c)dr=Math.sign(r2-r);else return;
    const to=idx(r+dr,c+dc);if(blocked(S,o,to))return;res.push({i,to});});return res;}
function billMoves(S){const bg=S.pub.agents.find(g=>g.id==='bill');if(!bg||bg.cell==null)return[];const cell=bg.cell,o=[];
  S.pub.imm.forEach((c,i)=>{if(c==null||c===cell||!orthAdj(c,cell))return;
    for(const n of orthNbrsNoBlock(S,c))if(!S.pub.imm.includes(n))o.push({i,to:n});});return o;}

// ---------- aplicar acciones ----------
function setNoteConf(S,cell,text){const n={id:S.pub.noteId++,cell,conf:true,text:text};S.pub.notes.push(n);trimNotes(S);return n;}
function trimNotes(S){while(S.pub.notes.length>15){const k=S.pub.notes.findIndex(n=>!n.conf);if(k<0)break;S.pub.notes.splice(k,1);}}
function addNote(S,cell,text){if(S.pub.notes.length>=15)return null;const n={id:S.pub.noteId++,cell,conf:false,text:text||''};S.pub.notes.push(n);return n;}
function removeNote(S,id){const k=S.pub.notes.findIndex(n=>n.id===id&&!n.conf);if(k>=0)S.pub.notes.splice(k,1);}
function moveNote(S,id,cell){const n=S.pub.notes.find(n=>n.id===id&&!n.conf);if(n)n.cell=cell;}
function win(S,who,why){if(S.winner)return;S.winner=who;S.why=why;ev(S,{t:'win',who,why,vis:'pub'});}
function advanceTime(S,slipTok){
  S.pub.T++;ev(S,{t:'time',T:S.pub.T,vis:'pub'});
  if(slipTok){S.pub.slipTrack.push({T:S.pub.T,tok:slipTok});}
  if(S.pub.T>=S.cfg.endT){win(S,'R','evade');return;}
  if(S.pub.T===9&&hasShift(S,'mindmap')){S.pend={k:'maploc'};}
  if(S.pub.T%2===1&&S.pub.T>=7){const n=S.rec.pending;S.rec.pending=0;S.pub.recruits+=n;S.pub.alerts.push({T:S.pub.T,n});
    ev(S,{t:'alert',T:S.pub.T,n,vis:'pub'});
    if(S.pub.tw){const hi=S.rec.path.length;ev(S,{t:'twalert',T:S.pub.T,n:S.rec.twCross||0,lo:S.pub.twLast,hi,vis:'pub'});S.pub.twLast=hi;S.rec.twCross=0;}
    if(totalRecruits(S)>=S.cfg.goal)win(S,'R','recruits');}
}
function endRTurn(S){
  const slipTok=S.turn.slipTok;
  if(S.cfg.mode==='full'){while(S.pub.immCards.length<2&&S.deck.length){const f=S.deck.shift();S.pub.immCards.push(f);ev(S,{t:'immdraw',f,vis:'pub'});}}
  advanceTime(S,slipTok);
  if(S.winner)return;
  S.turn=null;S.phase='A';S.act=null;S.aleft=2;
}
function startRTurn(S){S.phase='R';S.turn={acted:false,imm:0,extra:false,slipTok:null};
  if(recMoves(S).length===0){win(S,'A','boxed');}}
function endRound(S){S.pub.agents.forEach(a=>a.done=false);S.pub.round++;}

function act(S,a){ // aplica una acción; devuelve eventos nuevos
  const start=S.ev.length;
  if(S.winner)return[];
  if(S.phase==='setup')doSetup(S,a);
  else if(S.pend){doPend(S,a);if(!S.pend&&S.pendNext){S.pend=S.pendNext;S.pendNext=null;}if(!S.winner)checkHM(S);}
  else if(S.phase==='R')doR(S,a);
  else if(S.phase==='A')doA(S,a);
  return S.ev.slice(start);}
function doSetup(S,a){const s=S.setup.seq[S.setup.i];
  switch(s.k){
    case 'mayhem':S.pub.mayhem.push(ekey(a.a,a.b));ev(S,{t:'mayhem',a:a.a,b:a.b,who:s.who,vis:'pub'});break;
    case 'dw':S.rec.dw=a.to;ev(S,{t:'dwplace',to:a.to,vis:'rec'});break;
    case 'rcard':S.rec.card=a.card;if(hasShift(S,'escort')&&!S.sec.escort){S.sec.escort=shuffle(['animal','decoy1','decoy2','decoy3'],S.rng);}if(hasShift(S,'psiscan')){const un=cardPool(S).filter(k=>k!==a.card);const nums=shuffle([1,2,3,4],S.rng);S.rec.psi=un.map((k,i)=>({card:k,num:nums[i],out:false}));S.pub.psiOut=[];}ev(S,{t:'rcard',vis:'rec',card:a.card});
      // el reclutador roba 3 características
      S.rec.hand=S.deck.splice(0,3);break;
    case 'rstart':S.rec.path=[a.to];S.rec.pending+=0;
      S.rec.pending+=circledNow(S,a.to).length;ev(S,{t:'rstart',to:a.to,vis:'rec'});
      if(S.cfg.mode==='training'){S.pub.notes.push({id:S.pub.noteId++,cell:a.to,conf:true,text:'1'});ev(S,{t:'startnote',to:a.to,vis:'pub'});}
      break;
    case 'rstep':visit(S,a.to,true);ev(S,{t:'rstep',to:a.to,vis:'rec'});
      if(s.n===5){const n=S.rec.pending;S.rec.pending=0;S.pub.recruits+=n;S.pub.alerts.push({T:5,n});ev(S,{t:'alert',T:5,n,vis:'pub'});
        if(totalRecruits(S)>=S.cfg.goal)win(S,'R','recruits');}
      break;
    case 'imm':S.pub.imm.push(a.to);ev(S,{t:'immplace',to:a.to,vis:'pub'});break;
    case 'hm':S.pub.hm=a.to;ev(S,{t:'hmplace',to:a.to,vis:'pub'});break;
    case 'agsub':S.pub.agents[a.to].id=s.id;ev(S,{t:'agsub',a:a.to,id:s.id,vis:'pub'});break;
    case 'oi':S.pub.oi=a.to;ev(S,{t:'oiplace',to:a.to,f:S.pub.oiF,vis:'pub'});break;
    case 'umb':S.pub.umb.push(a.to);ev(S,{t:'umbplace',to:a.to,vis:'pub'});break;
    case 'agent':S.pub.agents[s.a].cell=a.to;ev(S,{t:'agentplace',a:s.a,to:a.to,vis:'pub'});break;
    case 'slip3':S.pub.slip3Cell=a.to;ev(S,{t:'slip3place',to:a.to,vis:'pub'});break;
    case 'slip2':S.pub.slip2Cell=a.to;ev(S,{t:'slip2place',to:a.to,vis:'pub'});
      for(let i=0;i<2;i++){const f=S.deck.shift();S.pub.immCards.push(f);ev(S,{t:'immdraw',f,vis:'pub'});}
      if(hasShift(S,'oi')){const f=S.deck.shift();S.pub.oiF=f;ev(S,{t:'oidraw',f,vis:'pub'});}
      break;}
  S.setup.i++;
  if(S.setup.i>=S.setup.seq.length){S.setup=null;if(!S.winner)startRTurn(S);}
}
function doR(S,a){doR0(S,a);if(!S.winner)checkHM(S);}
function doR0(S,a){const t=S.turn;
  switch(a.t){
    case 'step':visit(S,a.to);t.acted=true;t.stepElim=true;ev(S,{t:'rmove',kind:'step',to:a.to,vis:'rec'});break;
    case 'slip':{visit(S,a.to,false,true);t.acted=true;t.slipTok=a.tok;if(a.tok==='main'){S.rec.slip1Used=true;S.pub.slip1=false;}else if(a.tok==='board3')S.rec.slip3Used=true;else S.rec.slip2Used=true;
      ev(S,{t:'rmove',kind:'slip',to:a.to,vis:'rec'});break;}
    case 'imm':{const m=S.pub.imm[a.i];S.pub.imm[a.i]=a.to;t.imm=1;t.lastImm=a.to;t.elimI=false;ev(S,{t:'immmove',i:a.i,from:m,to:a.to,vis:'pub'});break;}
    case 'wind':{t.imm=1;t.lastImm=null;const from=S.pub.oi;S.pub.oi=a.to;ev(S,{t:'oiwind',i:a.i,from,to:a.to,vis:'pub'});oiArrive(S);break;}
    case 'hm':{t.hmDone=true;const from=S.pub.hm;S.pub.hm=a.to;ev(S,{t:'hmmove',from,to:a.to,vis:'pub'});break;}
    case 'rhm':{const m=S.pub.imm[0];S.pub.imm[0]=a.to;t.imm=1;t.lastImm=a.to;ev(S,{t:'immmove',i:0,from:m,to:a.to,rhm:true,vis:'pub'});
      t.elimI=false;
      if(!visited(S,a.to)&&S.rec.rhmCells[a.to]==null&&!lymeBlocks(S,a.to)&&!netZone(S,a.to)){const n=circledNow(S,a.to).length;if(n>0)S.pend={k:'rhmc',cell:a.to,n};}
      break;}
    case 'inquire':{t.inq=true;t.imm=1;const ag=S.sec.escort.indexOf('animal');const fs=FEATS[S.pub.agents[ag].cell];const yes=S.pub.imm.some(c=>c!=null&&FEATS[c].some(f=>fs.includes(f)));ev(S,{t:'inquire',yes,vis:'pub'});break;}
    case 'elim':{if(a.via==='imm')t.elimI=true;else t.elimS=true;const cell=a.via==='imm'?t.lastImm:S.rec.path[S.rec.path.length-1];const j=S.pub.agents.findIndex(g=>g.cell===cell);
      ev(S,{t:'elimtry',via:a.via,cell,a:j,vis:'pub'});
      if(S.sec.escort[j]==='animal'){ev(S,{t:'elimhit',a:j,vis:'pub'});win(S,'R','eliminate');break;}
      ev(S,{t:'elimmiss',a:j,card:S.sec.escort[j],vis:'pub'});const cur=S.rec.path[S.rec.path.length-1];const n=S.rec.path.length;setNoteConf(S,cur,String(n));ev(S,{t:'reveal',cell:cur,time:n,elim:true,vis:'pub'});break;}
    case 'extra':S.pend={k:'extra'};break;
    case 'contact':{const f=a.f;S.pub.immRecruits[f]=1;S.pub.immCards=S.pub.immCards.filter(x=>x!==f);S.pub.immDiscard.push(f);
      ev(S,{t:'contact',f,vis:'pub'});if(totalRecruits(S)>=S.cfg.goal)win(S,'R','recruits');break;}
    case 'end':endRTurn(S);break;}
}
function doPend(S,a){const p=S.pend;
  if(p.k==='maploc'){S.pend=null;S.pub.mapLoc=a.v;ev(S,{t:'maploc',v:a.v,vis:'pub'});return;}
  if(p.k==='rhmc'){S.pend=null;if(a.ok){S.rec.pending+=p.n;S.rec.rhmCells[p.cell]=S.pub.T;ev(S,{t:'rhmcontact',cell:p.cell,n:p.n,vis:'rec'});}else ev(S,{t:'rhmskip',cell:p.cell,vis:'rec'});return;}
  if(p.k==='mwrec'){S.pend=null;const g=S.pub.agents[p.agent];g.mw=false;g.cell=a.to;ev(S,{t:'mwrecover',a:p.agent,to:a.to,vis:'pub'});return;}
  if(p.k==='chaos'){S.pend=null;const v=a.v;const blk=[];for(const [dr,dc] of [[-1,-1],[-1,0],[0,-1],[0,0]])blk.push(idx(v[0]+dr,v[1]+dc));S.pub.chaos=blk;S.pub.hm=null;
    ev(S,{t:'chaos',cells:blk,agent:p.agent,vis:'pub'});chaosMove(S,p.agent);return;}
  if(p.k==='chaosdir'){S.pend=null;const from=S.pub.agents[p.agent].cell;S.pub.agents[p.agent].cell=a.to;ev(S,{t:'agentmove',a:p.agent,to:a.to,from,chaos:true,vis:'pub'});checkHM(S);return;}
  if(p.k==='mbplace'){S.pend=null;S.pub.mb.push({cell:a.to,dir:p.dir});ev(S,{t:'mbplace',cell:a.to,dir:p.dir,vis:'pub'});return;}
  if(p.k==='army'){S.pend=null;if(a.use){S.pub.ally.army=false;const i=S.pub.imm.indexOf(p.cell);S.pub.imm[i]=null;ev(S,{t:'army',i,cell:p.cell,vis:'pub'});}else if(p.opts.length)S.pend={k:'push',opts:p.opts,agent:p.agent,cell:p.cell};return;}
  if(p.k==='askans'){S.pend=null;
    if(a.to==null){ev(S,{t:'nostep',f:p.f,vis:'pub'});if(p.queue&&p.queue.length)startAsk(S,p.agent,p.queue[0],false,p.queue.slice(1));return;}
    S.pub.step[a.to]=true;if(a.db){S.rec.db=a.to;ev(S,{t:'dbplace',to:a.to,vis:'rec'});}
    if(a.mw){S.rec.mw.avail=false;S.rec.mw.cell=a.to;ev(S,{t:'mwplace',to:a.to,vis:'rec'});}
    ev(S,{t:'stepplace',to:a.to,f:p.f,vis:'pub'});
    if(p.queue&&p.queue.length)startAsk(S,p.agent,p.queue[0],false,p.queue.slice(1));return;}
  if(p.k==='push'){S.pend=null;if(a.to!=null){const i=S.pub.imm.indexOf(p.cell);S.pub.imm[i]=a.to;ev(S,{t:'immmove',i,from:p.cell,to:a.to,push:true,vis:'pub'});}return;}
  if(p.k==='extra'){S.pend=null;if(a.cancel)return;
    S.pub.step[a.at]=true;ev(S,{t:'stepplace',to:a.at,extra:true,vis:'pub'});
    const m=S.pub.imm[a.i];S.pub.imm[a.i]=a.to;S.turn.extra=true;S.turn.lastImm=a.to;S.turn.elimI=false;ev(S,{t:'immmove',i:a.i,from:m,to:a.to,extra:true,vis:'pub'});}
}
const MBD={U:[-1,0],D:[1,0],L:[0,-1],R:[0,1]};
function dirOf(a,b){const [r1,c1]=rc(a),[r2,c2]=rc(b);if(c1===c2&&r2!==r1)return r2<r1?'U':'D';if(r1===r2&&c2!==c1)return c2<c1?'L':'R';return null;}
function hasMark(S,c){return !!S.pub.step[c]||S.pub.notes.some(n=>n.cell===c&&n.conf);}
function mbCands(S,dir){const o=[];const p=S.rec.path;
  for(let k=0;k+1<p.length;k++){if(dirOf(p[k],p[k+1])===dir&&hasMark(S,p[k])&&!S.pub.mb.some(m=>m.cell===p[k])&&!o.includes(p[k]))o.push(p[k]);}
  if(S.rec.db!=null&&!S.pub.mb.some(m=>m.cell===S.rec.db)&&!o.includes(S.rec.db))o.push(S.rec.db);
  return o;}
function dbCells(S,f){if(!hasShift(S,'distraction')||S.rec.db!=null||S.rec.mw.cell!=null)return[];const o=[];for(let c=0;c<N;c++){if(!FEATS[c].includes(f))continue;if(S.pub.step[c])continue;if(S.pub.notes.some(n=>n.cell===c&&n.conf))continue;o.push(c);}return o;}
function startAsk(S,agent,f,dolphin,queue){
  const el=eligibleAsk(S,f);
  if(dolphin){S.pub.ally.dolphin=false;ev(S,{t:'ask',a:agent,f,dolphin:true,vis:'pub'});
    for(const c of el){S.pub.step[c]=true;ev(S,{t:'stepplace',to:c,f,auto:true,vis:'pub'});}
    if(!el.length)ev(S,{t:'nostep',f,vis:'pub'});
  } else {ev(S,{t:'ask',a:agent,f,vis:'pub'});
    const dbo=dbCells(S,f);const mwOk=mwAvail(S)&&el.length>0;
    if(dbo.length||mwOk){S.pend={k:'askans',eligible:el,dbOpts:dbo,mwOk,agent,f,queue};return;}
    if(el.length===0)ev(S,{t:'nostep',f,vis:'pub'});
    else if(el.length===1){S.pub.step[el[0]]=true;ev(S,{t:'stepplace',to:el[0],f,auto:true,vis:'pub'});}
    else{S.pend={k:'askans',eligible:el,agent,f,queue};return;}}
  if(queue&&queue.length)startAsk(S,agent,queue[0],false,queue.slice(1));}
function mwAvail(S){return hasShift(S,'mindwipe')&&S.rec.mw.avail&&S.rec.db==null&&S.rec.mw.cell==null;}
function eligibleAsk(S,f){const o=[];for(const c of S.rec.path){if(!FEATS[c].includes(f))continue;if(S.pub.step[c])continue;if(S.pub.notes.some(n=>n.cell===c&&n.conf))continue;if(!o.includes(c))o.push(c);}return o;}
function doA(S,a){doA0(S,a);if(!S.winner)checkHM(S);}
function doA0(S,a){
  if(!S.act){ if(a.t==='activate'){S.act={a:a.a,moved:false,acted:false,free:false};S.pub.agents[a.a].done=true;ev(S,{t:'activate',a:a.a,vis:'pub'});}return;}
  const A=S.act,g=S.pub.agents[A.a];
  if(S.pub.mbSupply&&(a.t==='reveal'||a.t==='shake'||a.t==='capture'))A.mbOffer=true;
  switch(a.t){
    case 'mb':{A.mbDone=true;S.pub.mbSupply=S.pub.mbSupply.filter(d=>d!==a.dir);const o=mbCands(S,a.dir);
      ev(S,{t:'mbgive',a:A.a,dir:a.dir,vis:'pub'});
      if(!o.length){ev(S,{t:'mbdiscard',dir:a.dir,marked:S.rec.path.filter(c=>hasMark(S,c)),len:S.rec.path.length,vis:'pub'});}
      else if(o.length===1){S.pub.mb.push({cell:o[0],dir:a.dir});ev(S,{t:'mbplace',cell:o[0],dir:a.dir,auto:true,vis:'pub'});}
      else S.pend={k:'mbplace',dir:a.dir,opts:o};
      break;}
    case 'move':{if(hasShift(S,'oi')){const d=distAg(S,g.cell,a.to,2);A.used=(A.used||0)+(d==null?2:d);}g.cell=a.to;A.moved=true;ev(S,{t:'agentmove',a:A.a,to:a.to,vis:'pub'});break;}
    case 'oimove':{const d=distAg(S,S.pub.oi,a.to,2);A.used=(A.used||0)+(d==null?2:d);A.moved=true;const from=S.pub.oi;S.pub.oi=a.to;ev(S,{t:'oimove',a:A.a,from,to:a.to,vis:'pub'});oiArrive(S);break;}
    case 'ask':{A.acted=true;A.asked=true;
      if(a.both){S.pub.darkLeft=false;ev(S,{t:'darkchannels',a:A.a,vis:'pub'});const fs=FEATS[g.cell].slice();startAsk(S,A.a,fs[0],false,fs.slice(1));}
      else startAsk(S,A.a,a.f,!!a.dolphin,[]);
      break;}
    case 'perrier':{if(a.bonus)A.perrB=true;else A.perr=true;const f=S.deck.shift();S.pub.perrier.push(f);ev(S,{t:'perrier',a:A.a,f,bonus:!!a.bonus,vis:'pub'});break;}
    case 'reveal':{const rcell=a.at!=null?a.at:g.cell;A.acted=true;A.revealed=true;delete S.pub.step[rcell];
      if(S.rec.db===rcell){S.rec.db=null;ev(S,{t:'revealdb',a:A.a,cell:rcell,vis:'pub'});break;}
      const n=pathIndexOf(S,rcell)+1;setNoteConf(S,rcell,String(n));ev(S,{t:'reveal',a:A.a,cell:rcell,time:n,far:a.at!=null,vis:'pub'});
      if(S.rec.mw.cell===rcell){S.rec.mw.cell=null;ev(S,{t:'mwreveal',a:A.a,vis:'pub'});
        if(S.pub.exposed.length>=3)ev(S,{t:'mwsafe',a:A.a,vis:'pub'});else{g.mw=true;ev(S,{t:'mwcaught',a:A.a,cell:g.cell,vis:'pub'});}}
      break;}
    case 'capture':{A.acted=true;
      const okF=a.f==null||S.rec.hand.includes(a.f);
      if(a.umb){S.pub.umbUsed=true;const rc0=recCur(S);const hit=(rc0===g.cell||orthAdj(rc0,g.cell))&&okF;ev(S,{t:'capture',a:A.a,hit,cell:g.cell,f:a.f,umb:true,vis:'pub'});if(hit)win(S,'A','capture');break;}
      if(recCur(S)===g.cell&&okF){ev(S,{t:'capture',a:A.a,hit:true,cell:g.cell,f:a.f,vis:'pub'});win(S,'A','capture');}
      else ev(S,{t:'capture',a:A.a,hit:false,cell:g.cell,f:a.f,vis:'pub'});
      break;}
    case 'cross':{A.acted=true;const [r,c]=rc(g.cell),[r2,c2]=rc(recCur(S));
      const yes=(r===r2&&Math.abs(c-c2)<=2)||(c===c2&&Math.abs(r-r2)<=2);
      ev(S,{t:'cross',a:A.a,cell:g.cell,yes,vis:'pub'});break;}
    case 'shake':{A.acted=true;const f=a.f;const hit=S.rec.hand.includes(f)&&!S.pub.exposed.some(e=>e.f===f);
      ev(S,{t:'shake',a:A.a,f,hit,vis:'pub'});
      if(hit){S.pub.exposed.push({f,at:S.rec.path.length});}
      if(S.rec.psi){const num=S.pub.imm.indexOf(g.cell)+1;for(const p of S.rec.psi)if(!p.out&&p.num===num){p.out=true;S.pub.psiOut.push(p.card);ev(S,{t:'psiscan',a:A.a,num,card:p.card,vis:'pub'});}}
      const mwk=hit?S.pub.agents.findIndex(x=>x.mw):-1;
      if(hasShift(S,'rhm')&&S.pub.imm[0]===g.cell){S.pub.imm[0]=null;ev(S,{t:'rhmcaught',a:A.a,cell:g.cell,vis:'pub'});break;}
      const opts=orthNbrsNoBlock(S,g.cell).filter(n=>!S.pub.imm.includes(n)); // el empujón es solo ortogonal
      if(hit&&S.pub.ally.army)S.pend={k:'army',cell:g.cell,opts,agent:A.a};
      else if(opts.length)S.pend={k:'push',opts,agent:A.a,cell:g.cell};
      if(mwk>=0){const mp={k:'mwrec',agent:mwk,opts:[...Array(N).keys()].filter(isEdge)};if(S.pend)S.pendNext=mp;else S.pend=mp;}
      break;}
    case 'bill':{A.free=true;const m=S.pub.imm[a.i];S.pub.imm[a.i]=a.to;ev(S,{t:'immmove',i:a.i,from:m,to:a.to,bill:true,vis:'pub'});break;}
    case 'dusty':{A.free=true;S.pub.agents[a.a].cell=a.to;ev(S,{t:'agentmove',a:a.a,to:a.to,dusty:true,vis:'pub'});break;}
    case 'wp':{A.wp=true;const e=S.sec.escort;const t=e[A.a];e[A.a]=e[a.with];e[a.with]=t;ev(S,{t:'wp',a:A.a,with:a.with,vis:'rog'});break;}
    case 'tw':{let v=a.v;if(!twValid(v)){const ps=twPaths();v=ps[Math.floor((S.rng?S.rng():Math.random())*ps.length)];}const edges=twEdges(v);S.pub.tw={verts:v,edges,region:twRegion(edges)};S.rec.twCross=0;S.pub.twLast=S.rec.path.length;ev(S,{t:'twset',a:A.a,verts:v,len:S.rec.path.length,vis:'pub'});break;}
    case 'net':{S.pub.net=g.cell;ev(S,{t:'net',a:A.a,cell:g.cell,vis:'pub'});break;}
    case 'punks':{S.pub.ally.punks=false;S.pub.agents[a.a].cell=a.to;ev(S,{t:'punks',a:a.a,to:a.to,by:A.a,vis:'pub'});break;}
    case 'search':{A.searched=true;const touch=vertTouch(a.v),dw=S.rec.dw;
      if(touch.includes(dw)){S.pub.dwOn=false;S.pub.searches.push({v:a.v,found:true});ev(S,{t:'search',a:A.a,v:a.v,found:true,vis:'pub'});}
      else{const [dr,dc]=rc(dw);const quad=(dr<a.v[0]?'N':'S')+(dc<a.v[1]?'O':'E');S.pub.searches.push({v:a.v,found:false,quad});ev(S,{t:'search',a:A.a,v:a.v,found:false,quad,vis:'pub'});}
      break;}
    case 'mindweb':{S.pub.mwUsed=true;S.pub.mwV=a.v;const touch=vertTouch(a.v);const placed=[];
      for(const c of touch){if(!visited(S,c))continue;if(S.pub.step[c])continue;if(S.pub.notes.some(n=>n.cell===c&&n.conf))continue;S.pub.step[c]=true;placed.push(c);}
      ev(S,{t:'mindweb',a:A.a,v:a.v,cells:touch,placed,vis:'pub'});break;}
    case 'addmayhem':{A.addMay=true;S.pub.blueUsed=true;S.pub.mayhem.push(ekey(a.a,a.b));S.pub.blueEdge=ekey(a.a,a.b);ev(S,{t:'addmayhem',a:a.a,b:a.b,vis:'pub'});break;}
    case 'endact':{S.act=null;S.aleft--;
      if(S.aleft<=0){
        if(S.rturn2done){}
        if(S.pub.rturn===1){S.pub.rturn=2;startRTurn(S);}
        else{S.pub.rturn=1;endRound(S);startRTurn(S);}
      }
      break;}
  }
}
// lista plana de acciones legales para la decisión actual
function options(S){const d=decision(S);if(!d||d.kind==='end'||d.kind==='none')return[];
  switch(d.kind){
    case 'mayhem':return d.opts.map(e=>({a:e[0],b:e[1]}));
    case 'rcard':return d.opts.map(c=>({card:c}));
    case 'askans':return d.opts.map(to=>({to})).concat((d.dbOpts||[]).map(to=>({to,db:true}))).concat(d.mwOk?d.opts.map(to=>({to,mw:true})):[]).concat(d.canNone?[{to:null}]:[]);
    case 'rstart':case 'rstep':case 'imm':case 'agent':case 'slip2':case 'slip3':case 'dw':case 'mbplace':case 'agsub':case 'hm':case 'oi':case 'umb':case 'chaosdir':case 'mwrec':return d.opts.map(to=>({to}));
    case 'chaos':return d.opts.map(v=>({v}));
    case 'push':return d.opts.map(to=>({to})).concat([{to:null}]);
    case 'maploc':return d.opts.map(v=>({v}));
    case 'army':return [{use:true},{use:false}];
    case 'rhmc':return [{ok:true},{ok:false}];
    case 'extra':{const o=[{cancel:true}];for(const at of d.stepOpts)for(const m of d.moves)o.push({at,i:m.i,to:m.to});return o;}
    case 'rturn':case 'aturn':return d.acts;}
  return[];}
// copia profunda (para simulaciones) sin el rng
function clone(S){const r=S.rng;S.rng=null;const c=JSON.parse(JSON.stringify(S));S.rng=r;c.rng=mulberry((Math.random()*4294967296)>>>0);return c;}
function publicView(S){return JSON.parse(JSON.stringify({cfg:S.cfg,pub:S.pub,phase:S.phase,winner:S.winner,why:S.why}));}

return {rhmReach,twPaths,twEdges,twRegion,twValid,hasShift,distAg,windMoves,hasMark,dirOf,cardPool,ROWS,COLS,N,FEATS,TEMPLE,TEMPLES,FEAT_ES,FEAT_EN,GRID,AGENTS,RCARDS,ALL_EDGES,rc,idx,isEdge,ekey,mayhemLegal,stepNbrs,immNbrs,reach,orthAdj,blocked,
 newGame,decision,options,act,clone,publicView,rActions,aActions,recMoves,recStepOptions,slipTargets,slipTokens,vertTouch,cornerVerts,immAllMoves,immMovesOf,contactOptions,extraOptions,eligibleAsk,
 circled,circledNow,netZone,recCur,visited,totalRecruits,lymeBlocks,immFeatureBlocked,immOccupied,addNote,removeNote,moveNote,mulberry,shuffle,billMoves,hasPath4,orthNbrsNoBlock,orthAdj,
 ORTH,DIAG};
});
