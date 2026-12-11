const CACHE_NAME = 'simasjid-tv-v1'
const POLA_ASET = /\/(?:_next\/static|assets)\/[^"'`\s<>()]+/g

async function preCacheTv() {
  const cache = await caches.open(CACHE_NAME)
  const resTv = await fetch('/tv')
  if (!resTv.ok) return
  await cache.put('/tv', resTv.clone())

  const html = await resTv.text()
  const daftarAset = new Set(html.match(POLA_ASET) || [])
  const cssTeks = []

  await Promise.allSettled(
    Array.from(daftarAset).map(async (url) => {
      const res = await fetch(url)
      if (!res.ok) return
      await cache.put(url, res.clone())
      if (url.endsWith('.css')) cssTeks.push(await res.text())
    }),
  )

  const asetFont = new Set()
  for (const teks of cssTeks) {
    for (const cocok of teks.match(POLA_ASET) || []) {
      if (!daftarAset.has(cocok)) asetFont.add(cocok)
    }
  }

  await Promise.allSettled(
    Array.from(asetFont).map(async (url) => {
      const res = await fetch(url)
      if (res.ok) await cache.put(url, res)
    }),
  )
}

self.addEventListener('install', (event) => {
  self.skipWaiting()
  event.waitUntil(preCacheTv().catch(() => {}))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (url.pathname.startsWith('/api/')) return

  if (request.mode === 'navigate' || url.pathname === '/tv') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME)
        try {
          const response = await fetch(request)
          if (response.ok) {
            await cache.put('/tv', response.clone())
          }
          return response
        } catch {
          const cached =
            (await cache.match('/tv')) || (await cache.match(request))
          if (cached) return cached
          return Response.error()
        }
      })(),
    )
    return
  }

  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/assets/')
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME)
        const cached = await cache.match(request)
        const networkPromise = fetch(request)
          .then((response) => {
            if (response.ok) {
              cache.put(request, response.clone())
            }
            return response
          })
          .catch(() => undefined)

        if (cached) {
          event.waitUntil(networkPromise)
          return cached
        }
        const networkResponse = await networkPromise
        return networkResponse || Response.error()
      })(),
    )
  }
})
