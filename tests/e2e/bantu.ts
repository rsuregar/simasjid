import type { BrowserContext, Page } from '@playwright/test'

export const AKUN_ADMIN = {
  email: 'admin@simasjid.test',
  sandi: 'sandi-panjang-e2e-1',
}

export const AKUN_BENDAHARA = {
  email: 'bendahara@simasjid.test',
  sandi: 'sandi-bendahara-e2e-1',
}

export async function loginSebagai(page: Page, email: string, sandi: string) {
  await page.goto('/masuk')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Kata sandi').fill(sandi)
  await page.getByRole('button', { name: 'Masuk' }).click()
  await page.waitForURL('**/admin')
}

// Better Auth membatasi /sign-in/email hingga 5 permintaan per 60 detik, sedangkan
// suite ini memerlukan sesi admin/bendahara di banyak tes. Login lewat UI cukup sekali per
// proses worker; tes berikutnya memakai ulang cookie sesinya (tidak ada tes yang
// keluar atau mengganti kata sandi, jadi sesinya tetap sah).
let cookieSesi: Awaited<ReturnType<BrowserContext['cookies']>> | undefined
let cookieBendahara: Awaited<ReturnType<BrowserContext['cookies']>> | undefined

export async function loginAdmin(page: Page) {
  if (cookieSesi) {
    await page.context().addCookies(cookieSesi)
    await page.goto('/admin')
  } else {
    await loginSebagai(page, AKUN_ADMIN.email, AKUN_ADMIN.sandi)
  }
  await page.waitForURL('**/admin')
  cookieSesi ??= await page.context().cookies()
}

export async function loginBendahara(page: Page) {
  if (cookieBendahara) {
    await page.context().addCookies(cookieBendahara)
    await page.goto('/admin')
  } else {
    await loginSebagai(page, AKUN_BENDAHARA.email, AKUN_BENDAHARA.sandi)
  }
  await page.waitForURL('**/admin')
  cookieBendahara ??= await page.context().cookies()
}

const JADWAL_PAGI = {
  imsak: '01:40',
  subuh: '01:50',
  terbit: '03:00',
  dhuha: '03:30',
  dzuhur: '05:00',
  ashar: '06:30',
  maghrib: '07:30',
  isya: '08:30',
}

const JADWAL_SORE = {
  imsak: '15:40',
  subuh: '15:50',
  terbit: '17:00',
  dhuha: '17:30',
  dzuhur: '19:00',
  ashar: '20:30',
  maghrib: '21:30',
  isya: '22:30',
}

/**
 * Menggeser jam salat pada respons GET `/api/tv` ke paruh hari berlawanan
 * dari jam saat ini supaya layar TV selalu berada dalam keadaan `normal`
 * terlepas dari waktu eksekusi tes E2E.
 */
export async function pastikanTvModeNormal(page: Page) {
  const ctx = page.context()
  await ctx.unroute('**/api/tv')
  await ctx.route('**/api/tv', async (route) => {
    try {
      if (route.request().method() !== 'GET') {
        await route.continue()
        return
      }
      const res = await route.fetch()
      const tipe = res.headers()['content-type'] ?? ''
      if (res.status() !== 200 || !tipe.includes('application/json')) {
        await route.fulfill({ response: res })
        return
      }
      const body = (await res.json()) as {
        masjid?: { zonaWaktu?: string }
        jadwal?: Array<Record<string, unknown>>
      }
      const zona = body.masjid?.zonaWaktu ?? 'Asia/Makassar'
      const jamLokal = Number(
        new Intl.DateTimeFormat('en-GB', {
          timeZone: zona,
          hour: '2-digit',
          hour12: false,
        }).format(new Date()),
      )
      const jamBaru = jamLokal < 12 ? JADWAL_SORE : JADWAL_PAGI
      if (Array.isArray(body.jadwal)) {
        body.jadwal = body.jadwal.map((j) => ({ ...j, ...jamBaru }))
      }
      await route.fulfill({
        response: res,
        body: JSON.stringify(body),
      })
    } catch {
      // Abaikan bila halaman/konteks ditutup saat request masih berjalan.
    }
  })
}

// Animasi masuk halaman admin (BlurFade) membuat teks hampir transparan sesaat.
// Axe menghitung kontras dengan opasitas saat itu, sehingga menandai pelanggaran
// palsu. Tunggu semua animasi berhingga selesai; animasi tak berhingga (spinner,
// ticker) diabaikan agar tidak menunggu selamanya.
export async function tungguAnimasiSelesai(page: Page) {
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        (a) =>
          a.playState === 'finished' ||
          a.effect?.getComputedTiming().iterations === Infinity,
      ),
  )
}
