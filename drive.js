const {chromium}=require('/opt/npm-tools/node_modules/playwright-core');
const who=process.argv[2]||'hr',mode=process.argv[3]||'full',maxSteps=+process.argv[4]||300;
(async()=>{
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
  const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});
  const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text());});
  await p.goto('file:///home/claude/mind-mgmt/mindmgmt.html');await p.waitForTimeout(500);
  await p.click(`#mWho button[data-v="${who}"]`);
  if(mode==='training')await p.click('#mMode button[data-v="training"]');
  for(const v of (process.env.SHIFT||'').split(',').filter(Boolean))await p.click(`#mShift button[data-v="${v}"]`);
  await p.click('#mGo');
  let steps=0,last='';
  while(steps<maxSteps){
    await p.waitForTimeout(40);
    // cerrar modales
    const m=await p.$('.modal .btn.pri');
    if(m){const txt=await p.evaluate(()=>document.querySelector('.modal h2')&&document.querySelector('.modal h2').textContent);
      if(/Gana|Ganan/.test(txt||'')){console.log('FIN',txt);break;}
      await m.click();continue;}
    const r=await p.evaluate(()=>{
      const G=window.G;if(!G.S||G.S.winner)return 'win';
      const P=G.prompt;if(!P)return 'wait';
      const pick=a=>a[Math.floor(Math.random()*a.length)];
      if(P.edges&&P.onEdge){const e=pick(P.edges);P.onEdge(e[0],e[1]);return 'edge';}
      const btnTxt=P.buttons.map(b=>b.t);
      // preferir terminar cuando existe y hay objetivos opcionales
      if(P.targets.size&&P.onCell&&!(P.buttons.find(b=>/Terminar/.test(b.t))&&Math.random()<0.15)){P.onCell(pick([...P.targets]));return 'cell';}
      const bs=P.buttons.filter(b=>!/Cancelar|Atrás|Elegir otro|Otro/.test(b.t)&&!/SHAKEDOWN|CAPTURE/.test(b.t));
      const fin=bs.find(b=>/Terminar/.test(b.t));
      if(fin&&Math.random()<0.5){fin.f();return 'fin';}
      const b=pick(bs.length?bs:P.buttons);b.f();return 'btn:'+b.t;});
    if(r==='win'){console.log('ganador');break;}
    steps++;
  }
  const st=await p.evaluate(()=>({T:G.S.pub.T,w:G.S.winner,why:G.S.why,phase:G.S.phase}));
  console.log(JSON.stringify(st),'pasos',steps);
  await p.screenshot({path:'sheets/ui_end.png'});
  console.log(errs.slice(0,5).join('\n')||'sin errores');
  await b.close();
})();
