import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

function geserJamMenit(jam: string, menit: number): string {
  const [h = 0, m = 0] = jam.split(':').map(Number)
  const total = Math.min(1439, Math.max(0, h * 60 + m + menit))
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

async function loginAdmin(page: Page) {
  await page.goto('/masuk')
  await page.getByLabel('Email').fill('admin@simasjid.test')
  await page.getByLabel('Kata sandi').fill('sandi-panjang-e2e-1')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.waitForURL('**/admin')
}

test.describe('Panel Admin (/admin)', () => {
  test('mengubah koreksi Isya +2 memperbarui tabel dan /api/tv', async ({
    page,
    request,
  }) => {
    const resSebelum = await request.get('/api/tv')
    expect(resSebelum.ok()).toBe(true)
    const snapSebelum = (await resSebelum.json()) as {
      jadwal: { tanggal: string; isya: string }[]
    }
    const tanggalHariIni = snapSebelum.jadwal[0].tanggal
    const isyaAwal = snapSebelum.jadwal[0].isya
    const isyaHarap = geserJamMenit(isyaAwal, 2)

    await loginAdmin(page)
    await page
      .getByRole('navigation', { name: 'Menu admin' })
      .getByRole('link', { name: 'Jadwal', exact: true })
      .click()
    await page.waitForURL('**/admin/jadwal')

    try {
      const inputIsya = page.getByLabel('Koreksi Isya')
      await inputIsya.fill('+2')
      await page.getByRole('button', { name: 'Simpan jadwal' }).click()

      await expect(page.getByRole('status')).toContainText('Jadwal tersimpan')
      await expect(
        page.getByTestId(`jadwal-isya-${tanggalHariIni}`),
      ).toHaveText(isyaHarap)

      const resSesudah = await request.get('/api/tv')
      expect(resSesudah.ok()).toBe(true)
      const snapSesudah = (await resSesudah.json()) as {
        jadwal: { tanggal: string; isya: string }[]
      }
      expect(snapSesudah.jadwal[0].isya).toBe(isyaHarap)
    } finally {
      // Kembalikan koreksi Isya ke 0 agar data awal tetap bersih.
      const inputIsya = page.getByLabel('Koreksi Isya')
      await inputIsya.fill('0')
      await page.getByRole('button', { name: 'Simpan jadwal' }).click()
      await expect(page.getByRole('status')).toContainText('Jadwal tersimpan')
    }
  })

  test('formulir jadwal dapat diselesaikan dengan keyboard saja', async ({
    page,
  }) => {
    await loginAdmin(page)
    await page.goto('/admin/jadwal')

    const inputImsak = page.getByLabel('Koreksi Imsak')
    await inputImsak.focus()

    try {
      let ketemuIsya = false
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press('Tab')
        const activeId = await page.evaluate(() => document.activeElement?.id)
        if (activeId === 'koreksi-isya') {
          ketemuIsya = true
          break
        }
      }
      expect(ketemuIsya).toBe(true)

      await page.keyboard.press('Meta+a')
      await page.keyboard.press('Control+a')
      await page.keyboard.type('1')

      let ketemuSimpan = false
      for (let i = 0; i < 20; i++) {
        await page.keyboard.press('Tab')
        const tombolTeks = await page.evaluate(() => {
          const el = document.activeElement
          return el?.tagName === 'BUTTON' ? el.textContent.trim() : null
        })
        if (tombolTeks === 'Simpan jadwal') {
          ketemuSimpan = true
          break
        }
      }
      expect(ketemuSimpan).toBe(true)

      await page.keyboard.press('Enter')
      await expect(page.getByRole('status')).toContainText('Jadwal tersimpan')
    } finally {
      await page.getByLabel('Koreksi Isya').fill('0')
      await page.getByRole('button', { name: 'Simpan jadwal' }).click()
      await expect(page.getByRole('status')).toContainText('Jadwal tersimpan')
    }
  })

  test('tidak ada pelanggaran aksesibilitas serious atau critical (axe)', async ({
    page,
  }) => {
    await page.goto('/masuk')
    const hasilMasuk = await new AxeBuilder({ page }).analyze()
    const seriusMasuk = hasilMasuk.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    )
    expect(seriusMasuk).toEqual([])

    // Setelah setup selesai, /setup mengarahkan ke /masuk yang juga bersih.
    await page.goto('/setup')
    await page.waitForURL('**/masuk')

    await loginAdmin(page)

    for (const rute of ['/admin', '/admin/jadwal', '/admin/pengaturan']) {
      await page.goto(rute)
      await expect(page.locator('h1')).toBeVisible()
      const jumlahIframe = await page.locator('iframe').count()
      for (let i = 0; i < jumlahIframe; i++) {
        await expect(
          page.frameLocator('iframe').nth(i).getByTestId('tv-kanvas'),
        ).toBeVisible()
      }
      const hasil = await new AxeBuilder({ page }).analyze()
      const serius = hasil.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      )
      expect(serius, `Pelanggaran axe pada ${rute}`).toEqual([])
    }
  })
})
