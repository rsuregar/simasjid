import { expect, test } from '@playwright/test'
import { pastikanTvModeNormal } from './bantu'

const ENAM_SALAT = [
  'subuh',
  'terbit',
  'dzuhur',
  'ashar',
  'maghrib',
  'isya',
] as const

test.describe('Layar TV (/tv)', () => {
  test.beforeEach(async ({ page }) => {
    await pastikanTvModeNormal(page)
  })

  test('menampilkan nama masjid dan 6 jam salat', async ({ page }) => {
    await page.goto('/tv')

    await expect(
      page.getByRole('heading', { name: 'Masjid Al Akhyar' }),
    ).toBeVisible()

    for (const waktu of ENAM_SALAT) {
      const sel = page.getByTestId(`sel-jadwal-${waktu}`)
      await expect(sel).toBeVisible()
      await expect(sel).toContainText(/\d{2}:\d{2}/)
    }
  })

  test('offline setelah service worker siap tetap menampilkan layar dari cache', async ({
    page,
    context,
  }) => {
    await page.goto('/tv')

    await expect(
      page.getByRole('heading', { name: 'Masjid Al Akhyar' }),
    ).toBeVisible()

    // Tunggu service worker aktif dan snapshot tersimpan di localStorage.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await expect
      .poll(() =>
        page.evaluate(() => localStorage.getItem('simasjid:snapshot:v1')),
      )
      .not.toBeNull()

    await context.setOffline(true)
    await page.reload()

    await expect(
      page.getByRole('heading', { name: 'Masjid Al Akhyar' }),
    ).toBeVisible()
    for (const waktu of ENAM_SALAT) {
      const sel = page.getByTestId(`sel-jadwal-${waktu}`)
      await expect(sel).toBeVisible()
      await expect(sel).toContainText(/\d{2}:\d{2}/)
    }

    await context.setOffline(false)
  })

  for (const viewport of [
    { width: 1280, height: 720 },
    { width: 3840, height: 2160 },
  ]) {
    test(`tidak ada elemen meluber pada viewport ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      await page.goto('/tv')

      await expect(
        page.getByRole('heading', { name: 'Masjid Al Akhyar' }),
      ).toBeVisible()

      const kanvas = page.getByTestId('tv-kanvas')
      await expect(kanvas).toBeVisible()

      const luapan = await page.evaluate(() => {
        const el = document.querySelector('[data-testid="tv-kanvas"]')
        return {
          kanvasScroll: el ? el.scrollWidth : -1,
          kanvasClient: el ? el.clientWidth : -1,
          docScroll: document.documentElement.scrollWidth,
          docClient: document.documentElement.clientWidth,
        }
      })

      expect(luapan.kanvasScroll).toBeGreaterThan(0)
      expect(luapan.kanvasScroll).toBeLessThanOrEqual(luapan.kanvasClient)
      expect(luapan.docScroll).toBeLessThanOrEqual(luapan.docClient)
    })
  }
})
