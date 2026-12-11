import type { BrowserContext, Page } from '@playwright/test'

// Better Auth membatasi /sign-in/email hingga 5 permintaan per 60 detik, sedangkan
// suite ini memerlukan sesi admin di banyak tes. Login lewat UI cukup sekali per
// proses worker; tes berikutnya memakai ulang cookie sesinya (tidak ada tes yang
// keluar atau mengganti kata sandi, jadi sesinya tetap sah).
let cookieSesi: Awaited<ReturnType<BrowserContext['cookies']>> | undefined

export async function loginAdmin(page: Page) {
  if (cookieSesi) {
    await page.context().addCookies(cookieSesi)
    await page.goto('/admin')
  } else {
    await page.goto('/masuk')
    await page.getByLabel('Email').fill('admin@simasjid.test')
    await page.getByLabel('Kata sandi').fill('sandi-panjang-e2e-1')
    await page.getByRole('button', { name: 'Masuk' }).click()
  }
  await page.waitForURL('**/admin')
  cookieSesi ??= await page.context().cookies()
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
