// 크롬 "앱 설치(PWA)" 조건 충족용 초경량 Service Worker
// 항상 최신 네트워크 파일을 우선 불러오므로 업데이트 및 클라우드 동기화와 충돌하지 않습니다.
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request));
});