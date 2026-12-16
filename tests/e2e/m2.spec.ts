import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { loginAdmin, pastikanTvModeNormal, tungguAnimasiSelesai } from './bantu'

const PNG_1X1_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

test.describe('Alur Konten Masjid & Layar TV M2', () => {
  test('mengelola petugas Jumat, agenda, tayangan, running text, QRIS, serta pengumuman darurat hingga tampil di /tv', async ({
    page,
    request,
  }) => {
    await loginAdmin(page)

    // 1. Petugas Jumat (gunakan Jumat default sesuai zona waktu masjid)
    await page.goto('/admin/petugas')
    await page.getByLabel('Khatib').fill('Ust. H. Abdurrahman E2E')
    await page.getByLabel('Imam').fill('Ust. Rahmat E2E')
    await page.getByLabel(/Tema khutbah/i).fill('Menjaga Ukhuwah')
    await page.getByRole('button', { name: 'Simpan petugas Jumat' }).click()
    await expect(page.getByRole('status')).toBeVisible()

    // 2. Agenda
    await page.goto('/admin/agenda')
    await page.getByLabel('Judul agenda').fill('Kajian Tafsir E2E')
    const besok = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)
    await page.getByLabel(/Waktu mulai/i).fill(`${besok}T18:30`)
    await page.getByLabel(/Pemateri/i).fill('Ust. Mansur E2E')
    await page.getByRole('button', { name: 'Simpan agenda' }).click()
    await expect(page.getByRole('status')).toBeVisible()

    // 3. Tayangan Teks & Running Text
    await page.goto('/admin/tayangan')
    await page
      .getByLabel('Isi teks berjalan')
      .fill('Mari makmurkan masjid · E2E M2')
    await page.getByRole('button', { name: 'Simpan teks berjalan' }).click()
    await expect(page.getByRole('status')).toBeVisible()

    await page.getByLabel('Judul tayangan').fill('Info Kerja Bakti E2E')
    await page
      .getByLabel('Isi pengumuman')
      .fill('Dilaksanakan Ahad pagi pukul 07:00')
    await page.getByRole('button', { name: 'Simpan tayangan' }).click()
    await expect(page.getByRole('status')).toBeVisible()

    // 4. QRIS
    await page.goto('/admin/qris')
    await page.locator('#qris-file').setInputFiles({
      name: 'qris.png',
      mimeType: 'image/png',
      buffer: Buffer.from(PNG_1X1_BASE64, 'base64'),
    })
    await expect(page.getByAltText(/kode QRIS/i)).toBeVisible()
    await page.getByLabel('Nama penerima QRIS').fill('DKM Masjid Al Akhyar E2E')
    await page.getByLabel('Tampilkan QRIS di TV').click()
    await page.getByRole('button', { name: 'Simpan QRIS' }).click()
    await expect(
      page.getByRole('status').filter({ hasText: /tersimpan/i }),
    ).toBeVisible()

    // Verifikasi /api/tv memuat seluruh konten M2
    const resTv = await request.get('/api/tv')
    expect(resTv.ok()).toBe(true)
    const snap = (await resTv.json()) as {
      petugasJumat?: { khatib: string } | null
      agenda?: { judul: string }[]
      tayangan?: { judul: string }[]
      qris?: { penerima: string } | null
    }
    expect(snap.petugasJumat?.khatib).toBe('Ust. H. Abdurrahman E2E')
    expect(snap.agenda?.some((a) => a.judul === 'Kajian Tafsir E2E')).toBe(true)
    expect(snap.tayangan?.some((t) => t.judul === 'Info Kerja Bakti E2E')).toBe(
      true,
    )
    expect(snap.qris?.penerima).toBe('DKM Masjid Al Akhyar E2E')

    // 5. Pengumuman Darurat -> verifikasi di /tv -> hentikan di /admin
    await page.goto('/admin/pengumuman')
    await page.getByLabel('Judul pengumuman').fill('Darurat E2E M2')
    await page
      .getByLabel('Isi pengumuman')
      .fill('Kendaraan harap dipindahkan segera')
    await page
      .getByRole('button', { name: 'Tayangkan pengumuman darurat' })
      .click()
    await expect(page.getByRole('status')).toBeVisible()

    await pastikanTvModeNormal(page)
    await page.goto('/tv')
    await expect(page.getByTestId('layar-darurat')).toBeVisible()
    await expect(page.getByText('PENGUMUMAN PENTING')).toBeVisible()
    await expect(page.getByText('Darurat E2E M2')).toBeVisible()

    await page.goto('/admin')
    await page.getByRole('button', { name: 'Hentikan sekarang' }).click()
    await expect(
      page.getByRole('button', { name: 'Hentikan sekarang' }),
    ).not.toBeVisible()

    const resSesudahHenti = await request.get('/api/tv')
    expect(resSesudahHenti.ok()).toBe(true)
    const snapSesudahHenti = (await resSesudahHenti.json()) as {
      pengumuman?: { darurat: unknown }
    }
    expect(snapSesudahHenti.pengumuman?.darurat).toBeNull()

    await page.goto('/tv')
    await expect(page.getByTestId('layar-darurat')).not.toBeVisible()
    await expect(page.getByTestId('tv-ticker')).toContainText(
      'Mari makmurkan masjid · E2E M2',
    )
  })

  test('teks berjalan yang lebih panjang dari layar tidak bertumpuk dan berputar mulus', async ({
    page,
  }) => {
    await loginAdmin(page)
    await page.goto('/admin/tayangan')
    await page
      .getByLabel('Isi teks berjalan')
      .fill(
        [
          'Luruskan dan rapatkan shaf demi kesempurnaan salat berjamaah',
          'Matikan atau senyapkan ponsel saat salat berlangsung',
          'Jaga kebersihan masjid dan lingkungan sekitarnya',
        ].join(' | '),
      )
    await page.getByRole('button', { name: 'Simpan teks berjalan' }).click()
    await expect(page.getByRole('status')).toBeVisible()

    await pastikanTvModeNormal(page)
    await page.goto('/tv')
    const trek = page.getByTestId('tv-ticker-track')
    await expect(trek).toBeVisible()
    const ukur = await trek.evaluate((el) => {
      const [a, b] = Array.from(el.children) as HTMLElement[]
      const ujungIsiA = (
        a.lastElementChild as HTMLElement
      ).getBoundingClientRect().right
      return {
        // lebar isi satu salinan (termasuk yang meluap) dan lebar area tampil
        lebarIsi: a.scrollWidth,
        lebarWadah: (el.parentElement as HTMLElement).clientWidth,
        // isi salinan pertama melewati awal salinan kedua = bertumpuk
        tumpang: ujungIsiA - b.getBoundingClientRect().left,
        melebihiKolom: a.scrollWidth - a.clientWidth,
        // animasi menggeser -50% trek; harus sama dengan satu kolom agar mulus
        selisihGeser: Math.abs(
          el.getBoundingClientRect().width / 2 -
            a.getBoundingClientRect().width,
        ),
      }
    })
    // kasus yang dulu bertumpuk: teks lebih panjang dari area tampil
    expect(ukur.lebarIsi).toBeGreaterThan(ukur.lebarWadah)
    expect(ukur.tumpang).toBeLessThanOrEqual(1)
    expect(ukur.melebihiKolom).toBeLessThanOrEqual(1)
    expect(ukur.selisihGeser).toBeLessThanOrEqual(1)
  })

  test('halaman admin M2 bebas pelanggaran aksesibilitas serious atau critical (axe)', async ({
    page,
  }) => {
    await loginAdmin(page)

    const ruteM2 = [
      '/admin/petugas',
      '/admin/agenda',
      '/admin/tayangan',
      '/admin/qris',
      '/admin/pengumuman',
      '/admin/pengaturan',
    ]

    for (const rute of ruteM2) {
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
