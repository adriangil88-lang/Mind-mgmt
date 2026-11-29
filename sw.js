// Service worker (alcance: raíz). Instalación ATÓMICA: si falla una descarga no se instala y se conserva la versión anterior.
// offline.js descarga y verifica los archivos de offline-files.json y muestra «Instalación completa».
const V='off-mindmgmtdigital-v2',B=new URL('./',self.location).href;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function getOk(u){let last;for(let i=0;i<4;i++){try{const r=await fetch(u,{cache:'reload'});if(r.ok)return r;last=new Error(u+' '+r.status)}catch(e){last=e}await sleep(400*(i+1))}throw last}
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(V);
 const lr=await getOk(B+'offline-files.json');const L=await lr.clone().json();await c.put(B+'offline-files.json',lr);
 const q=[B].concat(L.map(f=>B+f));const w=async()=>{while(q.length){const u=q.shift();await c.put(u,await getOk(u))}};
 await Promise.all([w(),w(),w()]);await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==V&&k!=='off-mindmgmtdigital-data')await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||!r.url.startsWith(B))return;e.respondWith((async()=>{
 const hit=await caches.match(r,{ignoreSearch:true});if(hit)return hit;
 try{return await fetch(r)}catch(_){if(r.mode==='navigate'){const h=(await caches.match(B+'index.html'))||(await caches.match(B));if(h)return h}return new Response('',{status:504,statusText:'Sin conexion'})}})())});
