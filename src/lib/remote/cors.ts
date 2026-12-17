const ORIGIN_BAWAAN_KLIEN = [
  'capacitor://localhost',
  'https://localhost',
  'http://localhost',
  'http://localhost:5173',
  'http://localhost:5180',
  'http://localhost:5181',
  'http://localhost:3000',
  'http://localhost:3001',
]

export function daftarOriginDiizinkan(
  envRaw = process.env.REMOTE_ALLOWED_ORIGINS,
): string[] {
  const tambahan = (envRaw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
  return Array.from(new Set([...ORIGIN_BAWAAN_KLIEN, ...tambahan]))
}

export function headerCorsRemote(
  request: Request,
  envRaw = process.env.REMOTE_ALLOWED_ORIGINS,
): Record<string, string> {
  const origin = request.headers.get('origin')
  if (!origin) return {}

  const requestOrigin = (() => {
    try {
      return new URL(request.url).origin
    } catch {
      return null
    }
  })()

  const diizinkan = daftarOriginDiizinkan(envRaw)
  if (origin !== requestOrigin && !diizinkan.includes(origin)) {
    return { Vary: 'Origin' }
  }

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers':
      'Content-Type, Authorization, X-Pairing-Secret, If-None-Match, X-Masjid-Id',
    'Access-Control-Expose-Headers': 'ETag, set-auth-token',
    Vary: 'Origin',
  }
}

export function responsOptionsRemote(request: Request): Response {
  return new Response(null, {
    status: 204,
    headers: headerCorsRemote(request),
  })
}
