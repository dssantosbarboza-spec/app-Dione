/* Didi — service worker: abre o app NA HORA a partir do celular e atualiza por trás (nunca fica esperando a internet). */
const CACHE = 'didi-app-v3';
const CASA = new URL('./', self.location).pathname;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add('./index.html').catch(()=>{})).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== self.location.origin) return;          /* fontes e outros sites: o navegador resolve */
  const nav = req.mode === 'navigate' || (req.headers.get('accept')||'').includes('text/html');
  const chave = nav ? new Request(new URL('./index.html', self.location).href) : req;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardado = await cache.match(chave, {ignoreSearch: true});
    const atualiza = fetch(nav ? new Request(chave.url, {cache:'no-store'}) : req, nav ? undefined : undefined)
      .then(r => { if(r && r.ok){ cache.put(chave, r.clone()); } return r; })
      .catch(() => null);
    if(guardado){ e.waitUntil(atualiza); return guardado; }  /* abre na hora; a cópia nova fica para a próxima abertura */
    const r = await Promise.race([atualiza, new Promise(res => setTimeout(()=>res(null), 10000))]);
    return r || new Response('<meta charset="utf-8"><body style="font-family:sans-serif;padding:24px"><h2>Sem conexão</h2><p>Abra o Didi com internet ao menos uma vez para guardar o app neste aparelho.</p>', {headers:{'Content-Type':'text/html; charset=utf-8'}});
  })());
});
