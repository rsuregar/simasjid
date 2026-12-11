import { mkdtemp, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

const putMock = vi.hoisted(() =>
  vi.fn(async (pathname: string) => ({
    url: `https://blob.vercel-storage.com/${pathname}`,
  })),
)

vi.mock('@vercel/blob', () => ({
  put: putMock,
}))

import {
  bacaBerkasLokal,
  simpanBerkasUpload,
  validasiBerkasUpload,
} from '#/lib/upload/server'

const direktoriSementara: string[] = []
const berkasDefaultUntukDihapus: string[] = []

afterAll(async () => {
  await Promise.all([
    ...direktoriSementara.map((dir) => rm(dir, { recursive: true, force: true })),
    ...berkasDefaultUntukDihapus.map((file) => rm(file, { force: true })),
  ])
})

beforeEach(() => {
  delete process.env.BLOB_READ_WRITE_TOKEN
  putMock.mockClear()
})

describe('validasiBerkasUpload', () => {
  it('menerima WebP, JPEG, dan PNG dalam batas ukuran', () => {
    expect(() =>
      validasiBerkasUpload({ type: 'image/webp', size: 1024 }, 'poster'),
    ).not.toThrow()
    expect(() =>
      validasiBerkasUpload({ type: 'image/jpeg', size: 1024 * 1024 }, 'foto-tema'),
    ).not.toThrow()
    expect(() =>
      validasiBerkasUpload({ type: 'image/png', size: 2 * 1024 * 1024 }, 'qris'),
    ).not.toThrow()
  })

  it('menolak tipe MIME selain WebP/JPEG/PNG', () => {
    expect(() =>
      validasiBerkasUpload({ type: 'image/gif', size: 512 }, 'poster'),
    ).toThrow(/WebP, JPEG, atau PNG/)
    expect(() =>
      validasiBerkasUpload({ type: 'application/pdf', size: 512 }, 'qris'),
    ).toThrow(/WebP, JPEG, atau PNG/)
  })

  it('menolak berkas kosong', () => {
    expect(() =>
      validasiBerkasUpload({ type: 'image/png', size: 0 }, 'poster'),
    ).toThrow(/kosong/)
  })

  it('menegakkan batas 1 MB untuk non-QRIS dan 2 MB untuk QRIS', () => {
    expect(() =>
      validasiBerkasUpload(
        { type: 'image/webp', size: 1024 * 1024 + 1 },
        'poster',
      ),
    ).toThrow(/1 MB/)
    expect(() =>
      validasiBerkasUpload(
        { type: 'image/webp', size: 1024 * 1024 + 1 },
        'thumbnail-tema',
      ),
    ).toThrow(/1 MB/)
    expect(() =>
      validasiBerkasUpload(
        { type: 'image/png', size: 2 * 1024 * 1024 + 1 },
        'qris',
      ),
    ).toThrow(/2 MB/)
  })
})

describe('simpanBerkasUpload & bacaBerkasLokal', () => {
  it('menyimpan berkas lokal dan membacanya kembali dengan Content-Type tepat', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'simasjid-upload-'))
    direktoriSementara.push(dir)

    const isi = Buffer.from('fake-webp-bytes')
    const res = await simpanBerkasUpload({
      buffer: isi,
      contentType: 'image/webp',
      kategori: 'poster',
      originalName: 'kajian.webp',
      dirDasar: dir,
    })

    expect(res.penyimpanan).toBe('lokal')
    expect(res.url).toMatch(/^\/api\/media\/poster\/[a-f0-9-]+\.webp$/)

    const segmen = res.url.replace('/api/media/', '').split('/')
    const dibaca = await bacaBerkasLokal(segmen, dir)
    expect(dibaca).not.toBeNull()
    expect(dibaca?.contentType).toBe('image/webp')
    expect(dibaca?.buffer.equals(isi)).toBe(true)
  })

  it('menggunakan direktori .uploads bawaan saat dirDasar tidak diberikan', async () => {
    const isi = Buffer.from('fake-png-bytes')
    const res = await simpanBerkasUpload({
      buffer: isi,
      contentType: 'image/png',
      kategori: 'qris',
      originalName: 'qris.png',
    })
    const segmen = res.url.replace('/api/media/', '').split('/')
    berkasDefaultUntukDihapus.push(path.join(process.cwd(), '.uploads', ...segmen))

    const dibaca = await bacaBerkasLokal(segmen)
    expect(dibaca?.contentType).toBe('image/png')
    expect(dibaca?.buffer.equals(isi)).toBe(true)
  })

  it('menolak path traversal, jumlah segmen salah, atau kategori tidak dikenal', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'simasjid-upload-'))
    direktoriSementara.push(dir)

    expect(await bacaBerkasLokal(['poster', '../rahasia.webp'], dir)).toBeNull()
    expect(await bacaBerkasLokal(['poster', '..'], dir)).toBeNull()
    expect(await bacaBerkasLokal(['../etc', 'passwd.png'], dir)).toBeNull()
    expect(await bacaBerkasLokal(['poster', 'sub/berkas.webp'], dir)).toBeNull()
    expect(await bacaBerkasLokal(['lainnya', 'abc.webp'], dir)).toBeNull()
    expect(await bacaBerkasLokal(['poster'], dir)).toBeNull()
    expect(await bacaBerkasLokal(['poster', 'a.webp', 'b.webp'], dir)).toBeNull()
    expect(await bacaBerkasLokal(['poster', 'catatan.txt'], dir)).toBeNull()
    expect(await bacaBerkasLokal(['poster', 'tidak-ada.webp'], dir)).toBeNull()
  })

  it('mengunggah ke Vercel Blob saat BLOB_READ_WRITE_TOKEN tersedia', async () => {
    process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_test'
    const isi = Buffer.from('blob-jpeg-bytes')
    const res = await simpanBerkasUpload({
      buffer: isi,
      contentType: 'image/jpeg',
      kategori: 'foto-tema',
    })

    expect(res.penyimpanan).toBe('blob')
    expect(res.url).toMatch(
      /^https:\/\/blob\.vercel-storage\.com\/foto-tema\/[a-f0-9-]+\.jpg$/,
    )
    expect(putMock).toHaveBeenCalledTimes(1)
    expect(putMock).toHaveBeenCalledWith(
      expect.stringMatching(/^foto-tema\/[a-f0-9-]+\.jpg$/),
      isi,
      { access: 'public', contentType: 'image/jpeg' },
    )
  })
})
