// Keeps a full copy of the game on the phone so it plays without internet. Change V when any file changes.
const V = 'santa-4';
const FILES = [
 "./",
 "index.html",
 "game.js", "lang.js",
 "manifest.json",
 "art/body0.webp",
 "art/body1.webp",
 "art/chimney.webp",
 "art/cloud.webp",
 "art/frame0.webp",
 "art/frame1.webp",
 "art/gift0.webp",
 "art/gift1.webp",
 "art/head0.webp",
 "art/head1.webp",
 "art/house2.webp",
 "art/house3.webp",
 "art/logo.webp",
 "art/pine0.webp",
 "art/pine1.webp",
 "art/pine2.webp",
 "art/snow.webp",
 "art/snowman.webp",
 "fonts/lilita.woff2",
 "fonts/nunito.woff2",
 "fonts/pacifico.woff2",
 "lib/face.bin",
 "lib/pose.bin",
 "lib/vision_bundle.mjs",
 "lib/vision_wasm_internal.js",
 "lib/vision_wasm_internal.wasm",
 "icon-180.png",
 "icon-192.png",
 "icon-512.png"
];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('santa-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
