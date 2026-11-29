// Service worker (alcance: raíz del repositorio): precarga la app completa para jugar sin conexión
const V='off-mindmgmtdigital-v1',B=new URL('./',self.location).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(V);let L=[];try{L=await(await fetch(B+'offline-files.json',{cache:'no-cache'})).json()}catch(_){}
 const urls=[B,B+'index.html'].concat(L.map(f=>B+f));let i=0;const say=async m=>{for(const cl of await self.clients.matchAll({includeUncontrolled:true}))cl.postMessage(m)};let done=0;
 const w=async()=>{while(i<urls.length){const u=urls[i++];try{if(!(await c.match(u))){const r=await fetch(u,{cache:'reload'});if(r.ok)await c.put(u,r)}}catch(_){}done++;if(done%10==0)say({offline:'progress',done,total:urls.length})}};
 await Promise.all([w(),w(),w(),w()]);say({offline:'ready',done,total:urls.length});self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith((async()=>{const c=await caches.open(V);const hit=await c.match(e.request,{ignoreSearch:true});
 const net=fetch(e.request).then(r=>{if(r.ok&&e.request.url.startsWith(B))c.put(e.request,r.clone());return r}).catch(()=>null);
 if(hit){e.waitUntil(net);return hit}const r=await net;if(r)return r;
 if(e.request.mode==='navigate'){const f=await c.match(B+'index.html');if(f)return f}return Response.error()})())})
