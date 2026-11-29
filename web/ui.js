(function(){
'use strict';
const M=window.MM,A1=window.MMAI1,A2=window.MMAI2,A3=window.MMAI3,AS=window.ASSETS;
const CS=288,FE=M.FEAT_ES;
const $=(s,r)=>(r||document).querySelector(s);
const $$=(s,r)=>[...(r||document).querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const cn=c=>'ABCDEF'[c%6]+(Math.floor(c/6)+1);
const fn=f=>FE[f];
const AG=M.AGENTS,AGCOL=['#f08a2c','#e8d34a','#ec6aa6','#58b86a'],AGKEY=['meru','lyme','bill','dusty'];
const TRAINED=/*TRAINED*/null;
let PROFILE={W:A1.DEFAULT_W.slice(),risk:{k:14,tau:0.10},games:0,recWinsAI:0,rogWinsAI:0,hist:[],bd:{}};
if(TRAINED)PROFILE=Object.assign(PROFILE,JSON.parse(JSON.stringify(TRAINED)),{recWinsAI:0,rogWinsAI:0,hist:[]});
try{const p=JSON.parse(localStorage.getItem('mm_profile_v1')||'null');if(p&&p.W)PROFILE=Object.assign(PROFILE,p);}catch(e){}
function saveProfile(){try{localStorage.setItem('mm_profile_v1',JSON.stringify(PROFILE));}catch(e){}}
const SHIFTS=[['mayhem','Mayhem (✉3)'],['distraction','Caja de Distracción + Mago + Nueva Captura (✉1)'],['dreamwalker','Dreamwalker (✉2)'],['mindweb','Mind Web + 13 reclutas (✉2)'],['mindmap','Mind Map + Dark Channels + Punks (✉3)'],['psiscan','PSI-SCAN (✉5)'],['mentalblast','Mental Blast (✉6)'],['tripwire','Psychic Tripwire (✉1)'],['mindwipe','Mind Wipe + Insurance Agent (✉4)'],['oi','Original Immortal + Lucky Umbrella + Wind Ventriloquism (✉4)'],['homemaker','Homemaker + CHAOS (✉6)'],['rhm','Right-Hand Man + Catch RHM (✉5)'],['escort','Escort Duty + The Eraser + Animal Girl (✉7)'],['psychicnet',"Psychic Net + Dusty's Army (✉7)"]];
let SET={announce:true,labels:false,log:false};
try{Object.assign(SET,JSON.parse(localStorage.getItem('mm_set')||'{}'));}catch(e){}
function saveSet(){try{localStorage.setItem('mm_set',JSON.stringify(SET));}catch(e){}}
const G={S:null,cfg:null,bA:null,bR:null,viewer:'R',secret:true,prompt:null,ui:{sub:null,sel:null,agentSel:null},inbox:[],hist:[],resolve:null,running:false,view:{x:0,y:0,w:1728,h:2016}};
window.G=G;
// ---------------- utilidades DOM ----------------
function h(html){const d=document.createElement('div');d.innerHTML=html.trim();return d.firstChild;}
function modal(title,body,buttons){return new Promise(res=>{const m=h(`<div class="modal"><div><h2>${title}</h2><div class="mb">${body}</div><div class="btns"></div></div></div>`);const bt=$('.btns',m);try{const q=h('<button class="rbq" title="Reglas">📖</button>');q.onclick=e=>{e.stopPropagation();openRules(rbCtx());};m.firstChild.appendChild(q);}catch(e){}
  (buttons||[{t:'OK',v:true,pri:1}]).forEach(b=>{const x=h(`<button class="btn ${b.pri?'pri':''} ${b.cls||''}">${b.t}</button>`);x.onclick=()=>{m.remove();res(b.v);};bt.appendChild(x);});
  document.body.appendChild(m);});}
function toast(t){const x=h(`<div style="position:fixed;left:50%;top:70px;transform:translateX(-50%);background:#000c;border:1px solid #b8860b;padding:8px 12px;border-radius:10px;z-index:50;font-size:13px">${t}</div>`);document.body.appendChild(x);setTimeout(()=>x.remove(),2200);}
const icon=f=>`<img src="${AS.icon[f]}" alt="">`;
// ---------------- texto de eventos ----------------
const MBN={U:'⬆ ARRIBA',D:'⬇ ABAJO',L:'⬅ IZQUIERDA',R:'➡ DERECHA'};
const AGN={meru:'Meru',lyme:'Henry Lyme',bill:'Bill Falls',dusty:'Dusty',duncan:'Duncan',perrier:'Perrier'};
function agName(a){const g=(typeof G!=='undefined'&&G&&G.S)?G.S.pub.agents[a]:null;return g&&g.id?AGN[g.id]:AG[a].name;}
function evText(e,S){
  switch(e.t){
    case 'addmayhem':return `Los Agentes añaden el Mayhem azul (SHIFT) entre ${cn(e.a)} y ${cn(e.b)}.`;
    case 'mayhem':return `Se coloca un Mayhem entre ${cn(e.a)} y ${cn(e.b)}.`;
    case 'startnote':return `El Reclutador revela su casilla inicial: ${cn(e.to)} (Nota Mental confirmada «1»).`;
    case 'alert':return e.T===5?`Preparación: el Reclutador revela ${e.n} recluta(s) contactados en sus primeros 5 pasos.`:`⚠ Alerta (${String(e.T).padStart(2,'0')}:00): el Reclutador revela ${e.n} recluta(s) contactados esta ronda.`;
    case 'time':return null;
    case 'immplace':return `El Reclutador coloca un Inmortal en ${cn(e.to)}.`;
    case 'agentplace':return `${agName(e.a)} se coloca en ${cn(e.to)}.`;
    case 'slip3place':return `Los Agentes colocan el MIND SLIP adicional (Mayhem SHIFT) en ${cn(e.to)}.`;
    case 'slip2place':return `Los Agentes colocan el 2.º MIND SLIP en ${cn(e.to)}.`;
    case 'immdraw':return `Carta de Reclutamiento Inmortal: ${fn(e.f)}.`;
    case 'immmove':return `Inmortal ${e.i+1}: ${cn(e.from)} → ${cn(e.to)}${e.push?' (empujado por SHAKEDOWN)':''}${e.bill?' (Detect Weakness)':''}${e.extra?' (movimiento extra)':''}.`;
    case 'contact':return `🧠 Los Inmortales contactan un recluta en «${fn(e.f)}».`;
    case 'activate':return `Se activa ${agName(e.a)}.`;
    case 'agentmove':return `${agName(e.a)} se mueve a ${cn(e.to)}${e.dusty?' (Neuro Rhythm)':''}.`;
    case 'ask':return `${agName(e.a)} usa ASK: «¿Has estado en ${fn(e.f)}?»${e.dolphin?' con Black Ops Dolphin':''}.`;
    case 'stepplace':return `STEP colocado en ${cn(e.to)}${e.extra?' (extra de Inmortal)':''}${e.auto?' (única opción)':''}.`;
    case 'nostep':return `El Reclutador no puede colocar un nuevo STEP.`;
    case 'search':return e.found?`${agName(e.a)} coloca SEARCH en una esquina: ¡HA ENCONTRADO al Dreamwalker! Se retira «Wake Up Dreamwalker»: ya se puede usar REVEAL.`:`${agName(e.a)} coloca SEARCH: el Dreamwalker no está en las 4 casillas; el Reclutador gira la ficha: está en el cuadrante ${({NO:'noroeste ↖',NE:'noreste ↗',SO:'suroeste ↙',SE:'sureste ↘'})[e.quad]}.`;
    case 'mindweb':return `${agName(e.a)} usa MIND WEB: el Reclutador coloca STEP en ${e.placed.length?e.placed.map(cn).join(', '):'ninguna casilla (no ha visitado ninguna sin ficha)'} de las ${e.cells.length} casillas de la esquina.`;
    case 'psiscan':return `PSI-SCAN: al atrapar al Inmortal ${e.num}, queda descartada la carta de Reclutador «${({karl:'Karl Box',pipe:'Pipe Girl',magician:'El Mago',eraser:'The Eraser'})[e.card]}» (no es la que usa el Rogue).`;
    case 'inquire':return `MAKE INQUIRIES: el Reclutador pregunta si el Agente que escolta a Animal Girl está en una casilla que comparte alguna característica con las de tus Inmortales. Respuesta colectiva y sincera: <b>${e.yes?'SÍ':'NO'}</b>.`;
    case 'elimtry':return `El Reclutador intenta ELIMINAR a Animal Girl en ${cn(e.cell)} (${e.via==='imm'?'con sus Inmortales':'con su STEP'}): ${agName(e.a)} debe revelar su carta de Escolta.`;
    case 'elimhit':return `¡${agName(e.a)} escoltaba a ANIMAL GIRL!`;
    case 'elimmiss':return `${agName(e.a)} revela ${({animal:'ANIMAL GIRL',decoy1:'un SEÑUELO (tigre)',decoy2:'un SEÑUELO (elefante)',decoy3:'un SEÑUELO (oso)'})[e.card]}: la eliminación falla. Se coloca una Nota Mental confirmada en la casilla actual del Reclutador.`;
    case 'mbgive':return `MENTAL BLAST: ${agName(e.a)} entrega al Reclutador la ficha ${MBN[e.dir]}.`;
    case 'mbplace':return `El Reclutador coloca la ficha MB ${MBN[e.dir]} en ${cn(e.cell)}${e.auto?' (única casilla posible)':''}.`;
    case 'mbdiscard':return `La ficha MB ${MBN[e.dir]} se descarta: el Reclutador no salió en esa dirección de ninguna casilla con STEP o Nota confirmada.`;
    case 'rhmcaught':return `SHAKEDOWN contra el Right-Hand Man: ¡queda eliminado de la partida! (Catch Right-Hand Man)`;
    case 'hmplace':return `El Reclutador coloca a la HOMEMAKER en el Templo ${cn(e.to)}.`;
    case 'hmmove':return `La HOMEMAKER se mueve de ${cn(e.from)} a ${cn(e.to)}.`;
    case 'hmhit':return `¡La HOMEMAKER comparte casilla con ${agName(e.a)} en ${cn(e.cell)}! Se retira del juego y aparece CHAOS.`;
    case 'chaos':return `CHAOS cubre ${e.cells.map(cn).join(', ')}: los Agentes no podrán moverse nunca a esas casillas (el Reclutador y los Inmortales sí).`;
    case 'oidraw':return `ORIGINAL IMMORTAL: se revela la carta de Característica «${fn(e.f)}» (no está en la mano del Reclutador).`;
    case 'oiplace':return `El Original Immortal se coloca en ${cn(e.to)}.`;
    case 'umbplace':return `Ficha LUCKY UMBRELLA colocada en ${cn(e.to)}.`;
    case 'oimove':return `${agName(e.a)} mueve al Original Immortal de ${cn(e.from)} a ${cn(e.to)}.`;
    case 'oiwind':return `WIND VENTRILOQUISM: el Inmortal ${e.i+1} atrae al Original Immortal de ${cn(e.from)} a ${cn(e.to)}.`;
    case 'umbget':return `El Original Immortal recoge una LUCKY UMBRELLA en ${cn(e.cell)} (${e.n}/2).`;
    case 'oiout':return `Las dos Lucky Umbrella están recogidas: el Original Immortal se retira. Los Agentes pueden descartar la carta Lucky Umbrella con una CAPTURE.`;
    case 'mwreveal':return `${agName(e.a)} descarta con REVEAL el STEP MIND WIPE: se revela la carta «Mind Wipe Activated».`;
    case 'mwsafe':return `Las 3 Características del Reclutador están expuestas: ${agName(e.a)} está a salvo y el Mind Wipe no tiene efecto.`;
    case 'mwcaught':return `¡${agName(e.a)} queda MIND WIPED! Su figura se sustituye por el Insurance Agent en ${cn(e.cell)}: no puede usar REVEAL, CAPTURE ni SHAKEDOWN ni su habilidad. Se recupera con un SHAKEDOWN acertado de otro Agente.`;
    case 'mwrecover':return `${agName(e.a)} se recupera del Mind Wipe y vuelve al tablero en ${cn(e.to)}.`;
    case 'agsub':return `${AGN[e.id]} sustituye a ${AGN[AGKEY[e.a]]}.`;
    case 'perrier':return `PERRIER (escritura automática): se revela la Característica «${fn(e.f)}» del mazo: no está en la mano del Reclutador.`;
    case 'twset':return `PSYCHIC TRIPWIRE: ${agName(e.a)} la coloca (${e.verts.length-1} fichas). El Reclutador recibe la carta «Trigger Psychic Tripwire» y la dibuja en su Mapa Secreto.`;
    case 'twalert':return `TRIPWIRE ALERT: el Reclutador ha cruzado el Psychic Tripwire <b>${e.n}</b> vez/veces desde la última Alerta (MIND SLIPs incluidos).`;
    case 'net':return `${agName(e.a)} coloca el PSYCHIC NET en ${cn(e.cell)}: el Reclutador no puede contactar reclutas (ni él ni sus Inmortales) en esa casilla ni en las adyacentes.`;
    case 'netremoved':return `Un Inmortal entra en la casilla ${cn(e.cell)}: el PSYCHIC NET se retira.`;
    case 'darkchannels':return `${agName(e.a)} usa DARK CHANNELS: ASK sobre las DOS características de su casilla.`;
    case 'punks':return `PUNKS (Aliado): ${agName(e.a)} es teletransportado a ${cn(e.to)}.`;
    case 'maploc':return `MIND MAP (09:00): el Reclutador coloca el localizador en una esquina; su casilla inicial es una de las 4 casillas que toca.`;
    case 'army':return `DUSTY'S ARMY (Aliado): el Inmortal ${e.i+1} de ${cn(e.cell)} queda eliminado de la partida.`;
    case 'revealdb':return `${agName(e.a)} usa REVEAL en ${cn(e.cell)}: ¡era la Caja de Distracción! (no se coloca Nota confirmada).`;
    case 'reveal':if(e.far)return `🔮 ${agName(e.a)} (Duncan) hace REVEAL a distancia en ${cn(e.cell)}: Nota Mental confirmada con la hora ${e.time}.`;return `${agName(e.a)} usa REVEAL en ${cn(e.cell)}: el Reclutador estuvo allí en el instante ${e.time}.`;
    case 'capture':if(e.umb)return e.hit?`☂ ${agName(e.a)} usa LUCKY UMBRELLA en ${cn(e.cell)}: ¡ACIERTO!`:`☂ ${agName(e.a)} usa LUCKY UMBRELLA en ${cn(e.cell)}: FALLO.`;return e.hit?`${agName(e.a)} CAPTURA en ${cn(e.cell)}${e.f!=null?' apostando por «'+fn(e.f)+'»':''}: ¡ACIERTO!`:`${agName(e.a)} intenta CAPTURA en ${cn(e.cell)}${e.f!=null?' apostando por «'+fn(e.f)+'»':''}: FALLO.`;
    case 'cross':return `${agName(e.a)} (Psychic Crosshairs) desde ${cn(e.cell)}: el Reclutador ${e.yes?'SÍ':'NO'} está a ≤2 en línea recta.`;
    case 'shake':return `${agName(e.a)} usa SHAKEDOWN: «${fn(e.f)}» → ${e.hit?'¡ES una de las 3 cartas! Queda expuesta.':'no coincide.'}`;
    case 'win':return e.who==='R'?`¡GANA EL RECLUTADOR! (${e.why==='recruits'?'recluta el mínimo necesario':'evade la captura'})`:`¡GANAN LOS AGENTES! (${e.why==='capture'?'captura al Reclutador':'el Reclutador no puede moverse'})`;
  }
  return null;}
function recEvText(e){
  switch(e.t){
    case 'rhmcontact':return `El Right-Hand Man contacta ${e.n} recluta(s) en ${cn(e.cell)}: escribe una «R» y la hora en esa casilla de tu Mapa Secreto (no podrás reclutar allí tú mismo). Se revelarán en la próxima Alerta.`;
    case 'mwplace':return `Colocaste el STEP MIND WIPE en ${cn(e.to)} (boca abajo, oculto a los Agentes).`;
    case 'rhmskip':return `El Right-Hand Man no contacta reclutas en ${cn(e.cell)}.`;
    case 'rstart':return `Casilla inicial: ${cn(e.to)}.`;
    case 'rstep':return `Paso inicial a ${cn(e.to)}.`;
    case 'dwplace':return `Dreamwalker colocado en ${cn(e.to)} (escribe una «D» en tu Mapa Secreto).`;
    case 'dbplace':return `Colocaste la Caja de Distracción en ${cn(e.to)} (se ve como un STEP normal).`;
    case 'rmove':return `Te mueves a ${cn(e.to)} (${e.kind==='slip'?'MIND SLIP':'STEP'}).`;
    case 'rcard':return `Carta de Reclutador elegida.`;}
  return null;}
// ---------------- perfil / cerebros ----------------
function newBrains(){PROFILE.bd=PROFILE.bd||{};G.bA=A2.newBrain();G.bA.W=PROFILE.W.slice();G.bA.bd=PROFILE.bd;G.bR=A3.newRBrain();G.bR.Wopp=PROFILE.W.slice();G.bR.risk=Object.assign({},PROFILE.risk);G.bR.bd=PROFILE.bd;}
// ---------------- bucle de juego ----------------
function seatType(who){return who==='R'?G.cfg.rec:G.cfg.rog;}
async function startGame(cfg){
  G.cfg=cfg;G.S=M.newGame({mode:cfg.mode,rogues:cfg.rogues,shift:cfg.shift||[]});G.inbox=[];G.hist=[];G.ui={sub:null,sel:null,agentSel:null};G.prompt=null;
  newBrains();G.bA.queue=[];
  G.viewer=cfg.rec==='human'?'R':'A';G.secret=true;
  $('#menu').style.display='none';
  fitView();render();
  if(G.running){return;}G.running=true;
  try{await loop();}catch(e){console.error(e);await modal('Error',String(e&&e.stack||e));}
  G.running=false;}
function allHuman(){return G.cfg.rec==='human'&&G.cfg.rog==='human';}
function anyHuman(){return G.cfg.rec==='human'||G.cfg.rog==='human';}
async function loop(){
  while(true){
    const S=G.S;
    if(S.winner)break;
    const d=M.decision(S);
    if(d.kind==='end'||d.kind==='none')break;
    const type=seatType(d.who);
    if(type==='ai'){
      await sleep(anyHuman()?250:5);
      const a=aiAction(S,d);
      if(!a){console.error('IA sin acción',d);break;}
      await doAct(a,'ai');
    } else {
      // hot-seat: pasar el dispositivo
      if(allHuman()){const want=d.who==='R'?'R':'A';
        if(G.viewer!==want||G.needPass){await passDevice(want);}}
      await flushInbox();
      G.viewer=(d.who==='R')?'R':'A';
      const a=await humanAction(d);
      await doAct(a,'human');
    }
  }
  G.prompt=null;render();
  await endGame();}
function aiAction(S,d){
  if(d.who==='R')return A3.recruiterAction(S,G.bR);
  return A2.rogueAction(S,G.bA);}
const AUTO_T=new Set(['alert','twalert','rhmcaught','psiscan','netremoved','inquire','elimhit','elimmiss','mbdiscard','hmhit','umbget','oiout','mwreveal','mwsafe','mwcaught','nostep','revealdb','elimtry','mwrecover']);
const isAuto=e=>AUTO_T.has(e.t)||(e.t==='stepplace'&&e.auto)||(e.t==='mbplace'&&e.auto)||(e.t==='agentmove'&&e.chaos)||(e.t==='chaos'&&e.auto);
async function doAct(a,by){
  const S=G.S;
  if(SET.announce&&anyHuman()){try{const C=M.clone(S);const n0=C.ev.length;M.act(C,a);const ne=C.ev.slice(n0).filter(isAuto);
    const pubT=ne.filter(e=>e.vis==='pub').map(e=>evText(e,S)).filter(Boolean);const recT=(G.viewer==='R'||!allHuman()&&G.cfg.rec==='human')?ne.filter(e=>e.vis==='rec').map(recEvText).filter(Boolean):[];
    const all=pubT.concat(recT);
    if(all.length)await modal('A continuación ocurrirá automáticamente',all.map(t=>`<p>${t}</p>`).join('')+'<p class="note">Pulsa OK para que se ejecute.</p>');}catch(err){console.error('anuncio',err);}}
  const evs=M.act(S,a);
  G.ui={sub:null,sel:null,agentSel:null};
  // privacidad: textos visibles según espectador
  const pubAll=evs.filter(e=>e.vis==='pub').map(e=>evText(e,S)).filter(Boolean);
  const pub=(SET.announce&&anyHuman())?evs.filter(e=>e.vis==='pub'&&!isAuto(e)).map(e=>evText(e,S)).filter(Boolean):pubAll;
  const rec=evs.filter(e=>e.vis==='rec').map(recEvText).filter(Boolean);
  G.hist.push({pub:pubAll,rec,by});
  pubAll.forEach(t=>G.inbox.push({t,by}));
  render();
  if(by==='ai'&&anyHuman()&&SET.announce&&pub.length){
    G.needPass=false;
    await modal(G.cfg.rec==='ai'&&G.cfg.rog==='ai'?'IA':'Acción del rival',pub.map(t=>`<p>${t}</p>`).join(''));
    G.inbox=G.inbox.filter(x=>x.by!=='ai');
  } else if(by==='ai'&&!anyHuman()){await sleep(2);}
}
async function flushInbox(){
  if(allHuman()&&SET.announce){const items=G.inbox.splice(0);if(items.length&&G.viewer!==null){await modal('Desde tu último turno',items.map(x=>`<p>${x.t}</p>`).join(''));}}
  else G.inbox=[];}
async function passDevice(want){
  G.viewer=null;G.secret=false;render();
  const who=want==='R'?'el Reclutador (MIND MGMT)':'los Agentes Rebeldes';
  await modal('Pasa el dispositivo',`<p>Ahora juega <b>${who}</b>.</p><p class="note">${want==='R'?'Los Agentes no deben mirar la pantalla.':'El Reclutador no tiene que esconder nada: su mapa secreto sigue oculto.'}</p>`,[{t:'Soy yo, continuar',v:1,pri:1}]);
  G.viewer=want;G.secret=true;G.needPass=false;render();}
function humanAction(d){return new Promise(res=>{G.resolve=res;G.curD=d;G.prompt=buildPrompt(d);render();});}
function submit(a){if(G.resolve){const r=G.resolve;G.resolve=null;G.prompt=null;r(a);}}
async function endGame(){
  const S=G.S;if(!S.winner)return;
  render();
  // aprendizaje
  try{
    if(G.cfg.rec==='human'||G.cfg.rec==='ai'){
      PROFILE.W=A1.learnFromGame(PROFILE.W,S,G.cfg.rec==='human'?0.06:0.02,4);
    }
    PROFILE.games++;
    try{if(G.bA&&G.bA.dlog&&G.cfg.rog==='ai')A1.learnDecisions(PROFILE.bd,G.bA.dlog,S.winner==='A');if(G.bR&&G.bR.dlog&&G.cfg.rec==='ai')A1.learnDecisions(PROFILE.bd,G.bR.dlog,S.winner==='R');}catch(e){}
    if(G.cfg.rec==='ai'&&G.cfg.rog==='human'){if(S.winner==='R')PROFILE.recWinsAI++;}
    if(G.cfg.rog==='ai'&&G.cfg.rec==='human'){if(S.winner==='A')PROFILE.rogWinsAI++;}
    // el Reclutador IA endurece/relaja su prudencia según el resultado
    if(G.cfg.rec==='ai'&&S.winner==='A'&&S.why==='capture')PROFILE.risk.tau=Math.max(0.04,PROFILE.risk.tau*0.9);
    if(G.cfg.rec==='ai'&&S.sec&&S.sec.escort&&G.bR&&G.bR.esc){PROFILE.esc=PROFILE.esc||{thr:0.35};const E=G.bR.esc;
      if(S.why==='eliminate')PROFILE.esc.thr=Math.max(0.12,PROFILE.esc.thr-0.03);else if(E.tries>0&&S.winner==='A')PROFILE.esc.thr=Math.min(0.8,PROFILE.esc.thr+0.03*E.tries);}
    saveProfile();
  }catch(e){console.error(e);}
  const why={capture:'capturado',boxed:'sin movimientos legales',recruits:'objetivo de reclutas alcanzado',evade:'tiempo agotado'}[S.why]||S.why;
  const path=S.rec.path.map((c,i)=>`${i+1}:${cn(c)}`).join(' → ');
  const r=await modal(S.winner==='R'?'🏆 Gana el Reclutador':'🏆 Ganan los Agentes',`<p>Motivo: ${why}.</p><p class="note">Ruta del Reclutador: ${path}</p><p class="note">La IA ha aprendido de esta partida.</p>`,
    [{t:'Menú',v:'menu'},{t:'Revancha',v:'again',pri:1}]);
  if(r==='again')startGame(G.cfg);else showMenu();}
// ---------------- construcción del prompt ----------------
function buildPrompt(d){
  const S=G.S,P={text:'',targets:new Set(),onCell:null,edges:null,onEdge:null,buttons:[]};
  const full=S.cfg.mode==='full';
  const kind=d.kind;
  if(kind==='mayhem'){P.text=`Coloca un token <b>Mayhem</b> entre dos casillas (no puede tocar a otro Mayhem). Toca la línea que separa dos casillas.`;
    P.edges=d.opts;P.onEdge=(a,b)=>submit({a,b});}
  else if(kind==='rcard'){P.text='Elige tu carta de Reclutador.';
    P.buttons=d.opts.map(k=>({t:({karl:'Karl Box, el Publicista',pipe:'Pipe Girl',magician:'Prof. Agement «El Mago»',eraser:'The Eraser'})[k],f:()=>submit({card:k})})).concat([{t:'Al azar',f:()=>submit({card:d.opts[Math.floor(Math.random()*d.opts.length)]})}]);
    P.cards=d.opts.map(k=>'rcard_'+k);}
  else if(kind==='rstart'){P.text=`Elige tu <b>casilla inicial</b> (escribirás «1» en tu Mapa Secreto).${full?' No se revela a los Agentes.':' Se revelará con una Nota Mental confirmada.'} Solo casillas desde las que puedas dar 4 pasos.`;
    d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='rstep'){P.text=`Acción STEP inicial (${d.n}/5): elige una casilla adyacente no visitada.`;d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='imm'){P.text=`Coloca el Inmortal ${d.i+1}/4 (no en el borde, ni en una casilla con otro Inmortal).`;d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='agent'){P.text=`Coloca a <b>${agName(d.a)}</b> en una casilla del borde del tablero.`;d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='mbplace'){P.text=`MENTAL BLAST: te dan la ficha <b>${MBN[d.dir]}</b>. Elige una casilla con STEP o Nota Mental confirmada de la que te hayas movido en esa dirección${d.opts.length&&S.rec&&S.rec.db!=null&&d.opts.includes(S.rec.db)?' (la casilla de tu Caja de Distracción también vale)':''}.`;d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='oi'){P.text=`ORIGINAL IMMORTAL: se revela la carta «${fn(d.f)}». Elige la casilla con esa característica donde colocar al Original Immortal.`;d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='umb'){P.text=`LUCKY UMBRELLA ${d.n+1}/2: coloca la ficha en otra casilla con la característica «${fn(d.f)}».`;d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='agsub'){P.text=`${AGN[d.id].toUpperCase()}: elige a qué Agente sustituye (pierde su habilidad y la figura cambia).`;P.buttons=d.opts.map(i=>({t:`Sustituir a ${agName(i)}`,f:()=>submit({to:i})}));}
  else if(kind==='rhmc'){P.text=`El RIGHT-HAND MAN termina en ${cn(d.cell)}, casilla que no has visitado: puede contactar ${d.n} recluta(s) con tus Características. ¿Contactarlos? (Pondrás una «R» y la hora; no podrás reclutar allí tú mismo.)`;P.buttons=[{t:'Contactar',f:()=>submit({ok:true})},{t:'No contactar',f:()=>submit({ok:false})}];}
  else if(kind==='mwrec'){P.text=`¡${agName(d.agent)} se recupera del Mind Wipe! Coloca de nuevo su figura en cualquier casilla del borde.`;d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='hm'){P.text='HOMEMAKER: colócala en un <b>Templo</b> de tu elección (sin Inmortal).';d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='chaos'){P.text=`¡Homemaker comparte casilla con un Agente (${cn(d.cell)})! Se retira y su ficha <b>CHAOS</b> cubre su casilla y 3 más (bloque 2×2). Toca la esquina central del bloque que quieras cubrir.`;P.verts=d.opts;P.onVert=v=>submit({v});}
  else if(kind==='chaosdir'){P.text='CHAOS: elige hacia dónde se desplaza el Agente (la distancia ortogonal más corta fuera de CHAOS).';d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='maploc'){P.text='MIND MAP (09:00): coloca el localizador en una esquina (intersección de 4 casillas) que toque tu casilla inicial.';P.verts=d.opts;P.onVert=v=>submit({v});}
  else if(kind==='army'){P.text=`SHAKEDOWN acertado: puedes descartar <b>Dusty's Army</b> para eliminar al Inmortal de ${cn(d.cell)}.`;P.buttons=[{t:"Usar Dusty's Army (elimina al Inmortal)",pri:1,f:()=>submit({use:true})},{t:'No usarlo (podré empujarlo)',f:()=>submit({use:false})}];}
  else if(kind==='dw'){P.text='Módulo Dreamwalker: elige la casilla donde esconder al <b>Dreamwalker</b> (antes de elegir tu casilla inicial). Mientras no lo encuentren, los Agentes no pueden usar REVEAL.';d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='slip3'){P.text=`Módulo Mayhem: coloca el <b>MIND SLIP adicional</b> adyacente al otro Templo.`;d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='slip2'){P.text=`Coloca el <b>2.º MIND SLIP</b> en una casilla adyacente (también en diagonal) a un Templo.`;d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});}
  else if(kind==='askans'){const dbm=G.ui.dbmode;
    if(G.ui.mwmode){P.text=`MIND WIPE: elige la casilla donde colocar tu STEP «Mind Wipe» boca abajo (los Agentes lo verán como un STEP normal). Si un Agente lo descarta con REVEAL y tienes 2 o menos Características expuestas, quedará Mind Wiped.`;d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>{G.ui.mwmode=false;submit({to:c,mw:true});};P.buttons=[{t:'Atrás',f:()=>{G.ui.mwmode=false;render();}}];return;}
    if(dbm){P.text=`Caja de Distraction: elige una casilla con <b>${fn(d.f)}</b> (visitada o no) donde colocar el STEP oculto.`;d.dbOpts.forEach(c=>P.targets.add(c));P.onCell=c=>{G.ui.dbmode=false;submit({to:c,db:true});};P.buttons=[{t:'Atrás',f:()=>{G.ui.dbmode=false;render();}}];}
    else{P.text=`${agName(d.agent)} pregunta por <b>${fn(d.f)}</b>. Elige qué casilla visitada revelar con un STEP.${d.opts.length?'':' No puedes colocar un STEP nuevo.'}`;d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});
      if(d.mwOk&&d.opts.length)P.buttons.push({t:'🧿 Colocar el STEP MIND WIPE',f:()=>{G.ui.mwmode=true;render();}});
      if(d.dbOpts&&d.dbOpts.length)P.buttons.push({t:'🎭 Usar Caja de Distracción',f:()=>{G.ui.dbmode=true;render();}});
      if(d.canNone)P.buttons.push({t:'Declarar: no puedo colocar STEP',pri:1,f:()=>submit({to:null})});}}
  else if(kind==='push'){P.text='SHAKEDOWN: puedes empujar al Inmortal a una casilla adyacente ortogonal.';d.opts.forEach(c=>P.targets.add(c));P.onCell=c=>submit({to:c});P.buttons=[{t:'No empujar',f:()=>submit({to:null})}];}
  else if(kind==='extra'){buildExtra(P,d);}
  else if(kind==='rturn')buildR(P,d);
  else if(kind==='aturn')buildA(P,d);
  return P;}
function buildR(P,d){
  const S=G.S,t=S.turn,full=S.cfg.mode==='full',ui=G.ui;
  const acts=d.acts;
  const steps=acts.filter(a=>a.t==='step'),slips=acts.filter(a=>a.t==='slip'),imms=acts.filter(a=>a.t==='imm');
  const chk=[`${t.acted?'✔':'☐'} Acción (STEP/MIND SLIP)`];if(full)chk.push(`${t.imm?'✔':'☐'} Mover 1 Inmortal${t.extra?' (+extra)':''}`);
  P.text=`<b>Tu turno de Reclutador</b> (turno ${S.pub.rturn}/2 · ${String(S.pub.T).padStart(2,'0')}:00)<br>${chk.join(' · ')}`;
  if(ui.sub==='slip'){const toks=[...new Set(slips.map(a=>a.tok))];
    if(toks.length>1&&ui.tok==null){P.text+='<br>Elige qué MIND SLIP usar (en cualquier orden):';P.buttons=toks.map(k=>({t:k==='main'?'MIND SLIP principal':(k==='board'?'MIND SLIP del tablero (2.º)':'MIND SLIP del tablero (Mayhem)'),f:()=>{G.ui.tok=k;render();}}));P.buttons.push({t:'Cancelar',f:()=>{G.ui.sub=null;render();}});return;}
    const tk=toks.length>1?ui.tok:toks[0];const sl=slips.filter(a=>a.tok===tk);P.text+='<br>MIND SLIP: toca el destino.';sl.forEach(a=>P.targets.add(a.to));P.onCell=c=>{const a=sl.find(x=>x.to===c);if(a)submit(a);};P.buttons=[{t:'Cancelar',f:()=>{G.ui.sub=null;render();}}];return;}
  if(ui.sub==='imm'&&ui.sel==null){P.text+='<br>Toca el Inmortal que quieres mover.';S.pub.imm.forEach((c,i)=>{if(imms.some(a=>a.i===i))P.targets.add(c);});
    P.onCell=c=>{const i=S.pub.imm.indexOf(c);if(i>=0&&imms.some(a=>a.i===i)){G.ui.sel=i;render();}};P.buttons=[{t:'Cancelar',f:()=>{G.ui.sub=null;render();}}];return;}
  if(ui.sub==='imm'&&ui.sel!=null){P.text+=`<br>Mueve el Inmortal ${ui.sel+1}: elige destino (adyacente, también diagonal).`;imms.filter(a=>a.i===ui.sel).forEach(a=>P.targets.add(a.to));
    P.onCell=c=>{const a=imms.find(x=>x.i===G.ui.sel&&x.to===c);if(a)submit(a);};P.buttons=[{t:'Elegir otro',f:()=>{G.ui.sel=null;render();}},{t:'Cancelar',f:()=>{G.ui={sub:null,sel:null};render();}}];return;}
  if(ui.sub==='wind'){const wd=acts.filter(a=>a.t==='wind');P.text+='<br>WIND VENTRILOQUISM: elige el Inmortal (en su fila/columna) que atrae al Original Immortal 1 casilla hacia él.';wd.forEach(a=>P.targets.add(S.pub.imm[a.i]));P.onCell=c=>{const a=wd.find(x=>S.pub.imm[x.i]===c);if(a)submit(a);};P.buttons=[{t:'Cancelar',f:()=>{G.ui={sub:null,sel:null};render();}}];return;}
  if(ui.sub==='hm'){const hh=acts.filter(a=>a.t==='hm');P.text+='<br>HOMEMAKER: muévela 1 casilla (ortogonal, o diagonal entrando/saliendo de un Templo). Ignora Mayhem; nunca comparte casilla con un Inmortal.';hh.forEach(a=>P.targets.add(a.to));P.onCell=c=>{const a=hh.find(x=>x.to===c);if(a)submit(a);};P.buttons=[{t:'Cancelar',f:()=>{G.ui={sub:null,sel:null};render();}}];return;}
  if(ui.sub==='rhm'){const rh=acts.filter(a=>a.t==='rhm');P.text+='<br>RIGHT-HAND MAN: muévelo hasta 2 casillas ortogonales (ignora Mayhem).';rh.forEach(a=>P.targets.add(a.to));P.onCell=c=>{const a=rh.find(x=>x.to===c);if(a)submit(a);};P.buttons=[{t:'Cancelar',f:()=>{G.ui={sub:null,sel:null};render();}}];return;}
  if(!t.acted){steps.forEach(a=>P.targets.add(a.to));P.onCell=c=>{const a=steps.find(x=>x.to===c);if(a)submit(a);};
    P.text+='<br>Toca una casilla resaltada para dar un <b>STEP</b>.';}
  if(!t.acted&&slips.length)P.buttons.push({t:'⚡ MIND SLIP',f:()=>{G.ui.sub='slip';render();}});
  if(acts.some(a=>a.t==='wind'))P.buttons.push({t:'🌬 WIND VENTRILOQUISM (atraer al Original Immortal)',f:()=>{G.ui.sub='wind';render();}});
  if(acts.some(a=>a.t==='hm'))P.buttons.push({t:'🏠 Mover a la HOMEMAKER (tras tu STEP)',f:()=>{G.ui.sub='hm';render();}});
  if(acts.some(a=>a.t==='rhm'))P.buttons.push({t:'🗿 Mover al RIGHT-HAND MAN (2 casillas ortogonales)',f:()=>{G.ui.sub='rhm';render();}});
  if(imms.length)P.buttons.push({t:'🗿 Mover Inmortal',f:()=>{G.ui.sub='imm';G.ui.sel=null;render();}});
  if(acts.some(a=>a.t==='extra'))P.buttons.push({t:'🗿+ Movimiento extra (revelando un STEP)',f:()=>submit({t:'extra'})});
  if(acts.some(a=>a.t==='inquire'))P.buttons.push({t:'🐾 MAKE INQUIRIES (en vez de mover un Inmortal)',f:()=>submit({t:'inquire'})});
  for(const a of acts.filter(x=>x.t==='elim'))P.buttons.push({t:`☠ Intentar eliminar a Animal Girl (${a.via==='imm'?'Inmortales':'STEP'})`,f:async()=>{const ok=await modal('Eliminación','Si el Agente de esa casilla escolta a Animal Girl, ganas al instante. Si es un señuelo, se coloca una Nota Mental confirmada en tu casilla actual con la hora actual. ¿Intentarlo?',[{t:'Intentar',v:true,pri:1},{t:'Cancelar',v:false}]);if(ok)submit(a);}});
  acts.filter(a=>a.t==='contact').forEach(a=>P.buttons.push({t:`🧠 Reclutar: ${fn(a.f)}`,pri:1,f:()=>submit(a)}));
  if(acts.some(a=>a.t==='end'))P.buttons.push({t:'Terminar turno',pri:1,f:()=>submit({t:'end'})});
  P.secretHint=true;}
function buildExtra(P,d){
  const ui=G.ui;P.text='<b>Movimiento extra de Inmortal</b>: elige una casilla visitada donde colocar un STEP (revelándola).';
  if(ui.sub==null||ui.extraAt==null){d.stepOpts.forEach(c=>P.targets.add(c));P.onCell=c=>{G.ui.sub='x';G.ui.extraAt=c;render();};P.buttons=[{t:'Cancelar',f:()=>submit({cancel:true})}];return;}
  if(ui.extraI==null){P.text=`STEP en ${cn(ui.extraAt)}. Ahora toca el Inmortal a mover.`;const is=new Set(d.moves.map(m=>m.i));is.forEach(i=>P.targets.add(G.S.pub.imm[i]));
    P.onCell=c=>{const i=G.S.pub.imm.indexOf(c);if(is.has(i)){G.ui.extraI=i;render();}};P.buttons=[{t:'Atrás',f:()=>{G.ui.extraAt=null;render();}},{t:'Cancelar',f:()=>submit({cancel:true})}];return;}
  P.text=`STEP en ${cn(ui.extraAt)}. Mueve el Inmortal ${ui.extraI+1}.`;d.moves.filter(m=>m.i===ui.extraI).forEach(m=>P.targets.add(m.to));
  P.onCell=c=>{const m=d.moves.find(x=>x.i===G.ui.extraI&&x.to===c);if(m){const at=G.ui.extraAt;submit({at,i:m.i,to:m.to});}};
  P.buttons=[{t:'Elegir otro Inmortal',f:()=>{G.ui.extraI=null;render();}},{t:'Cancelar',f:()=>submit({cancel:true})}];}
function buildA(P,d){
  const S=G.S,A=S.act,full=S.cfg.mode==='full',ui=G.ui,acts=d.acts;
  if(!A){P.text=`<b>Turno de los Agentes</b>: activa a uno de los Agentes que no hayan actuado (activaciones restantes: ${S.aleft}).`;
    acts.filter(a=>a.t==='activate').forEach(a=>{P.targets.add(S.pub.agents[a.a].cell);P.buttons.push({t:agName(a.a),f:()=>submit(a),agent:a.a});});
    P.onCell=c=>{const l=acts.filter(a=>a.t==='activate'&&S.pub.agents[a.a].cell===c);if(l.length===1)submit(l[0]);else if(l.length>1)stackPick(l.map(a=>({a:a.a,act:a})),cn(c)).then(x=>{if(x)submit(x.act);});};
    P.notes=true;return;}
  const g=S.pub.agents[A.a],cell=g.cell;
  P.text=`<b>${agName(A.a)}</b> en ${cn(cell)} ${S.pub.agents[A.a].cell!=null?'':''} — ${A.moved?'ya movido · ':''}${A.acted?'acción usada':'acción disponible'}`;
  const mv=acts.filter(a=>a.t==='move');
  if(ui.sub==='tw'){const ps=M.twPaths();const cur=ui.twPath||[];
    const m=ps.filter(p=>cur.every((v,i)=>p[i]&&p[i][0]===v[0]&&p[i][1]===v[1])||cur.every((v,i)=>{const q=p[p.length-1-i];return q&&q[0]===v[0]&&q[1]===v[1];}));
    const nxt=new Map();for(const p of m){const f=cur.every((v,i)=>p[i]&&p[i][0]===v[0]&&p[i][1]===v[1]);const rv=p.slice().reverse();const f2=cur.every((v,i)=>rv[i]&&rv[i][0]===v[0]&&rv[i][1]===v[1]);
      for(const q of (f?[p]:[]).concat(f2?[rv]:[])){const nv=q[cur.length];if(nv)nxt.set(nv[0]+','+nv[1],nv);}}
    P.text+=`<br>PSYCHIC TRIPWIRE: traza un camino de 6–7 segmentos entre casillas (por las líneas del tablero), de un borde a otro. Toca los vértices en orden. Llevas ${Math.max(0,cur.length-1)} segmento(s).`;
    P.verts=[...nxt.values()];P.twPath=cur;
    P.onVert=v=>{const np=cur.concat([v]);G.ui.twPath=np;const full=ps.find(p=>{const a=JSON.stringify(p),b=JSON.stringify(p.slice().reverse()),c=JSON.stringify(np);return a===c||b===c;});
      if(full){G.ui={sub:null,sel:null};submit({t:'tw',v:np});}else render();};
    P.buttons=[{t:'Deshacer',f:()=>{G.ui.twPath=(G.ui.twPath||[]).slice(0,-1);render();}},{t:'Cancelar',f:()=>{G.ui={sub:null,sel:null};render();}}];return;}
  if(ui.sub==='oimove'){const om=acts.filter(a=>a.t==='oimove');P.text+='<br>ORIGINAL IMMORTAL: toca el destino (usa parte de tu MOVE; obedece las reglas de movimiento de Agente).';om.forEach(a=>P.targets.add(a.to));P.onCell=c=>{const a=om.find(x=>x.to===c);if(a){G.ui.sub=null;submit(a);}};P.buttons=[{t:'Cancelar',f:()=>{G.ui.sub=null;render();}}];return;}
  if(ui.sub==='move'){P.text+='<br>Toca el destino (hasta 2 pasos).';mv.forEach(a=>P.targets.add(a.to));P.onCell=c=>{const a=mv.find(x=>x.to===c);if(a)submit(a);};P.buttons=[{t:'Cancelar',f:()=>{G.ui.sub=null;render();}}];return;}
  if(ui.sub==='bill'){const bl=acts.filter(a=>a.t==='bill');
    if(ui.sel==null){P.text+='<br>Detect Weakness: toca el Inmortal adyacente.';new Set(bl.map(a=>a.i)).forEach(i=>P.targets.add(S.pub.imm[i]));P.onCell=c=>{const i=S.pub.imm.indexOf(c);if(bl.some(a=>a.i===i)){G.ui.sel=i;render();}};}
    else{P.text+='<br>Elige hacia dónde moverlo 1 casilla.';bl.filter(a=>a.i===ui.sel).forEach(a=>P.targets.add(a.to));P.onCell=c=>{const a=bl.find(x=>x.i===G.ui.sel&&x.to===c);if(a)submit(a);};}
    P.buttons=[{t:'Cancelar',f:()=>{G.ui={sub:null,sel:null};render();}}];return;}
  if(ui.sub==='dusty'){const du=acts.filter(a=>a.t==='dusty');
    if(ui.sel==null){P.text+=`<br>Neuro Rhythm: elige el Agente a mover (${1+S.pub.exposed.length} espacio/s).`;P.buttons=[...new Set(du.map(a=>a.a))].map(k=>({t:agName(k),f:()=>{G.ui.sel=k;render();}}));P.buttons.push({t:'Cancelar',f:()=>{G.ui={sub:null,sel:null};render();}});return;}
    P.text+=`<br>Mueve a ${agName(ui.sel)}.`;du.filter(a=>a.a===ui.sel).forEach(a=>P.targets.add(a.to));P.onCell=c=>{const a=du.find(x=>x.a===G.ui.sel&&x.to===c);if(a)submit(a);};
    P.buttons=[{t:'Otro Agente',f:()=>{G.ui.sel=null;render();}},{t:'Cancelar',f:()=>{G.ui={sub:null,sel:null};render();}}];return;}
  if(ui.sub==='search'||ui.sub==='mindweb'){P.text+=ui.sub==='search'?'<br>SEARCH: toca la esquina (intersección de 4 casillas) donde colocar la ficha.':'<br>MIND WEB: toca la esquina de tu casilla donde colocar la ficha.';
    P.verts=acts.filter(a=>a.t===ui.sub).map(a=>a.v);P.onVert=v=>submit({t:ui.sub,v});P.buttons=[{t:'Cancelar',f:()=>{G.ui.sub=null;render();}}];return;}
  if(acts.some(a=>a.t==='net'))P.buttons.push({t:'🕸 PSYCHIC NET (aquí)',f:()=>submit({t:'net'})});
  if(acts.some(a=>a.t==='search'))P.buttons.push({t:'🔍 SEARCH (Dreamwalker)',f:()=>{G.ui.sub='search';render();}});
  if(acts.some(a=>a.t==='mindweb'))P.buttons.push({t:'🕸 MIND WEB',f:()=>{G.ui.sub='mindweb';render();}});
  if(ui.sub==='addmay'){P.text+='<br>Mayhem azul: toca la línea donde colocarlo (puede tocar otro Mayhem).';P.edges=acts.filter(a=>a.t==='addmayhem').map(a=>[a.a,a.b]);P.onEdge=(a,b)=>submit({t:'addmayhem',a,b});P.buttons=[{t:'Cancelar',f:()=>{G.ui.sub=null;render();}}];return;}
  if(acts.some(a=>a.t==='addmayhem'))P.buttons.push({t:'🔵 Añadir Mayhem (libre)',f:()=>{G.ui.sub='addmay';render();}});
  if(acts.some(a=>a.t==='tw'))P.buttons.push({t:'🪢 PSYCHIC TRIPWIRE (colocar)',f:()=>{G.ui.sub='tw';G.ui.twPath=[];render();}});
  if(acts.some(a=>a.t==='oimove'))P.buttons.push({t:'☂ Mover al ORIGINAL IMMORTAL',f:()=>{G.ui.sub='oimove';render();}});
  if(acts.some(a=>a.t==='capture'&&a.umb))P.buttons.push({t:'☂ CAPTURE con LUCKY UMBRELLA (tu casilla + 4 adyacentes)',cls:'warn',f:async()=>{let f=null;if(acts.some(a=>a.t==='capture'&&a.umb&&a.f!=null)){f=await pickFeature('LUCKY UMBRELLA: apuesta por 1 Característica del Reclutador',true);if(f==null)return;}const ok=await modal('Lucky Umbrella','Descartas la carta Lucky Umbrella para intentar capturar al Reclutador en tu casilla o en las adyacentes ortogonales (ignora Mayhem). Solo se puede usar una vez.',[{t:'Cancelar',v:false},{t:'CAPTURAR',v:true,pri:1}]);if(ok)submit(f!=null?{t:'capture',umb:true,f}:{t:'capture',umb:true});}});
  if(mv.length)P.buttons.push({t:'👣 Mover',f:()=>{G.ui.sub='move';render();}});
  const asks=acts.filter(a=>a.t==='ask'&&!a.both);
  if(acts.some(a=>a.t==='ask'&&a.both))P.buttons.push({t:'🌑 DARK CHANNELS (ASK a las 2 características)',f:()=>submit({t:'ask',both:true})});
  if(ui.sub==='punks'){const pk=acts.filter(a=>a.t==='punks');
    if(ui.sel==null){P.text+='<br>PUNKS: elige el Agente a teletransportar.';P.buttons=[...new Set(pk.map(a=>a.a))].map(k=>({t:agName(k),f:()=>{G.ui.sel=k;render();}}));P.buttons.push({t:'Cancelar',f:()=>{G.ui={sub:null,sel:null};render();}});return;}
    P.text+=`<br>PUNKS: ${agName(ui.sel)} irá a la casilla de otro Agente.`;pk.filter(a=>a.a===ui.sel).forEach(a=>P.targets.add(a.to));P.onCell=c=>{const a=pk.find(x=>x.a===G.ui.sel&&x.to===c);if(a)submit(a);};P.buttons=[{t:'Otro Agente',f:()=>{G.ui.sel=null;render();}},{t:'Cancelar',f:()=>{G.ui={sub:null,sel:null};render();}}];return;}
  for(const a of acts.filter(x=>x.t==='mb'))P.buttons.push({t:`🧠 MENTAL BLAST: dar ficha ${MBN[a.dir]}`,f:()=>submit(a)});
  if(S.sec&&S.sec.escort&&G.cfg.rog==='human'){P.buttons.push({t:'🐾 Ver cartas de Escolta',f:()=>showEscort()});
    for(const a of acts.filter(x=>x.t==='wp'))P.buttons.push({t:`🕵 WITNESS PROTECTION: intercambiar con ${agName(a.with)}`,f:()=>submit(a)});}
  if(acts.some(a=>a.t==='punks'))P.buttons.push({t:'🤘 PUNKS (Aliado, libre)',f:()=>{G.ui.sub='punks';G.ui.sel=null;render();}});
  for(const a of asks)P.buttons.push({t:`❓ ASK: ${fn(a.f)}${a.dolphin?' + 🐬 Dolphin':''}`,html:`<span class="chip">${icon(a.f)}ASK ${fn(a.f)}${a.dolphin?' + 🐬':''}</span>`,f:()=>submit(a)});
  if(acts.some(a=>a.t==='reveal'&&a.at==null))P.buttons.push({t:'🔎 REVEAL',f:()=>submit({t:'reveal'})});
  for(const a of acts.filter(x=>x.t==='reveal'&&x.at!=null))P.buttons.push({t:`🔮 DUNCAN: REVEAL a distancia en ${cn(a.at)}`,f:()=>submit(a)});
  for(const a of acts.filter(x=>x.t==='perrier'))P.buttons.push({t:a.bonus?'✍ PERRIER: carta extra tras REVEAL':'✍ PERRIER (libre): revelar la carta superior del mazo',f:()=>submit(a)});
  if(acts.some(a=>a.t==='shake'))P.buttons.push({t:'👊 SHAKEDOWN…',f:async()=>{const f=await pickFeature('SHAKEDOWN: elige una característica del tablero');if(f!=null)submit({t:'shake',f});}});
  if(acts.some(a=>a.t==='cross'))P.buttons.push({t:'✛ Psychic Crosshairs',f:()=>submit({t:'cross'})});
  if(acts.some(a=>a.t==='capture'&&!a.umb))P.buttons.push({t:'🎯 CAPTURE',cls:'warn',f:async()=>{const nf=acts.some(a=>a.t==='capture'&&!a.umb&&a.f!=null);let f=null;if(nf){f=await pickFeature('NUEVA CAPTURA: apuesta por 1 Característica de las cartas del Reclutador (puede ser una ya expuesta)',true);if(f==null)return;}
      const ok=await modal('Capturar',`<p>${agName(A.a)} intenta capturar al Reclutador en ${cn(cell)}${nf?' apostando por «'+fn(f)+'»':''}.</p>`,[{t:'Cancelar',v:false},{t:'CAPTURAR',v:true,pri:1}]);if(ok)submit(nf?{t:'capture',f}:{t:'capture'});}});
  if(acts.some(a=>a.t==='bill'))P.buttons.push({t:'🗿 Detect Weakness (libre)',f:()=>{G.ui.sub='bill';G.ui.sel=null;render();}});
  if(acts.some(a=>a.t==='dusty'))P.buttons.push({t:'🎧 Neuro Rhythm (libre)',f:()=>{G.ui.sub='dusty';G.ui.sel=null;render();}});
  P.buttons.push({t:'Terminar activación',pri:1,f:()=>submit({t:'endact'})});
  P.notes=true;}
function showEscort(){const S=G.S;if(!S.sec||!S.sec.escort)return;
  const nm={animal:'Animal Girl',decoy1:'Señuelo',decoy2:'Señuelo',decoy3:'Señuelo'};
  modal('Cartas de Escolta (secreto del Reclutador)',`<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">${S.sec.escort.map((k,i)=>`<div style="text-align:center;font-size:12px"><img src="${AS.escort[k]}" style="height:150px;border-radius:6px"><br>${agName(i)}<br><b>${nm[k]}</b></div>`).join('')}</div>`);}
async function pickFeature(title,allowExposed){
  return new Promise(res=>{let html='<div class="mgrid">';for(let f=0;f<16;f++){const dis=(!allowExposed&&G.S.pub.exposed.some(e=>e.f===f));html+=`<button data-f="${f}" class="${dis?'dis':''}"><img src="${AS.icon[f]}">${FE[f]}</button>`;}html+='</div>';
    const m=h(`<div class="modal"><div><h2>${title}</h2>${html}<div class="btns"><button class="btn" id="cx">Cancelar</button></div></div></div>`);
    m.querySelectorAll('.mgrid button').forEach(b=>b.onclick=()=>{m.remove();res(+b.dataset.f);});$('#cx',m).onclick=()=>{m.remove();res(null);};document.body.appendChild(m);});}
// ---------------- render ----------------
function cellXY(c){return [(c%6)*CS,Math.floor(c/6)*CS];}
function render(){
  const S=G.S;if(!S)return;
  renderTop();renderBoard();renderSheet();renderDrawer();renderImms();}
function renderTop(){
  const S=G.S,T=S.pub.T;const tr=$('#track');
  let html='';const alertsBy={};S.pub.alerts.forEach(a=>alertsBy[a.T]=a.n);
  const slipBy={};S.pub.slipTrack.forEach(s=>slipBy[s.T]=1);
  for(let t=5;t<=16;t++){const al=(t===5||(t>=7&&t%2===1));const off=(S.cfg.endT<16&&t>S.cfg.endT);
    const cl=['tp',al?'alert':'',t===T?'cur':'',t<T?'past':'',t===S.cfg.endT?'end':'',off?'off':''].join(' ');
    html+=`<div class="${cl}" id="tp${t}">${t===5?'01-05':String(t).padStart(2,'0')}${alertsBy[t]!=null?`<small>${alertsBy[t]}🧠</small>`:''}${slipBy[t]?'<span class="slip">⚡</span>':''}</div>`;}
  tr.innerHTML=html;const cur=$('#tp'+T);if(cur&&cur.scrollIntoView)cur.scrollIntoView({inline:'center',block:'nearest'});
  $('#rc').innerHTML=`<b>${M.totalRecruits(S)}</b>/${S.cfg.goal}<br><span style="font-size:10px">reclutas</span>`;
  const who=S.winner?'Fin de partida':(S.phase==='setup'?'Preparación':(S.phase==='R'?'Turno del Reclutador':'Turno de los Agentes'));
  $('#sub').innerHTML=`<span>${S.cfg.mode==='full'?'Partida completa':'Misión de entrenamiento'} · Ronda ${S.pub.round}</span><span>${who}${G.viewer===null?'':' · vista: '+(G.viewer==='R'?'Reclutador':'Agentes')}</span>`;}
function edgeSeg(a,b){const [x,y]=cellXY(Math.max(a,b)),lo=Math.min(a,b);
  if(Math.abs(a-b)===1)return [x,y,x,y+CS]; return [x,y,x+CS,y];}
function renderBoard(){
  const S=G.S,P=G.prompt,v=G.viewer;let s='';
  s+=`<image href="${AS.board}" x="0" y="0" width="1728" height="2016"/>`;
  // rejilla y coordenadas
  for(let i=0;i<=6;i++)s+=`<line x1="${i*CS}" y1="0" x2="${i*CS}" y2="2016" stroke="#2a1c0c" stroke-opacity=".45" stroke-width="3"/>`;
  for(let i=0;i<=7;i++)s+=`<line x1="0" y1="${i*CS}" x2="1728" y2="${i*CS}" stroke="#2a1c0c" stroke-opacity=".45" stroke-width="3"/>`;
  for(let c=0;c<6;c++)s+=`<text x="${c*CS+10}" y="30" font-size="26" fill="#000" fill-opacity=".55" font-weight="700">${'ABCDEF'[c]}</text>`;
  for(let r=0;r<7;r++)s+=`<text x="8" y="${r*CS+62}" font-size="26" fill="#000" fill-opacity=".55" font-weight="700">${r+1}</text>`;
  if(SET.labels)for(let c=0;c<42;c++){const [x,y]=cellXY(c);M.FEATS[c].forEach((f,k)=>{s+=`<image href="${AS.icon[f]}" x="${x+6+k*58}" y="${y+CS-62}" width="54" height="54" opacity=".95"/>`;});}
  // overlay secreto del Reclutador
  if(v==='R'&&G.secret&&S.rec.path.length){
    const hand=S.rec.hand;
    for(let c=0;c<42;c++){const [x,y]=cellXY(c);
      M.FEATS[c].forEach((f,k)=>{if(hand.includes(f)){const ex=S.pub.exposed.some(e=>e.f===f&&!(M.visited(S,c)));
        s+=`<circle cx="${x+CS-30-k*52}" cy="${y+CS-30}" r="24" fill="none" stroke="${ex?'#d33':'#3be37a'}" stroke-width="6"/>`;if(ex)s+=`<text x="${x+CS-30-k*52}" y="${y+CS-20}" font-size="34" fill="#d33" text-anchor="middle" font-weight="900">✕</text>`;}});}
    S.rec.path.forEach((c,i)=>{const [x,y]=cellXY(c);s+=`<circle cx="${x+34}" cy="${y+CS-34}" r="26" fill="#111" fill-opacity=".8" stroke="#fff" stroke-width="3"/><text x="${x+34}" y="${y+CS-24}" font-size="26" fill="#fff" text-anchor="middle" font-weight="700">${i+1}</text>`;});
    let pts=S.rec.path.map(c=>{const [x,y]=cellXY(c);return `${x+CS/2},${y+CS/2}`;}).join(' ');
    s+=`<polyline points="${pts}" fill="none" stroke="#3be3d0" stroke-opacity=".8" stroke-width="7" stroke-dasharray="14 8" stroke-linejoin="round"/>`;
    const cur=M.recCur(S),[cx,cy]=cellXY(cur);s+=`<rect x="${cx+5}" y="${cy+5}" width="${CS-10}" height="${CS-10}" fill="none" stroke="#3be3d0" stroke-width="8"/>`;
    if(S.pub.slip2Cell!=null&&S.rec.slip2Got&&!S.rec.slip2Used){const [x,y]=cellXY(S.pub.slip2Cell);s+=`<text x="${x+CS/2}" y="${y+CS/2}" font-size="70" fill="#f6d77a" text-anchor="middle" opacity=".6">✔</text>`;}
  }
  if(S.pub.searches)S.pub.searches.forEach(sr=>{const x=sr.v[1]*CS,y=sr.v[0]*CS;const ar=sr.found?'✔':({NO:'↖',NE:'↗',SO:'↙',SE:'↘'})[sr.quad];s+=`<circle cx="${x}" cy="${y}" r="34" fill="#6a2b8f" stroke="#fff" stroke-width="5"/><text x="${x}" y="${y+14}" font-size="40" fill="#fff" text-anchor="middle" font-weight="900">${ar}</text>`;});
  if(S.pub.tw){s+=`<polyline points="${S.pub.tw.verts.map(v=>(v[1]*CS)+','+(v[0]*CS)).join(' ')}" fill="none" stroke="#35d0ff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="26 14"/>`;}
  if(G.ui&&G.ui.sub==='tw'&&G.ui.twPath&&G.ui.twPath.length)s+=`<polyline points="${G.ui.twPath.map(v=>(v[1]*CS)+','+(v[0]*CS)).join(' ')}" fill="none" stroke="#ffd23c" stroke-width="14" stroke-linecap="round"/>`;
  for(const c of (S.pub.umb||[])){const [x,y]=cellXY(c);s+=`<text x="${x+CS-46}" y="${y+64}" font-size="64" text-anchor="middle">☂</text>`;}
  if(S.pub.oi!=null){const [x,y]=cellXY(S.pub.oi);s+=`<circle cx="${x+CS/2}" cy="${y+CS/2}" r="62" fill="#3a2a6a" stroke="#c9a8ff" stroke-width="6"/><text x="${x+CS/2}" y="${y+CS/2+22}" font-size="64" text-anchor="middle">☯</text>`;}
  if(S.pub.chaos&&S.pub.chaos.length)for(const c of S.pub.chaos){const [x,y]=cellXY(c);s+=`<rect x="${x+6}" y="${y+6}" width="${CS-12}" height="${CS-12}" fill="#c0262d" fill-opacity=".28" stroke="#ff4d4d" stroke-width="5" stroke-dasharray="18 10"/><text x="${x+CS/2}" y="${y+CS/2+22}" font-size="70" text-anchor="middle" fill="#ff6b6b" fill-opacity=".8">☢</text>`;}
  if(S.pub.hm!=null){const [x,y]=cellXY(S.pub.hm);s+=`<circle cx="${x+CS/2}" cy="${y+CS/2}" r="70" fill="#e8c26a" stroke="#5a3b00" stroke-width="6"/><text x="${x+CS/2}" y="${y+CS/2+28}" font-size="84" text-anchor="middle">🏠</text>`;}
  if(S.pub.net!=null){const [x,y]=cellXY(S.pub.net);s+=`<rect x="${x-CS+10}" y="${y-CS+10}" width="${3*CS-20}" height="${3*CS-20}" fill="#7a3fb0" fill-opacity=".12" stroke="#b27cff" stroke-width="6" stroke-dasharray="20 12"/><text x="${x+CS/2}" y="${y+CS/2+16}" font-size="60" text-anchor="middle">🕸</text>`;}
  for(const m of (S.pub.mb||[])){const [x,y]=cellXY(m.cell);const ar={U:'▲',D:'▼',L:'◀',R:'▶'}[m.dir];s+=`<text x="${x+CS-30}" y="${y+CS-12}" font-size="64" text-anchor="middle" fill="#ff5a5a" stroke="#000" stroke-width="3" paint-order="stroke">${ar}</text>`;}
  if(S.pub.mapLoc){const x=S.pub.mapLoc[1]*CS,y=S.pub.mapLoc[0]*CS;s+=`<circle cx="${x}" cy="${y}" r="34" fill="#2b5f8f" stroke="#fff" stroke-width="5"/><text x="${x}" y="${y+12}" font-size="32" fill="#fff" text-anchor="middle" font-weight="900">📍</text>`;}
  if(S.pub.mwV){const x=S.pub.mwV[1]*CS,y=S.pub.mwV[0]*CS;s+=`<circle cx="${x}" cy="${y}" r="34" fill="#1d6b78" stroke="#fff" stroke-width="5"/><text x="${x}" y="${y+12}" font-size="32" fill="#fff" text-anchor="middle" font-weight="900">🕸</text>`;}
  if(v==='R'&&G.secret&&S.rec.dw!=null){const [x,y]=cellXY(S.rec.dw);s+=`<circle cx="${x+CS-40}" cy="${y+40}" r="30" fill="#6a2b8f" stroke="#fff" stroke-width="4"/><text x="${x+CS-40}" y="${y+52}" font-size="34" fill="#fff" text-anchor="middle" font-weight="900">D</text>`;}
  // Templos
  M.TEMPLES.forEach(c=>{const [x,y]=cellXY(c);s+=`<rect x="${x+4}" y="${y+4}" width="${CS-8}" height="${CS-8}" fill="none" stroke="#f6d77a" stroke-width="5" stroke-dasharray="10 8" stroke-opacity=".8"/>`;});
  // mayhem
  S.pub.mayhem.forEach(k=>{const [a,b]=k.split('-').map(Number);const [x1,y1,x2,y2]=edgeSeg(a,b);
    s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#7a0f08" stroke-width="22" stroke-linecap="round"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ff5a3a" stroke-width="12" stroke-linecap="round" stroke-dasharray="26 12"/>`;});
  // STEP, notas, slip2
  Object.keys(S.pub.step).forEach(c=>{const [x,y]=cellXY(+c);s+=`<g transform="translate(${x+CS-96},${y+20})"><circle cx="30" cy="30" r="32" fill="#a31c12" stroke="#fff" stroke-width="4"/><text x="30" y="42" font-size="34" text-anchor="middle" fill="#fff">👣</text></g>`;});
  const per={};
  S.pub.notes.forEach(n=>{const k=per[n.cell]=(per[n.cell]||0);per[n.cell]++;const [x,y]=cellXY(n.cell);
    s+=`<g transform="translate(${x+8+k*48},${y+CS-122})"><rect width="64" height="44" rx="8" fill="${n.conf?'#2e9b4f':'#f4f0e0'}" stroke="#222" stroke-width="3"/><text x="32" y="31" font-size="24" text-anchor="middle" fill="${n.conf?'#fff':'#222'}" font-weight="700">${esc(n.text||'')}</text></g>`;});
  if(S.pub.slip2Cell!=null&&!S.pub.slipTrack.length){const [x,y]=cellXY(S.pub.slip2Cell);s+=`<g transform="translate(${x+CS-66},${y+CS/2-30})"><circle cx="28" cy="28" r="28" fill="#f6d77a" stroke="#6b4a00" stroke-width="4"/><text x="28" y="38" font-size="30" text-anchor="middle">⚡</text></g>`;}
  if(S.pub.slip3Cell!=null&&S.pub.slipTrack.length<2){const [x,y]=cellXY(S.pub.slip3Cell);s+=`<g transform="translate(${x+CS-66},${y+CS/2-30})"><circle cx="28" cy="28" r="28" fill="#f6d77a" stroke="#6b4a00" stroke-width="4"/><text x="28" y="38" font-size="30" text-anchor="middle">⚡</text></g>`;}
  // Inmortales
  S.pub.imm.forEach((c,i)=>{if(c==null)return;const [x,y]=cellXY(c);const selI=G.ui&&G.ui.immSel===i;s+=`<g transform="translate(${x+6},${y+6})">${selI?'<circle cx="38" cy="38" r="52" fill="none" stroke="#ffe07a" stroke-width="9" stroke-dasharray="16 8"/>':''}<circle cx="38" cy="38" r="38" fill="#111" stroke="${selI?'#ffe07a':'#c9c9c9'}" stroke-width="5"/><clipPath id="ci${i}"><circle cx="38" cy="38" r="33"/></clipPath><image href="${AS.face['imm'+(i+1)]}" x="5" y="5" width="66" height="66" clip-path="url(#ci${i})" preserveAspectRatio="xMidYMid slice"/><text x="38" y="86" font-size="22" text-anchor="middle" fill="#fff" stroke="#000" stroke-width="4" paint-order="stroke" font-weight="900">☠${i+1}</text></g>`;});
  // Agentes
  const byc={};S.pub.agents.forEach((g,i)=>{if(g.cell==null)return;(byc[g.cell]=byc[g.cell]||[]).push(i);});
  const slots=[[CS-86,CS-190],[CS-150,CS-190],[CS-86,CS-130],[CS-150,CS-130]];
  Object.keys(byc).forEach(c=>{const [x,y]=cellXY(+c);byc[c].forEach((i,k)=>{const g=S.pub.agents[i];const [ox,oy]=slots[k];const act=S.act&&S.act.a===i;
    s+=`<g transform="translate(${x+ox},${y+oy})" opacity="${g.done&&!act?0.55:1}"><circle cx="30" cy="30" r="31" fill="#000" stroke="${AGCOL[i]}" stroke-width="${act?9:6}"/><clipPath id="ca${i}"><circle cx="30" cy="30" r="27"/></clipPath><image href="${AS.face[g.id||AGKEY[i]]}" x="3" y="3" width="54" height="54" clip-path="url(#ca${i})" preserveAspectRatio="xMidYMid slice"/>${g.done&&!act?'<text x="30" y="42" font-size="34" text-anchor="middle">💤</text>':''}</g>`;});});
  // resaltado de destinos / aristas
  if(P){P.targets.forEach(c=>{const [x,y]=cellXY(c);s+=`<rect x="${x+3}" y="${y+3}" width="${CS-6}" height="${CS-6}" fill="#f6d77a" fill-opacity=".22" stroke="#ffe07a" stroke-width="7" class="tg"/>`;});
    if(P.verts)P.verts.forEach(v=>{s+=`<circle cx="${v[1]*CS}" cy="${v[0]*CS}" r="26" fill="#ffe07a" fill-opacity=".7" stroke="#fff" stroke-width="6"/>`;});
    if(P.edges)P.edges.forEach(e=>{const [x1,y1,x2,y2]=edgeSeg(e[0],e[1]);s+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#ffe07a" stroke-opacity=".55" stroke-width="26" stroke-linecap="round"/>`;});}
  $('#board').innerHTML=s;}
function esc(t){return String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));}
function renderSheet(){
  const sh=$('#sheet'),P=G.prompt,S=G.S;
  if(S.winner){sh.innerHTML=`<div class="msg">${evText({t:'win',who:S.winner,why:S.why})}</div>`;return;}
  if(!P){sh.innerHTML=`<div class="msg">${G.viewer===null?'…':(anyHuman()?'La IA está pensando…':'IA vs IA…')}</div>`;return;}
  let html=`<div class="msg">${P.text}</div>`;
  if(P.cards)html+=`<div class="cards">${P.cards.map(k=>`<img class="big" src="${AS[k]||AS.rcard[k.split('_')[1]]}">`).join('')}</div>`;
  html+='<div class="btns" id="pb"></div>';sh.innerHTML=html;
  const pb=$('#pb',sh);
  P.buttons.forEach(b=>{const x=h(`<button class="btn ${b.pri?'pri':''} ${b.cls||''}">${b.html||b.t}</button>`);x.onclick=b.f;pb.appendChild(x);});
  if(P.notes&&G.viewer==='A'){const nb=h('<button class="btn">📝 Nota mental</button>');nb.onclick=noteDialog;pb.appendChild(nb);}
  if(P.secretHint&&G.viewer==='R'){const sb=h(`<button class="btn ${G.secret?'on':''}">🗺 Mapa secreto ${G.secret?'ON':'OFF'}</button>`);sb.onclick=()=>{G.secret=!G.secret;render();};pb.appendChild(sb);}}
function noteDialog(){
  const S=G.S;
  const m=h(`<div class="modal"><div><h2>Notas mentales</h2><p class="note">En el tablero: ${S.pub.notes.length}/15. Las notas confirmadas (verdes) no se pueden mover ni quitar.</p><input id="nt" maxlength="6" placeholder="texto (p. ej. 7, X8, ?)" style="width:100%;padding:8px;border-radius:8px;border:1px solid #8b6c42;background:#111;color:#fff"><div class="btns"><button class="btn" id="n0">Cancelar</button><button class="btn" id="n1">Quitar nota…</button><button class="btn pri" id="n2">Colocar…</button></div></div></div>`);
  document.body.appendChild(m);
  $('#n0',m).onclick=()=>m.remove();
  $('#n1',m).onclick=()=>{m.remove();G.noteMode={type:'del'};toast('Toca una casilla para quitar sus notas sin confirmar');};
  $('#n2',m).onclick=()=>{const t=$('#nt',m).value;m.remove();G.noteMode={type:'put',text:t};toast('Toca la casilla donde colocar la nota');};
}
// ---------------- cajón ----------------
function renderDrawer(){
  const S=G.S,d=$('#drawer');let html='';
  html+=`<div class="row"><button class="btn" id="dClose">✕ Cerrar</button><button class="btn" id="dMenu">Menú principal</button></div>`;
  html+=`<h3>Opciones</h3><label><input type="checkbox" id="oAn" ${SET.announce?'checked':''}> Avisos con OK al actuar el rival / el motor</label><label><input type="checkbox" id="oLb" ${SET.labels?'checked':''}> Etiquetas de características en cada casilla</label><label><input type="checkbox" id="oLg" ${SET.log?'checked':''}> Historial de acciones (ayuda de memoria)</label>`;
  const v=G.viewer;
  if(v==='R'){html+=`<h3>Tus 3 cartas secretas</h3><div class="cards">${S.rec.hand.map(f=>`<img src="${AS.featcard[f]}" ${S.pub.exposed.some(e=>e.f===f)?'style="outline:3px solid #d33"':''}>`).join('')}</div>`;
    if(S.rec.card)html+=`<h3>Tu carta</h3><div class="cards"><img class="big" src="${AS.rcard[S.rec.card]}"></div><p class="note">MIND SLIP principal: ${S.pub.slip1?'disponible':'usado'} · 2.º MIND SLIP: ${S.pub.slip2Cell==null?'—':(S.rec.slip2Got?(S.rec.slip2Used?'usado':'recogido (secreto)'):'sin recoger en '+cn(S.pub.slip2Cell))}</p>`;}
  if(S.cfg.mode==='full'){html+=`<h3>Reclutamiento Inmortal</h3><div class="cards">${S.pub.immCards.map(f=>`<img src="${AS.featcard[f]}">`).join('')||'<span class="note">sin cartas</span>'}</div><p class="note">Descartadas: ${S.pub.immDiscard.map(fn).join(', ')||'—'}</p>`;}
  if(S.pub.exposed.length)html+=`<h3>Cartas expuestas del Reclutador</h3><div class="cards">${S.pub.exposed.map(e=>`<img src="${AS.featcard[e.f]}">`).join('')}</div>`;
  if(S.pub.perrier&&S.pub.perrier.length)html+=`<h3>Cartas reveladas por Perrier</h3><div class="cards">${S.pub.perrier.map(f=>`<img src="${AS.featcard[f]}">`).join('')}</div><div class="note">Ninguna está en la mano del Reclutador.</div>`;
  if(S.pub.oiF!=null)html+=`<h3>Original Immortal</h3><div class="cards"><img src="${AS.featcard[S.pub.oiF]}"></div>`;
  html+=`<h3>Agentes</h3><div class="cards">${(S.cfg.mode==='full'?S.pub.agents.map(g=>g.id):[]).map(k=>`<img src="${AS.acard[k]}">`).join('')||'<span class="note">Sin habilidades en la misión de entrenamiento.</span>'}</div>`;
  if(S.pub.ally.dolphin&&S.cfg.mode==='full')html+=`<p class="note">Aliado disponible: Black Ops Dolphin <img src="${AS.dolphin}" style="width:60px;vertical-align:middle"></p>`;
  html+=`<h3>Leyenda</h3><div class="row">${[...Array(16).keys()].map(f=>`<span class="chip" style="font-size:12px;width:48%">${icon(f)}${fn(f)}${S.pub.immRecruits[f]?' 🧠':''}</span>`).join('')}</div>`;
  const logAllowed=(v==='R')||SET.log;
  if(logAllowed){html+=`<h3>Historial</h3><div class="log">${G.hist.map(x=>x.pub.map(t=>`<div>${t}</div>`).join('')+(v==='R'?x.rec.map(t=>`<div style="color:#8fe">${t}</div>`).join(''):'')).join('')||'—'}</div>`;}
  html+=`<h3>IA</h3><p class="note">Partidas jugadas: ${PROFILE.games}. Modelo de movimiento aprendido: [${PROFILE.W.map(x=>x.toFixed(2)).join(', ')}].</p><div class="row"><button class="btn" id="dTrain">Entrenar IA (autojuego)</button><button class="btn" id="dReset">Reiniciar aprendizaje</button></div>`;
  html+=`<h3>Reglas</h3><div class="row"><button class="btn" id="dRules">Resumen de reglas</button></div>`;
  d.innerHTML=html;
  $('#dClose').onclick=()=>toggleDrawer(false);$('#dMenu').onclick=()=>{toggleDrawer(false);showMenu();};
  $('#oAn').onchange=e=>{SET.announce=e.target.checked;saveSet();};$('#oLb').onchange=e=>{SET.labels=e.target.checked;saveSet();render();};$('#oLg').onchange=e=>{SET.log=e.target.checked;saveSet();renderDrawer();};
  $('#dRules').onclick=showRules;$('#dTrain').onclick=()=>trainAI();$('#dReset').onclick=()=>{PROFILE=Object.assign({W:A1.DEFAULT_W.slice(),risk:{k:14,tau:0.10},games:0,recWinsAI:0,rogWinsAI:0,hist:[],bd:{}},TRAINED?JSON.parse(JSON.stringify(TRAINED)):{});saveProfile();renderDrawer();toast('Aprendizaje reiniciado');};}
function toggleDrawer(o){$('#drawer').classList.toggle('open',o);$('#veil').classList.toggle('on',o);}
async function trainAI(){
  toggleDrawer(false);const n=6;let rw=0;
  const msg=h('<div class="modal"><div><h2>Entrenando…</h2><p id="tp">0/'+n+'</p></div></div>');document.body.appendChild(msg);
  for(let g=0;g<n;g++){await sleep(30);
    const S=M.newGame({mode:G.cfg?G.cfg.mode:'training',rogues:1});const bA=A2.newBrain();bA.W=PROFILE.W.slice();const bR=A3.newRBrain();bR.Wopp=PROFILE.W.slice();bR.risk=Object.assign({},PROFILE.risk);let k=0;
    while(!S.winner&&k++<4000){const d=M.decision(S);const a=d.who==='R'?A3.recruiterAction(S,bR):A2.rogueAction(S,bA);if(!a)break;M.act(S,a);if(k%40===0)await sleep(0);}
    if(S.winner==='R')rw++;PROFILE.W=A1.learnFromGame(PROFILE.W,S,0.02,3);PROFILE.games++;
    if(S.winner==='A'&&S.why==='capture')PROFILE.risk.tau=Math.max(0.04,PROFILE.risk.tau*0.97);else if(S.winner==='R')PROFILE.risk.tau=Math.min(0.25,PROFILE.risk.tau*1.02);
    $('#tp',msg).textContent=(g+1)+'/'+n;}
  saveProfile();msg.remove();toast(`Autojuego terminado (Reclutador ganó ${rw}/${n})`);if(G.S)renderDrawer();}
// ---------------- menú ----------------
function showMenu(){
  const m=$('#menu');m.style.display='block';
  m.innerHTML=`<h1>MIND MGMT</h1><p class="note">El «juego» de espionaje psíquico · Reclutador contra Agentes Rebeldes</p>
  <div class="sec"><b>Modo de juego</b><div class="opts" id="mMode"><button class="btn on" data-v="full">Partida completa</button><button class="btn" data-v="training">Misión de entrenamiento</button></div></div>
  <div class="sec"><b>Quién juega</b><div class="opts" id="mWho"><button class="btn on" data-v="hr">Yo Reclutador · IA Agentes</button><button class="btn" data-v="ha">Yo Agentes · IA Reclutador</button><button class="btn" data-v="hh">Humano vs Humano (mismo dispositivo)</button><button class="btn" data-v="aa">IA vs IA (ver)</button></div></div>
  <div class="sec" id="mRog" style="display:none"><b>Jugadores Agentes (afecta al orden de colocación de Mayhem)</b><div class="opts" id="mN">${[1,2,3,4].map(n=>`<button class="btn ${n===1?'on':''}" data-v="${n}">${n}</button>`).join('')}</div></div>
  <div class="sec"><b>Módulos SHIFT (opcionales)</b><div class="opts" id="mShift">${SHIFTS.map(x=>`<button class="btn" data-v="${x[0]}">${x[1]}</button>`).join('')}</div></div>
  <div class="sec"><button class="btn pri" id="mGo" style="width:100%;font-size:18px">▶ Empezar</button></div>
  <div class="sec"><div class="opts"><button class="btn" id="mRules">Reglas</button><button class="btn" id="mTrain">Entrenar IA</button></div><p class="note">IA autoadaptativa: aprende de cómo se mueve el humano (pesos: [${PROFILE.W.map(x=>x.toFixed(2)).join(', ')}], ${PROFILE.games} partidas).</p></div>`;
  const sel={mode:'full',who:'hr',n:1,shift:[]};$('#mShift',m).querySelectorAll('button').forEach(b=>b.onclick=()=>{b.classList.toggle('on');const v=b.dataset.v,i=sel.shift.indexOf(v);if(i>=0)sel.shift.splice(i,1);else sel.shift.push(v);});
  const grp=(id,k)=>{$(id,m).querySelectorAll('button').forEach(b=>b.onclick=()=>{$(id,m).querySelectorAll('button').forEach(x=>x.classList.remove('on'));b.classList.add('on');sel[k]=b.dataset.v;$('#mRog',m).style.display=(sel.who==='hh')?'block':'none';});};
  grp('#mMode','mode');grp('#mWho','who');grp('#mN','n');
  $('#mGo',m).onclick=()=>{const w=sel.who;startGame({mode:sel.mode,rec:(w==='hr'||w==='hh')?'human':'ai',rog:(w==='ha'||w==='hh')?'human':'ai',rogues:w==='hh'?+sel.n:1,shift:sel.mode==='full'?sel.shift.slice():[]});};
  $('#mRules',m).onclick=showRules;$('#mTrain',m).onclick=()=>trainAI();}
function showRules(){openRules(null);}
// ---------------- Columna de Inmortales (derecha) + qué pueden hacer ----------------
function immLabel(i){const S=G.S;return (i===0&&M.hasShift(S,'rhm'))?'Right-Hand Man':'Inmortal '+(i+1);}
function immInfoHTML(i){
  const S=G.S,c=S.pub.imm[i],F=M.FEATS,FE_=M.FEAT_ES;if(c==null)return `<b>${immLabel(i)}</b><br>Fuera del juego.`;
  const rt=S.phase==='R'&&!S.winner,t=S.turn,L=[];
  L.push(`<b>${immLabel(i)}</b> · casilla <b>${cn(c)}</b>${F[c].length?' ('+F[c].map(f=>FE_[f]).join(', ')+')':''}`);
  const mv=M.immMovesOf(S,i);
  let mvTxt=mv.length?mv.map(cn).join(', '):'ninguna (bloqueado)';
  L.push(`<u>Movimiento:</u> 1 casilla, ortogonal o diagonal; no a otro Inmortal ni a través de Mayhem. Ahora puede ir a: ${mvTxt}.`+(rt?(t.imm===0&&!t.inq?' <i>Aún puedes mover un Inmortal este turno.</i>':' <i>Ya has movido un Inmortal este turno.</i>'):''));
  if(i===0&&M.hasShift(S,'rhm')){try{const r=M.rhmReach(S);L.push(`<u>Right-Hand Man:</u> en lugar de mover un Inmortal puede moverse hasta 2 casillas ortogonales ignorando Mayhem (ahora: ${r.length?r.map(cn).join(', '):'ninguna'}) y, si no has visitado su casilla, contacta reclutas con tus Características.`);}catch(e){}}
  const ags=S.pub.agents.map((g,k)=>g.cell===c?agName(k):null).filter(Boolean);
  L.push(`<u>Bloqueo:</u> mientras esté ahí, ${ags.length?ags.join(', ')+' no puede'+(ags.length>1?'n':'')+' ':'ningún Agente en su casilla puede '}usar ASK, REVEAL ni CAPTURE`+(F[c].length?`, y nadie puede hacer ASK sobre ${F[c].map(f=>FE_[f]).join(' / ')}`:'')+'.');
  const cards=S.pub.immCards,can=M.contactOptions(S),R=[];
  cards.forEach(f=>{if(!F[c].includes(f))return;const others=S.pub.imm.map((cc,k)=>k!==i&&cc!=null&&F[cc].includes(f)?cn(cc):null).filter(Boolean);
    R.push(`${FE_[f]}: ${can.includes(f)?'<b>¡puede reclutar ya!</b> (con '+others.join(', ')+')':(others.length?'con '+others.join(', ')+' pero algo lo impide (Mental Block / Psychic Net)':'necesita otro Inmortal en una casilla con esa Característica')}`);});
  L.push(`<u>Reclutar:</u> `+(R.length?R.join('; '):'su casilla no tiene ninguna Característica de tus cartas de Reclutamiento Inmortal ('+(cards.length?cards.map(f=>FE_[f]).join(', '):'sin cartas')+').'));
  L.push(`<u>Agentes:</u> un Agente en su casilla puede hacer SHAKEDOWN contra él y empujarlo 1 casilla ortogonal (no a Mayhem ni a otro Inmortal).`);
  return L.join('<br>');}
function selImm(i){
  const S=G.S;if(!S)return;G.ui=G.ui||{};
  if(G.ui.immSel===i){G.ui.immSel=null;if(G.ui.sub==='imm'){G.ui.sub=null;G.ui.sel=null;}try{if(G.resolve&&G.curD)G.prompt=buildPrompt(G.curD);}catch(e){}render();return;}
  G.ui.immSel=i;
  try{const d=M.decision(S);if(d&&d.kind==='rturn'&&G.prompt&&d.acts&&d.acts.some(a=>a.t==='imm'&&a.i===i)){G.ui.sub='imm';G.ui.sel=i;}else if(G.ui.sub==='imm'){G.ui.sub=null;G.ui.sel=null;}}catch(e){}
  try{if(G.resolve&&G.curD&&G.prompt)G.prompt=buildPrompt(G.curD);}catch(e){}
  render();}
function renderImms(){
  const S=G.S,el=$('#imms'),inf=$('#immInfo');if(!el)return;
  if(!S||S.cfg.mode!=='full'||!S.pub.imm.length||S.pub.imm.every(c=>c==null)){el.style.display='none';inf.style.display='none';return;}
  el.style.display='flex';
  el.innerHTML=S.pub.imm.map((c,i)=>`<button class="imt ${G.ui.immSel===i?'on':''} ${c==null?'off':''}" data-i="${i}" title="${immLabel(i)}"><img src="${AS.face['imm'+(i+1)]}"><small>${i===0&&M.hasShift(S,'rhm')?'RHM':(c==null?'—':cn(c))}</small></button>`).join('');
  $$('.imt',el).forEach(b=>{b.onclick=e=>{e.stopPropagation();selImm(+b.dataset.i);};});
  if(G.ui.immSel!=null&&S.pub.imm[G.ui.immSel]!=null||G.ui.immSel!=null){inf.style.display='block';inf.innerHTML=immInfoHTML(G.ui.immSel)+'<button class="immx">✕</button>';$('.immx',inf).onclick=e=>{e.stopPropagation();G.ui.immSel=null;if(G.ui.sub==='imm'){G.ui.sub=null;G.ui.sel=null;}try{if(G.resolve&&G.curD)G.prompt=buildPrompt(G.curD);}catch(e){}render();};}
  else inf.style.display='none';}

// ---------------- Reglamento consultable durante la partida ----------------
let RB=null;
function rbLoad(){if(RB)return RB;const doc=new DOMParser().parseFromString('<body>'+(window.RULEBOOK_HTML||'')+'</body>','text/html');
  RB=[...doc.querySelectorAll('section')].map(s=>({id:s.id,t:s.dataset.t,k:(s.dataset.k||'').toLowerCase(),h:s.innerHTML,x:(s.textContent+' '+s.dataset.t+' '+s.dataset.k).toLowerCase()}));return RB;}
const RB_CTX={rstart:'turno-rec',maploc:'shift-mindmap',mayhem:'mayhem-templos',rcard:'slip',rturn:'turno-rec',rstep:'step',step:'step',slip:'slip',slip2:'slip',slip3:'slip',
 imm:'inmortales',extra:'inmortales',push:'shakedown',aturn:'turno-ag',agent:'habilidades',askans:'ask',end:'tiempo',rhmc:'shift-rhm',hm:'shift-hm',chaos:'shift-hm',chaosdir:'shift-hm',
 mbplace:'shift-mb',mwrec:'shift-mw',agsub:'shift-mw',oi:'shift-oi',umb:'shift-oi',dw:'shift-dream',army:'shift-net'};
function rbCtx(){try{const S=G.S;if(!S)return null;if(S.winner)return 'objetivo';const d=M.decision(S);return RB_CTX[d&&d.kind]||(S.phase==='R'?'turno-rec':'turno-ag');}catch(e){return null;}}
function openRules(id){
  rbLoad();let p=document.getElementById('rb');
  if(!p){p=h('<div id="rb"><div class="rbh"><b>📖 Reglas</b><input id="rbq" type="search" placeholder="Buscar (ej. mind slip, tripwire, ask…)" autocomplete="off"><button id="rbn" class="btn">Ahora</button><button id="rbs" class="btn" title="Tamaño">⇕</button><button id="rbx" class="btn">✕</button></div><div id="rbc"></div><div id="rbl"></div></div>');document.body.appendChild(p);
    $('#rbx',p).onclick=()=>{p.remove();};$('#rbn',p).onclick=()=>openRules(rbCtx());{const hs=['28vh','56vh','86vh'];let hi=1;$('#rbs',p).onclick=()=>{hi=(hi+1)%3;p.style.height=hs[hi];};}
    $('#rbq',p).oninput=e=>rbRender(e.target.value.trim(),null);
    ['touchstart','mousedown','click'].forEach(ev=>p.addEventListener(ev,e=>e.stopPropagation()));}
  $('#rbq',p).value='';rbRender('',id);}
function rbMark(html,q){if(!q)return html;const re=new RegExp('('+q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi');return html.split(/(<[^>]+>)/).map(s=>s[0]==='<'?s:s.replace(re,'<mark>$1</mark>')).join('');}
function rbRender(q,id){
  const p=$('#rb');if(!p)return;const ql=q.toLowerCase();const all=rbLoad();
  const list=ql?all.filter(s=>ql.split(/\s+/).every(w=>s.x.includes(w))):all;
  $('#rbc',p).innerHTML=all.map(s=>`<button class="rbchip ${s.id===id?'on':''}" data-id="${s.id}">${s.t.replace(/^SHIFT · /,'⚙ ')}</button>`).join('');
  $('#rbl',p).innerHTML=list.length?list.map(s=>`<section id="rbs-${s.id}" class="${s.id===id?'cur':''}"><h4>${rbMark(s.t,q.split(/\s+/)[0])}</h4>${rbMark(s.h,q.split(/\s+/)[0])}</section>`).join(''):'<p class="note">Sin resultados.</p>';
  $$('.rbchip',p).forEach(b=>b.onclick=()=>{const t=document.getElementById('rbs-'+b.dataset.id);if(!t){$('#rbq',p).value='';rbRender('',b.dataset.id);}else{$$('#rbl section',p).forEach(x=>x.classList.remove('cur'));t.classList.add('cur');t.scrollIntoView({block:'start'});}$$('.rbchip',p).forEach(x=>x.classList.toggle('on',x===b));});
  if(id){const t=document.getElementById('rbs-'+id);if(t)setTimeout(()=>{t.scrollIntoView({block:'start'});const c=$('.rbchip.on',p);if(c&&c.scrollIntoView)c.scrollIntoView({inline:'center',block:'nearest'});},30);}}

// ---------------- zoom / interacción ----------------
function fitView(){const bw=$('#bw');const r=bw.getBoundingClientRect();const ar=r.width/r.height;let w=1728,hh=2016;
  if(ar>1728/2016){hh=2016;w=hh*ar;}else{w=1728;hh=w/ar;}
  G.view={x:(1728-w)/2,y:(2016-hh)/2,w,h:hh};applyView();}
function applyView(){const v=G.view;$('#board').setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`);}
function setupPointer(){
  const svg=$('#board');const ptrs=new Map();let start=null,moved=false,pinch=null;
  const toSvg=(cx,cy)=>{const r=svg.getBoundingClientRect();const v=G.view;return [v.x+(cx-r.left)/r.width*v.w,v.y+(cy-r.top)/r.height*v.h];};
  svg.addEventListener('pointerdown',e=>{svg.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=false;start={x:e.clientX,y:e.clientY,vx:G.view.x,vy:G.view.y};if(ptrs.size===2){const [a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),w:G.view.w};}});
  svg.addEventListener('pointermove',e=>{if(!ptrs.has(e.pointerId))return;ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(ptrs.size===2&&pinch){const [a,b]=[...ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);const r=svg.getBoundingClientRect();const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;const [sx,sy]=toSvg(mx,my);
      const nw=Math.max(500,Math.min(2400,pinch.w*pinch.d/d));const k=nw/G.view.w;G.view.w=nw;G.view.h=G.view.h*k;G.view.x=sx-(sx-G.view.x)*k;G.view.y=sy-(sy-G.view.y)*k;moved=true;applyView();return;}
    if(ptrs.size===1&&start){const dx=e.clientX-start.x,dy=e.clientY-start.y;if(Math.hypot(dx,dy)>8)moved=true;if(moved){const r=svg.getBoundingClientRect();G.view.x=start.vx-dx/r.width*G.view.w;G.view.y=start.vy-dy/r.height*G.view.h;applyView();}}});
  const up=e=>{if(ptrs.has(e.pointerId)){const was=ptrs.size;ptrs.delete(e.pointerId);if(!moved&&was===1)onBoardClick(e.clientX,e.clientY);if(ptrs.size<2)pinch=null;}};
  svg.addEventListener('pointerup',up);svg.addEventListener('pointercancel',e=>{ptrs.delete(e.pointerId);});
  svg.addEventListener('wheel',e=>{e.preventDefault();const [sx,sy]=toSvg(e.clientX,e.clientY);const k=e.deltaY>0?1.12:0.89;const nw=Math.max(500,Math.min(2400,G.view.w*k));const kk=nw/G.view.w;G.view.w=nw;G.view.h*=kk;G.view.x=sx-(sx-G.view.x)*kk;G.view.y=sy-(sy-G.view.y)*kk;applyView();},{passive:false});
  function onBoardClick(cx,cy){const [x,y]=toSvg(cx,cy);const c=Math.floor(x/CS),r=Math.floor(y/CS);if(c<0||c>5||r<0||r>6)return;const cell=r*6+c;
    if(G.noteMode){const nm=G.noteMode;G.noteMode=null;if(nm.type==='put'){if(!M.addNote(G.S,cell,nm.text))toast('No quedan Notas Mentales (15)');}else{G.S.pub.notes.filter(n=>n.cell===cell&&!n.conf).forEach(n=>M.removeNote(G.S,n.id));}render();return;}
    const P=G.prompt;
    if(P&&P.verts&&P.onVert){let best=null,bd=1e9;for(const v of P.verts){const d=Math.hypot(x-v[1]*CS,y-v[0]*CS);if(d<bd){bd=d;best=v;}}if(best&&bd<110){P.onVert(best);return;}}
    if(P&&P.edges&&P.onEdge){let best=null,bd=1e9;for(const e of P.edges){const [x1,y1,x2,y2]=edgeSeg(e[0],e[1]);const dx=Math.max(Math.min(x,Math.max(x1,x2)),Math.min(x1,x2))-x,dy=Math.max(Math.min(y,Math.max(y1,y2)),Math.min(y1,y2))-y;const d=Math.hypot(dx,dy);if(d<bd){bd=d;best=e;}}
      if(best&&bd<60){P.onEdge(best[0],best[1]);return;}}
    if(P&&P.onCell&&P.targets.has(cell)){P.onCell(cell);return;}
    cellInfo(cell);}
}
function stackPick(items,where){return new Promise(res=>{
  const m=h(`<div class="modal"><div><h2>Casilla ${where}: ¿qué Agente?</h2><button class="x" style="position:absolute;right:10px;top:8px;font-size:20px">✕</button><div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:12px 0">${items.map((it,i)=>`<div style="text-align:center"><img src="${AS.face[G.S.pub.agents[it.a].id]}" style="width:78px;height:78px;border-radius:50%;border:4px solid ${AGCOL[it.a]}"><br><b>${agName(it.a)}</b><br><button data-i="${i}">Elegir</button></div>`).join('')}</div></div></div>`);
  document.body.appendChild(m);m.addEventListener('click',e=>e.stopPropagation());m.addEventListener('pointerdown',e=>e.stopPropagation());
  m.querySelector('.x').onclick=()=>{m.remove();res(null);};m.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>{m.remove();res(items[+b.dataset.i]);});});}
function cellInfo(c){const S=G.S;let t=`<b>${cn(c)}</b> `;if(M.TEMPLE[c])t+='— Templo (movimiento diagonal permitido).';else t+=M.FEATS[c].map(f=>icon(f)+fn(f)).join(' &nbsp; ');
  const ag=S.pub.agents.map((g,i)=>g.cell===c?agName(i):null).filter(Boolean);if(ag.length)t+=`<br>Agentes: ${ag.join(', ')}`;
  const im=S.pub.imm.map((x,i)=>x===c?'Inmortal '+(i+1):null).filter(Boolean);if(im.length)t+=`<br>${im.join(', ')}`;
  if(S.pub.step[c])t+='<br>👣 STEP';S.pub.notes.filter(n=>n.cell===c).forEach(n=>t+=`<br>Nota ${n.conf?'confirmada':'sin confirmar'}: ${esc(n.text)}`);
  if(G.viewer==='R'&&G.secret){const k=S.rec.path.indexOf(c);if(k>=0)t+=`<br>Visitada en ${k+1}`;}
  toast(t);}
// ---------------- arranque ----------------
function boot(){
  document.body.innerHTML=`<div id="app"><div id="top"><button class="hb" id="hb">☰</button><button class="hb" id="rbb" title="Reglas">📖</button><div id="track"></div><div id="rc"></div></div><div id="sub"></div><div id="bw"><svg id="board" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet"></svg><div id="imms"></div><div id="immInfo"></div></div><div id="sheet"></div></div><div id="drawer"></div><div id="veil"></div><div id="menu"></div>`;
  $('#hb').onclick=()=>toggleDrawer(true);$('#rbb').onclick=()=>openRules(rbCtx());$('#veil').onclick=()=>toggleDrawer(false);
  setupPointer();window.addEventListener('resize',()=>{if(G.S)fitView();});
  showMenu();}
window.MMUI={boot,startGame,G,PROFILE:()=>PROFILE};
})();
