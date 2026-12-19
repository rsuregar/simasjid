const CACHE_REMOTE = 'simasjid-remote-shell-v2'
const ASET_INTI = [
  '/remote',
  '/manifest-remote.webmanifest',
  '/ikon-remote.svg',
  '/icons/remote-192.png',
  '/icons/remote-512.png',
  '/icons/remote-maskable-512.png',
  '/icons/remote-apple-180.png',
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_REMOTE)
      .then((cache) => cache.addAll(ASET_INTI))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (k) => k.startsWith('simasjid-remote-') && k !== CACHE_REMOTE,
            )
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  // Seluruh endpoint API remote/auth/tv WAJIB NetworkOnly agar perintah & status selalu aktual.
  if (url.pathname.startsWith('/api/')) return

  if (request.mode === 'navigate' && url.pathname.startsWith('/remote')) {
    event.respondWith(
      fetch(request).catch(
        async () =>
          (await caches.match('/remote')) ||
          new Response('Offline — periksa koneksi jaringan masjid.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          }),
      ),
    )
    return
  }

  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/_next/static/') ||
      url.pathname.startsWith('/icons/') ||
      url.pathname === '/ikon-remote.svg' ||
      url.pathname === '/manifest-remote.webmanifest')
  ) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok) {
              const salinan = res.clone()
              caches
                .open(CACHE_REMOTE)
                .then((c) => c.put(request, salinan))
                .catch(() => undefined)
            }
            return res
          }),
      ),
    )
  }
})
