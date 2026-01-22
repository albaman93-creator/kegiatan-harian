const CACHE_NAME = 'daily-tracker-cache-v1'
const TO_CACHE = ['index.html','styles.css','app.js','manifest.json','icon-192.svg','icon-512.svg']

self.addEventListener('install', (e)=>{
  e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(TO_CACHE)))
  self.skipWaiting()
})

self.addEventListener('activate', (e)=>{
  e.waitUntil(clients.claim())
})

self.addEventListener('fetch', (e)=>{
  const req = e.request
  if(req.method !== 'GET') return
  e.respondWith(caches.match(req).then(r=> r || fetch(req).then(resp=>{
    const copy = resp.clone()
    caches.open(CACHE_NAME).then(cache=>cache.put(req, copy))
    return resp
  }).catch(()=>caches.match('index.html'))))
})
