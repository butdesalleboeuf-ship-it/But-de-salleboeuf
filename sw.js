// Version 1.0 candidate - navigation réseau (pas de cache des données personnelles).
const VERSION='1.0-candidate';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('but-salleboeuf-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||e.request.mode!=='navigate'||new URL(e.request.url).origin!==self.location.origin)return;
 e.respondWith(fetch(e.request,{cache:'no-store'}).catch(()=>new Response('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>But de Salleboeuf</title><body style="font:18px system-ui;padding:24px;color:#142b49"><h1>BUT DE SALLEBOEUF</h1><p>Connexion Internet nécessaire pour consulter les données du club.</p><button onclick="location.reload()" style="padding:15px;font:inherit">Réessayer</button></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
