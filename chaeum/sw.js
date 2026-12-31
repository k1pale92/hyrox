// 인터넷이 될 때는 늘 새 파일을 받고, 안 될 때만 저장해 둔 파일로 연다
var NAME='chaeum-1';
self.addEventListener('install',function(e){ e.waitUntil(caches.open(NAME).then(function(c){ return c.addAll(['./','index.html','app.css','app.js','engine.js','volume.js','classes.js','race2026.js','manifest.webmanifest','icon-192.png']); }).then(function(){ return self.skipWaiting(); })); });
self.addEventListener('activate',function(e){ e.waitUntil(caches.keys().then(function(k){ return Promise.all(k.filter(function(x){ return x.indexOf('chaeum-')===0&&x!==NAME; }).map(function(x){ return caches.delete(x); })); }).then(function(){ return self.clients.claim(); })); });
self.addEventListener('fetch',function(e){
  var u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin) return;
  e.respondWith(fetch(e.request).then(function(r){ if(r.ok){ var c=r.clone(); caches.open(NAME).then(function(x){ x.put(e.request,c); }); } return r; }).catch(function(){ return caches.match(e.request,{ignoreSearch:true}).then(function(r){ return r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()); }); }));
});
