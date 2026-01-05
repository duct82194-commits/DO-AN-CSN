const CACHE_NAME = 'vnnews-v2.0';
const STATIC_FILES = [
    '/',
    '/index.html',
    '/app.js',
    '/styles.css',
    '/manifest.json'
];

const NEWS_CACHE = 'vnnews-data-v1.0';

// Install - Cache static files
self.addEventListener('install', (event) => {
    console.log('SW: Installing...');
    event.waitUntil(
        Promise.all([
            caches.open(CACHE_NAME).then(cache => {
                console.log('SW: Caching static files');
                return cache.addAll(STATIC_FILES);
            }),
            caches.open(NEWS_CACHE).then(cache => {
                console.log('SW: News cache ready');
                return cache;
            })
        ]).then(() => {
            console.log('SW: Installation complete');
            return self.skipWaiting();
        }).catch(error => {
            console.error('SW: Installation failed', error);
        })
    );
});

// Activate
self.addEventListener('activate', (event) => {
    console.log('SW: Activating...');
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME && cacheName !== NEWS_CACHE) {
                        console.log('SW: Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        }).then(() => {
            console.log('SW: Activation complete');
            return self.clients.claim();
        })
    );
});

// Fetch - Enhanced caching strategy
self.addEventListener('fetch', (event) => {
    if (event.request.method !== 'GET') return;
    
    // Handle images with cache-first strategy
    if (event.request.destination === 'image') {
        event.respondWith(
            caches.match(event.request).then(response => {
                if (response) {
                    return response;
                }
                
                return fetch(event.request).then(response => {
                    if (response && response.status === 200) {
                        const responseToCache = response.clone();
                        caches.open(NEWS_CACHE).then(cache => {
                            cache.put(event.request, responseToCache);
                        });
                    }
                    return response;
                }).catch(() => {
                    // Return placeholder image if offline
                    return new Response(
                        '<svg width="400" height="250" xmlns="http://www.w3.org/2000/svg"><rect width="400" height="250" fill="#f0f0f0"/><text x="200" y="125" text-anchor="middle" fill="#666" font-family="Arial" font-size="16">📰 Hình ảnh offline</text></svg>',
                        { headers: { 'Content-Type': 'image/svg+xml' } }
                    );
                });
            })
        );
        return;
    }
    
    // Handle other requests
    event.respondWith(
        caches.match(event.request).then(response => {
            if (response) {
                return response;
            }
            
            return fetch(event.request).then(response => {
                if (!response || response.status !== 200) {
                    return response;
                }
                
                const responseToCache = response.clone();
                caches.open(CACHE_NAME).then(cache => {
                    cache.put(event.request, responseToCache);
                });
                
                return response;
            }).catch(() => {
                if (event.request.headers.get('accept').includes('text/html')) {
                    return new Response(`
                        <!DOCTYPE html>
                        <html lang="vi">
                        <head>
                            <meta charset="UTF-8">
                            <meta name="viewport" content="width=device-width, initial-scale=1.0">
                            <title>VnNews - Offline</title>
                            <style>
                                body { font-family: Arial, sans-serif; text-align: center; padding: 2rem; background: #f5f5f5; }
                                .offline-container { max-width: 500px; margin: 0 auto; background: white; padding: 2rem; border-radius: 10px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
                                .offline-icon { font-size: 4rem; margin-bottom: 1rem; }
                                h1 { color: #d32f2f; margin-bottom: 1rem; }
                                p { color: #666; margin-bottom: 1.5rem; line-height: 1.6; }
                                .btn { background: #d32f2f; color: white; border: none; padding: 1rem 2rem; border-radius: 5px; cursor: pointer; font-weight: bold; }
                                .btn:hover { background: #b71c1c; }
                                .offline-tips { text-align: left; margin-top: 2rem; padding: 1rem; background: #f9f9f9; border-radius: 5px; }
                                .offline-tips h3 { color: #d32f2f; margin-bottom: 0.5rem; }
                                .offline-tips ul { margin: 0; padding-left: 1.5rem; }
                                .offline-tips li { margin-bottom: 0.5rem; }
                            </style>
                        </head>
                        <body>
                            <div class="offline-container">
                                <div class="offline-icon">📱</div>
                                <h1>VnNews - Chế độ Offline</h1>
                                <p>Không có kết nối internet. Bạn có thể đọc các bài báo đã lưu trước đó.</p>
                                <button class="btn" onclick="location.reload()">🔄 Thử lại</button>
                                
                                <div class="offline-tips">
                                    <h3>💡 Mẹo sử dụng offline:</h3>
                                    <ul>
                                        <li>📚 Xem bài báo đã lưu</li>
                                        <li>🔍 Tìm kiếm trong bài đã đọc</li>
                                        <li>📱 App vẫn hoạt động bình thường</li>
                                        <li>🌐 Tự động cập nhật khi có mạng</li>
                                    </ul>
                                </div>
                            </div>
                        </body>
                        </html>
                    `, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
                }
            });
        })
    );
});

// Push notifications
self.addEventListener('push', (event) => {
    const options = {
        body: 'Bạn có tin tức mới từ VnNews!',
        icon: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTkyIiBoZWlnaHQ9IjE5MiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTkyIiBoZWlnaHQ9IjE5MiIgZmlsbD0iI2QzMmYyZiIgcng9IjI0Ii8+PHRleHQgeD0iOTYiIHk9IjEwNSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjQ4IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9ImJvbGQiPk48L3RleHQ+PHRleHQgeD0iOTYiIHk9IjE0NSIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjE2IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSI+TmV3czwvdGV4dD48L3N2Zz4=',
        badge: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNzIiIGhlaWdodD0iNzIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjcyIiBoZWlnaHQ9IjcyIiBmaWxsPSIjZDMyZjJmIiByeD0iOCIvPjx0ZXh0IHg9IjM2IiB5PSI0MCIgZm9udC1mYW1pbHk9IkFyaWFsIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC13ZWlnaHQ9ImJvbGQiPk48L3RleHQ+PC9zdmc+',
        tag: 'vnnews-notification'
    };
    
    event.waitUntil(
        self.registration.showNotification('📰 VnNews', options)
    );
});

// Notification click
self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    
    event.waitUntil(
        clients.matchAll({ type: 'window' }).then(clientList => {
            for (const client of clientList) {
                if (client.url === '/' && 'focus' in client) {
                    return client.focus();
                }
            }
            if (clients.openWindow) {
                return clients.openWindow('/');
            }
        })
    );
});

console.log('VnNews SW: Loaded successfully');