// 배포할 때마다 버전 +1 (안 올리면 폰·아이패드에 옛 화면이 남음)
const CACHE = 'twdiary-v5';
// 범위: /diary/ 만. 같은 주소에 고경고로·sea·mis 캐시가 같이 있으니 twdiary- 캐시만 지울 것
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('twdiary-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 네트워크가 3초 안에 답 없으면 포기하고 캐시로 (와이파이 불안할 때 하얀 화면 방지)
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 구글 폰트: 받아둔 거 먼저 쓰고 뒤에서 새로 받기
  if (url.host.includes('fonts.googleapis.com') || url.host.includes('fonts.gstatic.com')) {
    e.respondWith(caches.open(CACHE).then(async c => {
      const hit = await c.match(req);
      const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // 앱 화면: 네트워크 먼저(정상 응답만 캐시에 저장), 안 되면 캐시
  e.respondWith(withTimeout(fetch(req), 3000)
    .then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return r; })
    .catch(() => caches.match(req).then(h => h || caches.match('./index.html'))));
});
