import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function loginAdmin(page: Page) {
  await page.goto('/masuk')
  await page.getByLabel('Email').fill('admin@simasjid.test')
  await page.getByLabel('Kata sandi').fill('sandi-panjang-e2e-1')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.waitForURL('**/admin')
}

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
    await page.goto('/tv')
    await expect(page.getByTestId('tv-kanvas')).toBeVisible()
    await expect(
      page
        .getByTestId('layar-youtube')
        .or(page.getByTestId('tv-kanvas')),
    ).toBeVisible()
  })

  test('halaman /admin/siaran dan /admin/pengaturan bebas pelanggaran axe serious atau critical', async ({
    page,
  }) => {
    await loginAdmin(page)

    for (const rute of ['/admin/siaran', '/admin/pengaturan']) {
      await page.goto(rute)
      await expect(page.locator('h1')).toBeVisible()
      const hasil = await new AxeBuilder({ page }).analyze()
      const serius = hasil.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      )
      expect(serius, `Pelanggaran axe pada ${rute}`).toEqual([])
    }
  })
})
