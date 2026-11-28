/**
 * sw.js — Service Worker
 * cache-first สำหรับ static, ไม่แคช API
 */

const APP_VERSION = '1.0.0';
const CACHE_NAME = 'rai-oi-v' + APP_VERSION;

const PRECACHE_URLS = [
  './',
  './index.html',
  './css/app.css',
  './js/config.js',
  './js/util.js',
  './js/ui.js',
  './js/api.js',
  './js/pwa.js',
  './js/app.js',
  './js/pages/home.js',
  './js/pages/income.js',
  './js/pages/expense.js',
  './js/pages/history.js',
  './js/pages/workers.js',
  './js/pages/icons.js',
  './vendor/chart.umd.min.js'
];

// ===== Install =====
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(err => {
        console.warn('Precache partial fail:', err);
        // ไม่ block install ถ้าบางไฟล์ยังไม่มี (เช่น vendor)
      });
    })
  );
});

// ===== Activate — ลบ cache เก่า =====
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter(key => key.startsWith('rai-oi-v') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// ===== Fetch =====
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // ไม่แคช API (Google Apps Script)
  if (url.hostname.includes('script.google.com') || url.hostname.includes('script.googleusercontent.com')) {
    return; // ให้ browser จัดการ
  }
  
  // ไม่แคช non-GET
  if (event.request.method !== 'GET') {
    return;
  }
  
  // Cache-first สำหรับ static
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      
      return fetch(event.request).then((response) => {
        // แคชเฉพาะ response ที่สำเร็จ
        if (response.ok && url.origin === self.location.origin) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Offline fallback
        if (event.request.destination === 'document') {
          return caches.match('./index.html') || offlinePage();
        }
        return offlinePage();
      });
    })
  );
});

// ===== Messages =====
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

/**
 * หน้า offline fallback
 */
function offlinePage() {
  const html = `<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ไม่มีอินเทอร์เน็ต</title>
  <style>
    body {
      font-family: 'Noto Sans Thai', sans-serif;
      display: flex; align-items: center; justify-content: center;
      min-height: 100vh; margin: 0;
      background: #f5f5f5; color: #333; text-align: center; padding: 24px;
    }
    h1 { font-size: 24px; margin-bottom: 8px; }
    p { color: #757575; }
    button {
      margin-top: 24px; padding: 14px 32px;
      background: #2e7d32; color: white; border: none;
      border-radius: 12px; font-size: 18px; font-weight: 700;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div>
    <div style="font-size:64px;">📡</div>
    <h1>ไม่มีอินเทอร์เน็ต</h1>
    <p>กรุณาลองใหม่เมื่อมีสัญญาณ</p>
    <button onclick="location.reload()">ลองใหม่</button>
  </div>
</body>
</html>`;
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}
