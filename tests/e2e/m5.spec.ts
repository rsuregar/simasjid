import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { loginAdmin, loginBendahara, tungguAnimasiSelesai } from './bantu'

test.describe.serial('M5: bantuan dalam aplikasi, aksesibilitas, dan regresi UI', () => {
  test('1. /masuk bebas temuan serious/critical axe', async ({ page }) => {
    await page.goto('/masuk')
    await expect(
      page.getByRole('heading', { level: 1 }),
    ).toBeVisible()
    await tungguAnimasiSelesai(page)

    const hasil = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze()
    const berat = hasil.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    )
    expect(berat, JSON.stringify(berat, null, 2)).toEqual([])
  })

  test('2. tautan Cara kerja dan /admin/bantuan bebas temuan axe', async ({
    page,
  }) => {
    await loginAdmin(page)
    await page.goto('/admin/jadwal')
    await expect(
      page.getByRole('link', { name: 'Cara kerja' }),
    ).toHaveAttribute('href', '/admin/bantuan#jadwal')

    await page.getByRole('link', { name: 'Cara kerja' }).click()
    await page.waitForURL('**/admin/bantuan#jadwal')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Cara kerja SiMasjid' }),
    ).toBeVisible()
    await tungguAnimasiSelesai(page)

    const hasil = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze()
    const berat = hasil.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    )
    expect(berat, JSON.stringify(berat, null, 2)).toEqual([])
  })

  test('3. bendahara bisa mengakses /admin/bantuan', async ({ page }) => {
    await loginBendahara(page)
    const nav = page.getByRole('navigation', { name: 'Menu admin' })
    await expect(nav.getByRole('link', { name: 'Bantuan' })).toBeVisible()
    await nav.getByRole('link', { name: 'Bantuan' }).click()
    await page.waitForURL('**/admin/bantuan')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Cara kerja SiMasjid' }),
    ).toBeVisible()
  })

  test('4. pratinjau TV di /admin tidak meluber keluar kartu', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await loginAdmin(page)
    const iframe = page.locator('iframe[title*="Pratinjau"]').first()
    await expect(iframe).toBeVisible()

    const boxIframe = await iframe.boundingBox()
    const boxParent = await iframe
      .locator('xpath=ancestor::div[contains(@class,"overflow-hidden")][1]')
      .boundingBox()
    expect(boxIframe).not.toBeNull()
    expect(boxParent).not.toBeNull()
    expect(boxIframe!.width).toBeLessThanOrEqual(boxParent!.width + 2)
    expect(boxIframe!.height).toBeLessThanOrEqual(boxParent!.height + 2)
  })

  test('5. /remote (PWA) dapat dibuka admin dan bebas temuan axe', async ({
    page,
  }) => {
    await loginAdmin(page)
    await page.goto('/remote')
    await expect(
      page.getByRole('heading', { level: 1, name: /SiMasjid Remote/i }),
    ).toBeVisible()
    await tungguAnimasiSelesai(page)

    const hasil = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze()
    const berat = hasil.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    )
    expect(berat, JSON.stringify(berat, null, 2)).toEqual([])
  })
})
