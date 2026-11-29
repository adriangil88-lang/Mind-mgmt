#!/usr/bin/env python3
"""Genera sw.js / offline-files.json y deja index.html con el aviso de modo sin conexión.
Uso tras cada build (copiar mindmgmt.html a index.html):  python3 tools/mk_offline.py [--keep]
Sube la versión V de sw.js salvo con --keep. Idempotente."""
import json, re, sys, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
FILES = ['index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'offline.js']
FILES = [f for f in FILES if os.path.exists(f)]
json.dump(FILES, open('offline-files.json', 'w'))
v = 1
if os.path.exists('sw.js'):
    m = re.search(r"const V='off-mindmgmtdigital-v(\d+)'", open('sw.js').read())
    if m: v = int(m.group(1)) + (0 if '--keep' in sys.argv else 1)
open('sw.js', 'w').write("""// Service worker (alcance: raíz). Instalación ATÓMICA: si falla una descarga no se instala y se conserva la versión anterior.
// offline.js descarga y verifica los archivos de offline-files.json y muestra «Instalación completa».
const V='off-mindmgmtdigital-v%d',B=new URL('./',self.location).href;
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
""" % v)
s = open('index.html').read()
# quita el aviso antiguo y el registro antiguo; inserta configuración + offline.js + registro nuevo
s = re.sub(r'<script>if\("serviceWorker" in navigator\)\{.*?</script>', '', s, count=1, flags=re.S) if 'OFFLINE_CFG' not in s else s
if 'OFFLINE_CFG' not in s:
    inj = ('<script>window.OFFLINE_CFG={key:"mm",data:"off-mindmgmtdigital-data",list:async function(){return (await (await fetch("offline-files.json")).json())}};</script>'
           '<script src="offline.js"></script>'
           '<script>if("serviceWorker" in navigator&&location.protocol.indexOf("http")==0)navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"}).catch(function(){});</script>')
    s = s.replace('</head>', inj + '</head>', 1)
    open('index.html', 'w').write(s)
print('sw v%d, %d archivos' % (v, len(FILES)))
