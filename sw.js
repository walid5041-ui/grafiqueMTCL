const CACHE="graphique-v4";
const FB="https://www.gstatic.com/firebasejs/10.12.2/";
const LIBS=["https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",FB+"firebase-app.js",FB+"firebase-auth.js",FB+"firebase-firestore.js"];
const PAGE="./index.html";
self.addEventListener("install",e=>{e.waitUntil((async()=>{
  const c=await caches.open(CACHE);
  await c.add(new Request(PAGE,{cache:"reload"}));
  await Promise.all(LIBS.map(u=>c.add(u)));
  await self.skipWaiting();
})())});
self.addEventListener("activate",e=>{e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith("graphique-")&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})())});
self.addEventListener("fetch",e=>{
  const r=e.request;if(r.method!=="GET")return;
  if(r.mode==="navigate"){          // page : réseau d'abord (mises à jour), sinon copie locale
    e.respondWith((async()=>{
      const c=await caches.open(CACHE);
      const net=fetch(r).then(async res=>{if(res.ok)await c.put(PAGE,res.clone());return res});
      net.catch(()=>{});
      const slow=new Promise(ok=>setTimeout(ok,4000));
      try{const res=await Promise.race([net,slow]);if(res&&res.ok)return res}catch(x){}
      return (await c.match(PAGE))||net;
    })());
  }else if(LIBS.includes(r.url)){   // bibliothèques : copie locale d'abord
    e.respondWith(caches.match(r.url).then(m=>m||fetch(r)));
  }
});
