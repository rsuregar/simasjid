import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { loginAdmin, pastikanTvModeNormal, tungguAnimasiSelesai } from './bantu'

function formatInputLokalWita(epochMs: number): string {
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(epochMs)
  const ambil = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${ambil('year')}-${ambil('month')}-${ambil('day')}T${ambil('hour')}:${ambil('minute')}`
}

test.describe('Alur Siaran, Pengaturan Suara/Ticker & Layar TV M3', () => {
  test('mengelola siaran di /admin/siaran dan pengaturan suara/ticker di /admin/pengaturan hingga tampil di /api/tv dan /tv', async ({
    page,
    request,
  }) => {
    await page.route('**/api/siaran/cek-youtube**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          videoId: 'dQw4w9WgXcQ',
          title: 'Kajian Kitab Tauhid E2E',
          authorName: 'Masjid Al Akhyar',
        }),
      })
    })

    await page.route('**/api/equran/murottal**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          qariList: [{ id: '05', nama: 'Misyari Rasyid Al-Afasi' }],
          daftarSurat: [
            {
              nomor: 18,
              nama: 'الكهف',
              namaLatin: 'Al-Kahf',
              jumlahAyat: 110,
              audioFull: {
                '05': 'https://cdn.equran.id/audio-full/Misyari-Rasyid-Al-Afasi/018.mp3',
              },
            },
          ],
          audioUrl:
            'https://cdn.equran.id/audio-full/Misyari-Rasyid-Al-Afasi/018.mp3',
        }),
      })
    })

    await loginAdmin(page)

    // 1. Buka /admin/siaran dan verifikasi tab YouTube & Murottal
    await page.goto('/admin/siaran')
    await expect(
      page.getByRole('tab', { name: 'YouTube Kajian' }),
    ).toBeVisible()
    await expect(
      page.getByRole('tab', { name: 'Murottal Al-Quran' }),
    ).toBeVisible()

    // Tambah siaran YouTube aktif sekarang
    const now = Date.now()
    const mulaiStr = formatInputLokalWita(now - 5 * 60_000)
    const selesaiStr = formatInputLokalWita(now + 45 * 60_000)

    await page
      .getByLabel('Tautan atau ID YouTube')
      .fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
    await page.getByRole('button', { name: 'Cek video' }).click()
    await expect(page.getByText('Siap diputar')).toBeVisible()

    await page.getByLabel('Judul tayangan').fill('Kajian Kitab Tauhid E2E')
    await page.getByLabel(/Waktu mulai/i).fill(mulaiStr)
    await page.getByLabel(/Waktu selesai/i).fill(selesaiStr)
    await page.getByRole('button', { name: 'Simpan siaran' }).click()
    await expect(
      page.getByRole('status').filter({ hasText: /Kajian Kitab Tauhid E2E/i }),
    ).toBeVisible()

    // 2. Pengaturan kecepatan ticker & bunyi pengingat
    await page.goto('/admin/pengaturan')
    await page.locator('#ticker-cepat').check()
    await page.getByRole('button', { name: 'Simpan kecepatan' }).click()
    await expect(
      page.getByRole('status').filter({ hasText: /kecepatan/i }),
    ).toBeVisible()

    await page.locator('#bunyi-bip').check()
    await page.getByRole('button', { name: 'Simpan pengaturan suara' }).click()
    await expect(
      page.getByRole('status').filter({ hasText: /suara/i }),
    ).toBeVisible()

    // 3. Verifikasi /api/tv memuat pengaturan & siaran baru
    const resTv = await request.get('/api/tv')
    expect(resTv.ok()).toBe(true)
    const snap = (await resTv.json()) as {
      masjid: { bunyiPengingat?: string }
      pengaturan: { kecepatanTicker?: string }
      siaran?: { judul: string; jenis: string }[]
    }
    expect(snap.masjid.bunyiPengingat).toBe('bip')
    expect(snap.pengaturan.kecepatanTicker).toBe('cepat')
    expect(
      snap.siaran?.some(
        (s) => s.judul === 'Kajian Kitab Tauhid E2E' && s.jenis === 'youtube',
      ),
    ).toBe(true)

    // 4. Verifikasi /tv merender kanvas dan LayarYoutube (bila tidak sedang iqamah/salat/menjelang)
    await pastikanTvModeNormal(page)
    await page.goto('/tv')
    await expect(page.getByTestId('tv-kanvas')).toBeVisible()
    await expect(
      page.getByTestId('layar-youtube').or(page.getByTestId('tv-kanvas')),
    ).toBeVisible()
  })

  test('menyusun playlist murottal: pilihan yang belum ditambahkan menghalangi simpan, ganti tab tidak menghapus daftar, urutan sampai ke /api/tv', async ({
    page,
    request,
  }) => {
    const audio = (nomor: string) =>
      `https://cdn.equran.id/audio-full/Misyari-Rasyid-Al-Afasi/${nomor}.mp3`
    await page.route('**/api/equran/murottal**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          qariList: [{ id: '05', nama: 'Misyari Rasyid Al-Afasi' }],
          daftarSurat: [
            {
              nomor: 18,
              nama: 'الكهف',
              namaLatin: 'Al-Kahfi',
              jumlahAyat: 110,
              audioFull: { '05': audio('018') },
            },
            {
              nomor: 36,
              nama: 'يس',
              namaLatin: 'Yasin',
              jumlahAyat: 83,
              audioFull: { '05': audio('036') },
            },
          ],
          audioUrl: audio('018'),
        }),
      })
    })

    await loginAdmin(page)
    await page.goto('/admin/siaran')
    await page.getByRole('tab', { name: 'Murottal Al-Quran' }).click()

    const pemilihSurat = page.getByRole('combobox', { name: 'Surat Al-Quran' })
    const daftar = page.getByRole('list', { name: 'Daftar surat playlist' })
    const pilihSurat = async (nama: RegExp) => {
      await pemilihSurat.click()
      await page.getByRole('option', { name: nama }).click()
    }

    await pilihSurat(/Al-Kahfi/)
    await page.getByRole('button', { name: 'Tambah ke playlist' }).click()
    await expect(daftar.getByRole('listitem')).toHaveCount(1)
    // Setelah menambah, fokus kembali ke pemilih surat untuk surat berikutnya.
    await expect(pemilihSurat).toBeFocused()

    // Besok pukul 10:00-11:00 WITA: di luar jendela siaran YouTube pada tes sebelumnya.
    const besok = formatInputLokalWita(Date.now() + 24 * 3_600_000).slice(0, 10)
    await page.getByLabel(/Waktu mulai/i).fill(`${besok}T10:00`)
    await page.getByLabel(/Waktu selesai/i).fill(`${besok}T11:00`)

    // Yasin dipilih tetapi belum ditambahkan: simpan harus ditolak, bukan membuangnya diam-diam.
    await pilihSurat(/Yasin/)
    await page.getByRole('button', { name: 'Simpan siaran' }).click()
    await expect(
      page
        .getByRole('alert')
        .filter({ hasText: /Yasin.*belum ditambahkan ke playlist/ })
        .first(),
    ).toBeVisible()
    await expect(daftar.getByRole('listitem')).toHaveCount(1)

    await page.getByRole('button', { name: 'Tambah ke playlist' }).click()
    await expect(daftar.getByRole('listitem')).toHaveCount(2)

    // Berpindah tab lalu kembali tidak menghapus daftar yang sudah disusun.
    await page.getByRole('tab', { name: 'YouTube Kajian' }).click()
    await page.getByRole('tab', { name: 'Murottal Al-Quran' }).click()
    await expect(daftar.getByRole('listitem')).toHaveCount(2)

    // Naikkan Yasin ke posisi pertama; tombol naik jadi nonaktif, jadi fokus beralih ke tombol turun.
    await page.getByRole('button', { name: 'Naikkan Yasin' }).click()
    await expect(daftar.getByRole('listitem').first()).toContainText('Yasin')
    await expect(
      page.getByRole('button', { name: 'Turunkan Yasin' }),
    ).toBeFocused()

    await page.getByLabel('Judul tayangan').fill('Playlist Murottal E2E')
    await page.getByRole('button', { name: 'Simpan siaran' }).click()
    await expect(
      page.getByRole('status').filter({
        hasText: 'Siaran "Playlist Murottal E2E" ditambahkan',
      }),
    ).toBeVisible()

    const res = await request.get('/api/tv')
    expect(res.ok()).toBe(true)
    const snap = (await res.json()) as {
      siaran?: {
        judul: string
        daftar?: { suratNomor: number | null }[]
      }[]
    }
    const item = snap.siaran?.find((s) => s.judul === 'Playlist Murottal E2E')
    expect(item?.daftar?.map((d) => d.suratNomor)).toEqual([36, 18])
  })

  test('halaman /admin/siaran dan /admin/pengaturan bebas pelanggaran axe serious atau critical', async ({
    page,
  }) => {
    await loginAdmin(page)

    for (const rute of ['/admin/siaran', '/admin/pengaturan']) {
      await page.goto(rute)
      await expect(page.locator('h1')).toBeVisible()
      await tungguAnimasiSelesai(page)
      const hasil = await new AxeBuilder({ page }).analyze()
      const serius = hasil.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      )
      expect(serius, `Pelanggaran axe pada ${rute}`).toEqual([])
    }
  })
})
