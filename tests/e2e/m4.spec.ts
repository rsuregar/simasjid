import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { loginAdmin, loginBendahara, tungguAnimasiSelesai } from './bantu'

function hariIniMakassar(): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Makassar',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date())
}

function jumatTerakhir(hariIni: string): string {
  const hari = new Date(`${hariIni}T12:00:00Z`).getUTCDay()
  const selisih = (hari - 5 + 7) % 7
  const ms = Date.parse(`${hariIni}T00:00:00Z`) - selisih * 86_400_000
  return new Date(ms).toISOString().slice(0, 10)
}

test.describe.serial('M4: kas, halaman publik, dan slide kas TV', () => {
  test('1. pembatasan peran bendahara vs admin', async ({ page }) => {
    await loginBendahara(page)
    const nav = page.getByRole('navigation', { name: 'Menu admin' })
    await expect(
      nav.getByRole('link', { name: 'Kas', exact: true }),
    ).toBeVisible()
    await expect(
      nav.getByRole('link', { name: 'QRIS', exact: true }),
    ).toBeVisible()
    await expect(
      nav.getByRole('link', { name: 'Tayangan', exact: true }),
    ).toHaveCount(0)

    await page.goto('/admin/tayangan')
    await page.waitForURL('**/admin?akses=ditolak')
    await expect(
      page.getByText('Anda tidak punya akses ke halaman itu.'),
    ).toBeVisible()
  })

  test('2-4. catat & batalkan kas, transparansi publik / dan /kas, /api/tv, serta sakelar kas publik', async ({
    browser,
    page,
  }) => {
    const hariIni = hariIniMakassar()
    const jumat = jumatTerakhir(hariIni)
    const tanggalInfaq =
      jumat.slice(0, 7) === hariIni.slice(0, 7) ? jumat : hariIni

    await loginBendahara(page)
    await page.goto('/admin/kas')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Kas masjid' }),
    ).toBeVisible()

    // 2a. Catat Masuk Rp 1.500.000 lalu batalkan beralasan.
    const formKas = page
      .locator('form')
      .filter({ has: page.locator('#kas-jumlah') })
    await formKas
      .getByLabel('Kategori', { exact: true })
      .selectOption({ label: 'Infaq Jumat' })
    await formKas.getByLabel('Tanggal', { exact: true }).fill(tanggalInfaq)
    await formKas.getByLabel('Jumlah (Rp)', { exact: true }).fill('1500000')
    await formKas
      .getByLabel('Keterangan', { exact: true })
      .fill('Hamba Allah — Bpk. Fulan')
    await formKas.getByRole('button', { name: 'Catat transaksi' }).click()

    await expect(
      page.getByText('Transaksi dicatat: Masuk Rp 1.500.000'),
    ).toBeVisible()
    const tabel = page.getByRole('table')
    await expect(
      tabel
        .locator('tbody tr', { hasText: 'Hamba Allah — Bpk. Fulan' })
        .first(),
    ).toContainText('+Rp 1.500.000')

    await tabel
      .getByRole('button', { name: /Batalkan transaksi Masuk Rp 1\.500\.000/ })
      .first()
      .click()
    const dialog = page.getByRole('dialog')
    await expect(
      dialog.getByRole('heading', { name: 'Batalkan transaksi' }),
    ).toBeVisible()
    await dialog.getByLabel('Alasan pembatalan').fill('Salah catat uji')
    await dialog.getByRole('button', { name: 'Batalkan transaksi' }).click()

    const barisBatal = tabel.locator('tbody tr', {
      hasText: 'Salah catat uji',
    })
    await expect(barisBatal).toBeVisible()
    await expect(barisBatal.locator('.line-through').first()).toBeVisible()

    // 2b. Catat kembali Masuk Infaq Jumat & Keluar.
    await formKas
      .getByLabel('Kategori', { exact: true })
      .selectOption({ label: 'Infaq Jumat' })
    await formKas.getByLabel('Tanggal', { exact: true }).fill(tanggalInfaq)
    await formKas.getByLabel('Jumlah (Rp)', { exact: true }).fill('1500000')
    await formKas
      .getByLabel('Keterangan', { exact: true })
      .fill('Hamba Allah — Bpk. Fulan')
    await formKas.getByRole('button', { name: 'Catat transaksi' }).click()
    await expect(
      page.getByText('Transaksi dicatat: Masuk Rp 1.500.000'),
    ).toBeVisible()

    await formKas.getByRole('radio', { name: 'Keluar' }).check()
    await formKas
      .getByLabel('Kategori', { exact: true })
      .selectOption({ label: 'Listrik & air' })
    await formKas.getByLabel('Tanggal', { exact: true }).fill(hariIni)
    await formKas.getByLabel('Jumlah (Rp)', { exact: true }).fill('250000')
    await formKas
      .getByLabel('Keterangan', { exact: true })
      .fill('Tagihan PLN uji')
    await formKas.getByRole('button', { name: 'Catat transaksi' }).click()
    await expect(
      page.getByText('Transaksi dicatat: Keluar Rp 250.000'),
    ).toBeVisible()
    await expect(
      tabel.locator('tbody tr', { hasText: 'Tagihan PLN uji' }),
    ).toBeVisible()

    // 3. Pengunjung anonim memeriksa /kas, /, dan /api/tv.
    const anonContext = await browser.newContext()
    const anonPage = await anonContext.newPage()
    const adminContext = await browser.newContext()
    const adminPage = await adminContext.newPage()

    try {
      await anonPage.goto('/kas')
      await expect(
        anonPage.getByRole('heading', { level: 1, name: 'Laporan Kas Masjid' }),
      ).toBeVisible()
      const teksKasPublik = await anonPage.locator('body').innerText()
      expect(teksKasPublik).toContain('Infaq Jumat')
      expect(teksKasPublik).toContain('Rp 1.250.000')
      expect(teksKasPublik).not.toContain('Hamba Allah')
      expect(teksKasPublik).not.toContain('Fulan')
      expect(teksKasPublik).not.toContain('Tagihan PLN uji')

      await anonPage.goto('/')
      await expect(
        anonPage.getByRole('heading', { name: 'Kas bulan ini' }),
      ).toBeVisible()
      const teksBeranda = await anonPage.locator('body').innerText()
      expect(teksBeranda).toContain('Rp 1.250.000')
      expect(teksBeranda).not.toContain('Hamba Allah')
      expect(teksBeranda).not.toContain('Fulan')

      const resTv = await anonContext.request.get('/api/tv')
      expect(resTv.status()).toBe(200)
      const tvMentah = await resTv.text()
      expect(tvMentah).not.toContain('Hamba Allah')
      expect(tvMentah).not.toContain('Fulan')
      const tvJson = JSON.parse(tvMentah) as {
        kas: {
          saldo: number
          infaqJumat: { tanggal: string; jumlah: number }
        } | null
      }
      expect(tvJson.kas?.saldo).toBe(1_250_000)
      if (tanggalInfaq === jumat) {
        expect(tvJson.kas?.infaqJumat.jumlah).toBe(1_500_000)
      }

      // 4. Admin mematikan sakelar Tampilkan kas ke publik lalu menyalakannya kembali.
      await loginAdmin(adminPage)
      await adminPage.goto('/admin/pengaturan')
      const sakelar = adminPage.getByRole('switch', {
        name: 'Tampilkan kas ke publik',
      })
      try {
        await expect(sakelar).toBeChecked()
        await sakelar.click()
        await adminPage
          .getByRole('button', { name: 'Simpan pengaturan kas' })
          .click()
        await expect(
          adminPage.getByText(
            'Kas masjid disembunyikan dari portal publik dan TV',
          ),
        ).toBeVisible()

        await anonPage.goto('/kas')
        await expect(
          anonPage.getByText('Laporan kas tidak dipublikasikan'),
        ).toBeVisible()

        await anonPage.goto('/')
        await expect(
          anonPage.getByRole('heading', { name: 'Kas bulan ini' }),
        ).toHaveCount(0)

        const resTvMati = await anonContext.request.get('/api/tv')
        const tvMatiJson = (await resTvMati.json()) as { kas: unknown }
        expect(tvMatiJson.kas).toBeNull()
      } finally {
        if (!(await sakelar.isChecked())) {
          await sakelar.click()
        }
        await adminPage
          .getByRole('button', { name: 'Simpan pengaturan kas' })
          .click()
        await expect(
          adminPage.getByText('Kas masjid ditampilkan di portal publik dan TV'),
        ).toBeVisible()
      }
    } finally {
      await anonContext.close()
      await adminContext.close()
    }
  })

  test('5. coba ulang idempoten saat koneksi terputus menghasilkan tepat 1 transaksi', async ({
    page,
  }) => {
    await loginBendahara(page)
    await page.goto('/admin/kas')

    const formKas = page
      .locator('form')
      .filter({ has: page.locator('#kas-jumlah') })
    await formKas.getByRole('radio', { name: 'Masuk' }).check()
    await formKas
      .getByLabel('Kategori', { exact: true })
      .selectOption({ label: 'Kotak amal' })
    await formKas.getByLabel('Jumlah (Rp)', { exact: true }).fill('333000')
    await formKas
      .getByLabel('Keterangan', { exact: true })
      .fill('Uji retry idempoten')

    let diintersep = false
    await page.route('**/admin/kas*', async (route) => {
      const req = route.request()
      if (
        !diintersep &&
        req.method() === 'POST' &&
        req.headers()['next-action']
      ) {
        diintersep = true
        await route.fetch()
        await route.abort('failed')
        return
      }
      await route.continue()
    })

    await formKas.getByRole('button', { name: 'Catat transaksi' }).click()
    await expect(
      page.getByText('Koneksi terputus. Isian Anda masih ada.'),
    ).toBeVisible()
    const tombolUlang = page.getByRole('button', { name: 'Coba simpan lagi' })
    await expect(tombolUlang).toBeVisible()

    await page.unroute('**/admin/kas*')
    await tombolUlang.click()

    await expect(
      page.getByText('Transaksi dicatat: Masuk Rp 333.000'),
    ).toBeVisible()
    const baris = page
      .getByRole('table')
      .locator('tbody tr', { hasText: 'Uji retry idempoten' })
    await expect(baris).toHaveCount(1)
  })

  test('6. tata letak seluler 375x667 tanpa overflow dan bilah kirim sticky terlihat saat 375x500', async ({
    page,
  }) => {
    await loginBendahara(page)
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/admin/kas')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Kas masjid' }),
    ).toBeVisible()
    await tungguAnimasiSelesai(page)

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    )
    expect(overflow).toBe(false)

    await page.setViewportSize({ width: 375, height: 500 })
    const inputJumlah = page.locator('#kas-jumlah')
    await inputJumlah.scrollIntoViewIfNeeded()
    await inputJumlah.focus()

    const tombol = page.getByRole('button', {
      name: /^(Catat transaksi|Coba simpan lagi)$/,
    })
    const box = await tombol.boundingBox()
    expect(box).not.toBeNull()
    if (box) {
      expect(box.y).toBeGreaterThanOrEqual(0)
      expect(box.y + box.height).toBeLessThanOrEqual(500)
    }
  })

  test('7. ekspor CSV terautentikasi menyertakan BOM & pembatalan; anonim ditolak 401', async ({
    page,
    request,
  }) => {
    const bulanIni = hariIniMakassar().slice(0, 7)

    const resAnon = await request.get(`/admin/kas/ekspor?bulan=${bulanIni}`)
    expect(resAnon.status()).toBe(401)
    const isiAnon = await resAnon.text()
    expect(isiAnon).not.toContain('Tanggal,Jenis,Pos')

    await loginBendahara(page)
    const res = await page.request.get(`/admin/kas/ekspor?bulan=${bulanIni}`)
    expect(res.status()).toBe(200)
    expect(res.headers()['content-type']).toContain('text/csv')
    const csv = await res.text()
    expect(csv.startsWith('\uFEFF')).toBe(true)
    expect(csv).toContain(
      'Tanggal,Jenis,Pos,Pos tujuan,Kategori,Jumlah,Keterangan,Dicatat oleh,Dicatat pada,Status,Dibatalkan oleh,Dibatalkan pada,Alasan batal',
    )
    expect(csv).toContain('Dibatalkan')
    expect(csv).toContain('Salah catat uji')
  })

  test('8. aksesibilitas axe tanpa pelanggaran serius atau kritis di /admin/kas, /kas, dan /', async ({
    browser,
    page,
  }) => {
    await loginBendahara(page)
    await page.goto('/admin/kas')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Kas masjid' }),
    ).toBeVisible()
    await tungguAnimasiSelesai(page)
    const hasilAdmin = await new AxeBuilder({ page }).analyze()
    expect(
      hasilAdmin.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      ),
    ).toEqual([])

    const anon = await browser.newContext()
    const anonPage = await anon.newPage()
    try {
      for (const rute of ['/kas', '/']) {
        await anonPage.goto(rute)
        await tungguAnimasiSelesai(anonPage)
        const hasil = await new AxeBuilder({ page: anonPage }).analyze()
        expect(
          hasil.violations.filter(
            (v) => v.impact === 'serious' || v.impact === 'critical',
          ),
          `Pelanggaran axe pada ${rute}`,
        ).toEqual([])
      }
    } finally {
      await anon.close()
    }
  })
})
