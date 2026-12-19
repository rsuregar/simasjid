import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import fsSync from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buatBackupLokal } from '../src/backup-lokal'
import { bacaAtauBuatKonfig, simpanKonfig } from '../src/config'
import { mulaiPgliteLokal } from '../src/pglite-server'

const dirSementara: string[] = []

async function buatTempDir(prefix: string): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), prefix))
  dirSementara.push(dir)
  return dir
}

afterEach(async () => {
  vi.restoreAllMocks()
  while (dirSementara.length > 0) {
    const dir = dirSementara.pop()
    if (dir) {
      await fs.rm(dir, { recursive: true, force: true }).catch(() => {})
    }
  }
})

describe('SiMasjid Desktop Core', () => {
  it('bacaAtauBuatKonfig menghasilkan rahasia kriptografi dan mempertahankannya saat dibaca ulang', async () => {
    const dir = await buatTempDir('simasjid-cfg-')
    const pertama = bacaAtauBuatKonfig(dir)
    expect(pertama.port).toBe(3000)
    expect(pertama.dbPort).toBe(54329)
    expect(pertama.modeBox).toBe(false)
    expect(pertama.jalanSaatLogin).toBe(false)
    expect(pertama.betterAuthSecret.length).toBeGreaterThanOrEqual(32)
    expect(pertama.cronSecret.length).toBeGreaterThanOrEqual(32)

    const kedua = bacaAtauBuatKonfig(dir)
    expect(kedua.betterAuthSecret).toBe(pertama.betterAuthSecret)
    expect(kedua.cronSecret).toBe(pertama.cronSecret)

    const diubah = simpanKonfig(dir, {
      modeBox: true,
      jalanSaatLogin: true,
    })
    expect(diubah.modeBox).toBe(true)
    expect(diubah.jalanSaatLogin).toBe(true)
    expect(diubah.betterAuthSecret).toBe(pertama.betterAuthSecret)

    const dibaca = bacaAtauBuatKonfig(dir)
    expect(dibaca.modeBox).toBe(true)
    expect(dibaca.jalanSaatLogin).toBe(true)
  })

  it('konfigurasi lama tanpa modeBox/jalanSaatLogin dimigrasi ke false dan kunci usang dibuang', async () => {
    const dir = await buatTempDir('simasjid-cfg-lama-')
    await fs.writeFile(path.join(dir, 'config.json'), JSON.stringify({ port: 3000, autoStart: true }))
    const k = bacaAtauBuatKonfig(dir)
    expect(k).not.toHaveProperty('autoStart')
    expect(k.modeBox).toBe(false)
    expect(k.jalanSaatLogin).toBe(false)
    const tersimpan = JSON.parse(await fs.readFile(path.join(dir, 'config.json'), 'utf8'))
    expect(tersimpan).not.toHaveProperty('autoStart')
  })

  it('config.json ditulis atomik, dilewati bila tidak berubah, tanpa sisa .tmp', async () => {
    const dir = await buatTempDir('simasjid-cfg-atomik-')
    const berkas = path.join(dir, 'config.json')
    bacaAtauBuatKonfig(dir)
    const mtime1 = (await fs.stat(berkas)).mtimeMs
    const ino1 = (await fs.stat(berkas)).ino
    await new Promise((r) => setTimeout(r, 20))
    bacaAtauBuatKonfig(dir)
    const st = await fs.stat(berkas)
    expect(st.mtimeMs).toBe(mtime1)
    expect(st.ino).toBe(ino1)
    simpanKonfig(dir, { modeBox: true })
    expect((await fs.readdir(dir)).sort()).toEqual(['config.json'])
    expect(JSON.parse(await fs.readFile(berkas, 'utf8')).modeBox).toBe(true)
  })

  it('config.json rusak disalin ke config.json.bak sebelum dibuat ulang', async () => {
    const dir = await buatTempDir('simasjid-cfg-rusak-')
    await fs.writeFile(path.join(dir, 'config.json'), '{ rusak')
    const k = bacaAtauBuatKonfig(dir)
    expect(k.port).toBe(3000)
    expect(await fs.readFile(path.join(dir, 'config.json.bak'), 'utf8')).toBe('{ rusak')
    expect(JSON.parse(await fs.readFile(path.join(dir, 'config.json'), 'utf8')).port).toBe(3000)
  })

  it('galat tulis config.json tidak dianggap rusak: rahasia dipertahankan, tanpa .bak', async () => {
    const dir = await buatTempDir('simasjid-cfg-tulis-')
    const asli = bacaAtauBuatKonfig(dir)
    const berkas = path.join(dir, 'config.json')
    // Paksa perubahan isi agar penulisan benar-benar dicoba, lalu gagalkan rename (mis. EPERM).
    await fs.writeFile(berkas, JSON.stringify({ ...asli, port: 3000, modeBox: true }))
    vi.spyOn(fsSync, 'renameSync').mockImplementation(() => {
      throw Object.assign(new Error('EPERM'), { code: 'EPERM' })
    })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const k = bacaAtauBuatKonfig(dir)
    expect(k.betterAuthSecret).toBe(asli.betterAuthSecret)
    expect(k.cronSecret).toBe(asli.cronSecret)
    expect(k.modeBox).toBe(true)
    await expect(fs.access(`${berkas}.bak`)).rejects.toThrow()
  })

  it('config.json.bak yang sudah ada tidak ditimpa saat berkas rusak lagi', async () => {
    const dir = await buatTempDir('simasjid-cfg-bak-')
    await fs.writeFile(path.join(dir, 'config.json.bak'), 'cadangan-lama')
    await fs.writeFile(path.join(dir, 'config.json'), '{ rusak')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    bacaAtauBuatKonfig(dir)
    expect(await fs.readFile(path.join(dir, 'config.json.bak'), 'utf8')).toBe('cadangan-lama')
  })

  it('buatBackupLokal menyalin db + uploads dan merotasi arsip lama sesuai batas', async () => {
    const root = await buatTempDir('simasjid-bak-')
    const dirDb = path.join(root, 'db')
    const dirUploads = path.join(root, 'uploads')
    const dirBackup = path.join(root, 'backups')
    await fs.mkdir(dirDb, { recursive: true })
    await fs.mkdir(dirUploads, { recursive: true })
    await fs.writeFile(path.join(dirDb, 'data.bin'), 'pg-data')
    await fs.writeFile(path.join(dirUploads, 'poster.png'), 'png-data')

    const t1 = new Date('2026-12-15T01:00:00Z')
    const t2 = new Date('2026-12-16T01:00:00Z')
    const t3 = new Date('2026-12-17T01:00:00Z')

    await buatBackupLokal({
      dirDb,
      dirUploads,
      dirTujuanBackup: dirBackup,
      maksArsip: 2,
      tanggal: t1,
    })
    await buatBackupLokal({
      dirDb,
      dirUploads,
      dirTujuanBackup: dirBackup,
      maksArsip: 2,
      tanggal: t2,
    })
    const hasil3 = await buatBackupLokal({
      dirDb,
      dirUploads,
      dirTujuanBackup: dirBackup,
      maksArsip: 2,
      tanggal: t3,
    })

    expect(hasil3.dihapusLama).toHaveLength(1)
    const sisa = (await fs.readdir(dirBackup)).filter((n) =>
      n.startsWith('backup-'),
    )
    expect(sisa).toHaveLength(2)

    const isiDb = await fs.readFile(
      path.join(hasil3.folder, 'db/data.bin'),
      'utf8',
    )
    expect(isiDb).toBe('pg-data')
  })

  it('mulaiPgliteLokal menjalankan migrasi Drizzle asli dan menyalakan socket Postgres lokal', async () => {
    const dir = await buatTempDir('simasjid-pglite-')
    const dirMigrasi = path.resolve(__dirname, '../../drizzle')
    const portAcak = 54400 + Math.floor(Math.random() * 400)

    const server = await mulaiPgliteLokal({
      dirDb: path.join(dir, 'db'),
      dirMigrasi,
      port: portAcak,
    })

    try {
      expect(server.databaseUrl).toBe(
        `postgres://postgres:postgres@127.0.0.1:${portAcak}/postgres`,
      )
      expect(server.port).toBe(portAcak)
    } finally {
      await server.tutup()
    }
  }, 20_000)
})
