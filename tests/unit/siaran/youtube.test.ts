import { describe, expect, it, vi } from 'vitest'
import { cekOembedYoutube, ekstrakIdYoutube } from '#/lib/siaran/youtube'

describe('ekstrakIdYoutube', () => {
  it('menerima semua format URL YouTube yang didukung dan ID mentah 11 karakter', () => {
    const id = 'dQw4w9WgXcQ'
    const variasi = [
      `https://youtube.com/watch?v=${id}`,
      `https://www.youtube.com/watch?v=${id}&t=42s`,
      `https://m.youtube.com/watch?v=${id}&feature=share`,
      `https://youtu.be/${id}`,
      `https://youtu.be/${id}?si=abc123`,
      `https://youtube.com/live/${id}?feature=share`,
      `https://youtube.com/embed/${id}`,
      `https://youtube.com/shorts/${id}`,
      `  ${id}  `,
    ]

    for (const masukan of variasi) {
      expect(ekstrakIdYoutube(masukan)).toBe(id)
    }
  })

  it('mengembalikan null untuk URL non-YouTube atau ID tidak valid', () => {
    const tidakValid = [
      '',
      '   ',
      'abc123',
      'terlalu-panjang-sekali-id',
      'https://vimeo.com/12345678901',
      'https://youtube.com/watch?v=terlalupendek',
      'https://youtube.com/channel/UC12345678901',
      'ftp://youtu.be/dQw4w9WgXcQ',
      'bukan-url-dan-bukan-11-karakter',
    ]

    for (const masukan of tidakValid) {
      expect(ekstrakIdYoutube(masukan)).toBeNull()
    }
  })
})

describe('cekOembedYoutube', () => {
  it('mengembalikan metadata video saat respons oEmbed 200 valid', async () => {
    const fetchFn = vi.fn(async () =>
      new Response(
        JSON.stringify({
          title: 'Kajian Tafsir Al-Fatihah',
          author_name: 'Masjid Al Akhyar',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    ) as unknown as typeof fetch

    const hasil = await cekOembedYoutube(
      'https://youtu.be/dQw4w9WgXcQ',
      fetchFn,
    )
    expect(hasil).toEqual({
      ok: true,
      videoId: 'dQw4w9WgXcQ',
      title: 'Kajian Tafsir Al-Fatihah',
      authorName: 'Masjid Al Akhyar',
    })
    expect(fetchFn).toHaveBeenCalledWith(
      expect.stringContaining('https://www.youtube.com/oembed?url='),
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('mengembalikan pesan khusus saat video melarang embed (401/403)', async () => {
    for (const status of [401, 403]) {
      const fetchFn = vi.fn(
        async () => new Response('Forbidden', { status }),
      ) as unknown as typeof fetch

      const hasil = await cekOembedYoutube('dQw4w9WgXcQ', fetchFn)
      expect(hasil).toEqual({
        ok: false,
        videoId: 'dQw4w9WgXcQ',
        error: 'Video ini tidak mengizinkan pemutaran tertanam (embed)',
      })
    }
  })

  it('mengembalikan pesan khusus saat video tidak ditemukan atau privat (404)', async () => {
    const fetchFn = vi.fn(
      async () => new Response('Not Found', { status: 404 }),
    ) as unknown as typeof fetch

    const hasil = await cekOembedYoutube('dQw4w9WgXcQ', fetchFn)
    expect(hasil).toEqual({
      ok: false,
      videoId: 'dQw4w9WgXcQ',
      error: 'Video YouTube tidak ditemukan atau bersifat privat',
    })
  })

  it('mengembalikan pesan galat umum saat jaringan gagal atau status 5xx', async () => {
    const fetchError = vi.fn(async () => {
      throw new Error('timeout')
    }) as unknown as typeof fetch
    expect(await cekOembedYoutube('dQw4w9WgXcQ', fetchError)).toEqual({
      ok: false,
      videoId: 'dQw4w9WgXcQ',
      error: 'Gagal memeriksa video YouTube',
    })

    const fetch500 = vi.fn(
      async () => new Response('Error', { status: 500 }),
    ) as unknown as typeof fetch
    expect(await cekOembedYoutube('dQw4w9WgXcQ', fetch500)).toEqual({
      ok: false,
      videoId: 'dQw4w9WgXcQ',
      error: 'Gagal memeriksa video YouTube',
    })
  })

  it('melempar galat jelas bila URL atau ID YouTube tidak valid', async () => {
    const fetchFn = vi.fn() as unknown as typeof fetch
    await expect(
      cekOembedYoutube('https://example.com/bukan-youtube', fetchFn),
    ).rejects.toThrow(/tidak valid/i)
    expect(fetchFn).not.toHaveBeenCalled()
  })
})
