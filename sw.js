/* Guarda o roteiro (cifrado) no celular para abrir sem internet. Abre a versão guardada na hora e confere o servidor por
   trás: só troca por uma com o carimbo <meta name="versao"> mais novo, e avisa a página (web/novo.js). */
const CAIXA='roteiro-1',PAGINA='./',LADO=['manifest.webmanifest','icone-192.png','icone-512.png','apple-touch-icon.png','favicon.svg','favicon-32.png'];
const carimbo=async r=>((await r.clone().text()).match(/<meta name="versao" content="([^"]+)"/)||[])[1]||'';
const diz=async m=>(await clients.matchAll({includeUncontrolled:true})).forEach(c=>c.postMessage(m));
async function confere(){
  try{
    const r=await fetch(PAGINA,{cache:'no-cache'});if(!r.ok)throw r.status;
    const c=await caches.open(CAIXA),v=await c.match(PAGINA),novo=await carimbo(r),velho=v?await carimbo(v):'';
    if(novo&&novo>velho){await c.put(PAGINA,r);await diz(velho?'nova':'igual')}else await diz('igual');
  }catch{await diz('falhou')}
}
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(CAIXA).then(async c=>{
  const r=await fetch(PAGINA,{cache:'no-cache'});if(!r.ok)throw r.status;await c.put(PAGINA,r);
  await Promise.all(LADO.map(u=>c.add(u).catch(()=>{})))}))});
addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==CAIXA)await caches.delete(k);await clients.claim()})()));
/* a página diz a versão que abriu: se a guardada já é mais nova (a conferência acabou antes de ela carregar), avisa */
addEventListener('message',e=>{if(e.data==='confere')e.waitUntil(confere());
  else if(e.data?.versao)e.waitUntil(caches.match(PAGINA).then(async r=>{if(r&&await carimbo(r)>e.data.versao)e.source.postMessage('nova')}))});
addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  if(e.request.mode==='navigate'){const g=caches.match(PAGINA);e.respondWith(g.then(r=>r||fetch(e.request)));e.waitUntil(g.then(r=>r&&confere()));return}
  const n=u.pathname.split('/').pop();if(LADO.includes(n))e.respondWith(caches.match(n).then(r=>r||fetch(e.request)));
});
