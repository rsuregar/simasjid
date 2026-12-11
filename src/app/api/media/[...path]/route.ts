import { NextResponse } from 'next/server'
import { bacaBerkasLokal } from '#/lib/upload/server'

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params
  const file = await bacaBerkasLokal(path)
  if (!file) {
    return NextResponse.json(
      { error: 'Berkas tidak ditemukan' },
      { status: 404 },
    )
  }

  return new NextResponse(new Uint8Array(file.buffer), {
    headers: {
      'Content-Type': file.contentType,
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  })
}
