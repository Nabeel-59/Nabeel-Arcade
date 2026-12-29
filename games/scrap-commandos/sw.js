'use strict';
const CACHE='mayhem-offline-assets-v1';
self.addEventListener('install',event=>{event.waitUntil(self.skipWaiting())});
self.addEventListener('activate',event=>{event.waitUntil(self.clients.claim())});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{const response=await fetch(request);if(response&&response.ok){try{await cache.put(request,response.clone())}catch(e){}}return response}
  catch(error){const saved=await cache.match(request);if(saved)return saved;throw error}
 })());
});
