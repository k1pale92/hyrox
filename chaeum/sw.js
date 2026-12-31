// 채움은 /chaeum/ 으로 옮겼다. 예전 주소의 오프라인 기능을 끈다
self.addEventListener('install',function(){ self.skipWaiting(); });
self.addEventListener('activate',function(e){ e.waitUntil(caches.delete('chaeum-1').then(function(){ return self.registration.unregister(); })); });
