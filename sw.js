// 오프라인에서도 열리게: 인터넷이 되면 새 파일을 받고, 안 되면 저장해 둔 파일로 연다
const CACHE = 'gsh-v3';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // 로그인·서버 저장(구글) 요청은 건드리지 않는다. 글꼴만 예외로 저장해 둔다
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin && u.hostname !== 'cdn.jsdelivr.net') return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
      .catch(() => caches.match(e.request))
  );
});
