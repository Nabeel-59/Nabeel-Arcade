'use strict';
const CACHE='mayhem-offline-assets-v2';
self.addEventListener('install',event=>{event.waitUntil(self.skipWaiting())});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{await self.clients.claim();const names=await caches.keys();await Promise.all(names.filter(n=>n.startsWith('mayhem-offline-assets-')&&n!==CACHE).map(n=>caches.delete(n)))})())});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{const response=await fetch(request);if(response&&response.ok){try{await cache.put(request,response.clone())}catch(e){}}return response}
  catch(error){const saved=await cache.match(request)||await (async()=>{const names=(await caches.keys()).filter(n=>n.startsWith('mayhem-offline-assets-')&&n!==CACHE);for(const n of names){const c=await caches.open(n),v=await c.match(request);if(v)return v}return null})();if(saved)return saved;throw error}
 })());
});
