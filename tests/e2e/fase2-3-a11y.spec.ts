import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { loginAdmin, tungguAnimasiSelesai } from './bantu'

const RUTE_ADMIN_FASE_2_3 = [
  '/admin/inventaris',
  '/admin/ziswaf',
  '/admin/petugas',
  '/admin/donasi',
  '/admin/kajian',
] as const

const RUTE_PUBLIK_FASE_2_3 = ['/', '/kajian'] as const

test.describe.serial('Fase 2 & 3 (M6–M10): Aksesibilitas WCAG 2.2 AA & Responsif Mobile', () => {
  test('halaman publik / dan /kajian bebas pelanggaran serious/critical axe', async ({
    page,
  }) => {
    for (const rute of RUTE_PUBLIK_FASE_2_3) {
      await page.goto(rute)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await tungguAnimasiSelesai(page)

      const hasil = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
      const berat = hasil.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      )
      expect(berat, `Pelanggaran axe pada ${rute}`).toEqual([])
    }
  })

  test('halaman admin M6–M10 bebas pelanggaran serious/critical axe', async ({
    page,
  }) => {
    await loginAdmin(page)
    for (const rute of RUTE_ADMIN_FASE_2_3) {
      await page.goto(rute)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await tungguAnimasiSelesai(page)

      const hasil = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
      const berat = hasil.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      )
      expect(berat, `Pelanggaran axe pada ${rute}`).toEqual([])
    }
  })

  test('halaman admin M6–M10 tidak mengalami horizontal overflow pada layar mobile 360px', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await loginAdmin(page)
    for (const rute of RUTE_ADMIN_FASE_2_3) {
      await page.goto(rute)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await tungguAnimasiSelesai(page)

      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      )
      expect(overflow, `Overflow horizontal pada ${rute}`).toBeLessThanOrEqual(2)
    }
  })
})
