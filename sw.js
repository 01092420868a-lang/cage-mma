// 오프라인 실행용 서비스 워커(GitHub Pages 판에서만 등록된다).
// 한 번 온라인으로 열면 게임 파일과 three.js를 기기에 저장해 두고, 인터넷이 없을 때 저장본으로 연다.
// 게임 파일은 네트워크를 먼저 시도해(3초 제한) 온라인이면 늘 최신판을 받고 저장본도 갱신한다.
// three.js(cdnjs)·글꼴은 바뀌지 않으므로 저장본을 먼저 쓴다. 온라인 대전 신호 서버 같은 다른 요청은 건드리지 않는다.
const CACHE = 'cage-mma-v2';
const THREE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=IBM+Plex+Sans+KR:wght@400;600&display=swap';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png',
  'src/util.js', 'src/input.js', 'src/audio.js', 'src/human.js', 'src/body.js', 'src/mocap.js', 'src/moves.js', 'src/fighter.js', 'src/grapple.js',
  'src/ai.js', 'src/camera.js', 'src/touch.js', 'src/net.js', 'src/physics.js', 'src/arena.js', 'src/roster.js', 'src/replay.js', 'src/train.js', 'src/game.js', 'src/vendor/peerjs.min.js', 'src/vendor/jolt-physics.js'];
const STATIC_HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

// 한글 글꼴은 글자 범위(unicode-range)별로 수백 개 파일로 나뉜다. 게임 파일(코드·화면)에 실제로 들어 있는 글자를 덮는 조각만 받아 둔다(약 90개, 600KB).
// 전에는 화면에 나온 글자만 저장돼서, 온라인일 때 보지 못한 글자(예: '1라운드' 큰 글씨)가 오프라인에서 기본 글꼴로 나왔다
async function cacheFonts(c) {
  const r = await fetch(FONT_CSS, { mode: 'cors' }); if (!r.ok) return;
  await c.put(FONT_CSS, r.clone()); const css = await r.text();
  let txt = ''; for (const u of CORE) if (/\.(js|html)$/.test(u) && !/vendor\//.test(u)) { const m = await c.match(u); if (m) txt += await m.text(); }
  const cs = new Set(); for (const ch of txt) cs.add(ch.codePointAt(0)); const cl = [...cs];
  const urls = [];
  for (const b of css.match(/@font-face\s*{[^}]*}/g) || []) {
    const u = /url\(([^)]+)\)/.exec(b), ur = /unicode-range:\s*([^;}]+)/.exec(b); if (!u) continue;
    const rs = ur ? ur[1].split(',').map(x => x.trim().replace(/^U\+/i, '').split('-').map(h => parseInt(h, 16))) : [[0, 0x10ffff]];
    if (cl.some(ch => rs.some(([a, z = a]) => ch >= a && ch <= z))) urls.push(u[1].replace(/['"]/g, ''));
  }
  await Promise.all(urls.map(u => c.match(u).then(h => h || fetch(u, { mode: 'cors' }).then(x => x.ok && c.put(u, x))).catch(() => {})));
}

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    // 한 파일이 실패해도 나머지는 저장한다(실패한 파일은 다음에 온라인으로 열 때 저장된다)
    await Promise.all([...CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})),
      fetch(THREE_URL, { mode: 'cors' }).then(r => r.ok && c.put(THREE_URL, r)).catch(() => {})]);
    await cacheFonts(c).catch(() => {});
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const timeout = (p, ms) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout')), ms); p.then(v => { clearTimeout(t); res(v); }, er => { clearTimeout(t); rej(er); }); });

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 외부 라이브러리(src/vendor: peerjs, Jolt 3MB)는 바뀌지 않으니 저장본을 먼저 쓴다(바꿀 때는 CACHE 이름을 올린다). 게임 파일처럼 3초 제한을 걸면 느린 와이파이에서 Jolt를 끝내 못 받았다
  if (url.origin === location.origin && url.pathname.includes('/src/vendor/')) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const r = await fetch(req); if (r.ok) c.put(req, r.clone());
      return r;
    })());
  } else if (url.origin === location.origin) {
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
