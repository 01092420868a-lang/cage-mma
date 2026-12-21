// 오프라인 실행용 서비스 워커(GitHub Pages 판에서만 등록된다).
// 한 번 온라인으로 열면 게임 파일과 three.js를 기기에 저장해 두고, 인터넷이 없을 때 저장본으로 연다.
// 게임 파일은 네트워크를 먼저 시도해(3초 제한) 온라인이면 늘 최신판을 받고 저장본도 갱신한다.
// three.js(cdnjs)·글꼴은 바뀌지 않으므로 저장본을 먼저 쓴다. 온라인 대전 신호 서버 같은 다른 요청은 건드리지 않는다.
const CACHE = 'cage-mma-v1';
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=IBM+Plex+Sans+KR:wght@400;600&display=swap';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png',
  'src/util.js', 'src/input.js', 'src/audio.js', 'src/body.js', 'src/moves.js', 'src/fighter.js', 'src/grapple.js',
  'src/ai.js', 'src/camera.js', 'src/touch.js', 'src/net.js', 'src/game.js', 'src/vendor/peerjs.min.js'];
const STATIC_HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([
    // 한 파일이 실패해도 나머지는 저장한다(실패한 파일은 다음에 온라인으로 열 때 저장된다)
    ...CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})),
    ...[THREE_URL, FONT_CSS].map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r)).catch(() => {})) // 글꼴 파일은 처음 쓰일 때 저장된다(없으면 기본 글꼴)
  ])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const timeout = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, er => { clearTimeout(t); rej(er); }); });

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const r = await timeout(fetch(req, { cache: 'no-cache' }), 3000);
        if (r.ok) c.put(req, r.clone());
        return r;
      } catch (er) {
        const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' && (await c.match('index.html') || await c.match('./')));
        if (hit) return hit;
        throw er;
      }
    })());
  } else if (STATIC_HOSTS.includes(url.hostname)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req);
      if (r.ok || r.type === 'opaque') c.put(req, r.clone());
      return r;
    })());
  }
});
