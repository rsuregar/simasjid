# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 App Router (React) di Vercel Hobby, Postgres Neon (default, portabel lewat Drizzle +
postgres.js), Better Auth, Vercel Blob. Ditetapkan pemilik; rincian di
`docs/superpowers/specs/2026-12-11-simasjid-design.md`.

## Users

- **Jamaah masjid**: membaca layar TV di dinding dari jarak 3–15 m, sekilas, sebelum dan sesudah
  salat. Tidak pernah menyentuh layar.
- **Pengurus** (admin/ketua takmir, bendahara, editor/marbot): memperbarui isi TV, agenda, petugas
  Jumat, dan kas. Diasumsikan lebih sering lewat HP; belum diverifikasi.
- **Jamaah daring**: membuka halaman publik untuk jadwal, agenda, dan laporan kas.

## Product Purpose

Aplikasi manajemen masjid open source dan gratis. Setiap masjid men-deploy salinannya sendiri.
Berhasil bila layar TV selalu menampilkan jadwal yang benar tanpa biaya bulanan, pengurus non-teknis
bisa memperbaruinya dari HP, dan kas masjid transparan.

## Positioning

Jadwal resmi Kemenag (lewat equran.id) dengan hitung mundur adzan, iqamah, salat, dan Jumat;
TV tetap jalan saat internet putus; open source dan tanpa biaya langganan, berbeda dari kotak
running text dan aplikasi jadwal salat komersial.

## Operating Context

TV/Android TV/STB di ruang utama masjid, menyala 24 jam, cahaya ruangan dari terang siang sampai
lampu malam. Tidak ada keyboard atau mouse setelah setup. Momen penting: menjelang adzan, iqamah,
salat berjamaah, khutbah Jumat, Ramadan.

## Capabilities and Constraints

Lihat PRD. Batasan kunci: kuota gratis Neon/Vercel, TV tidak mengakses database langsung, browser
TV murah dan lama, Bahasa Indonesia saja di v1.

## Brand Commitments

- Tidak ada merek tunggal: setiap masjid memakai nama dan logonya sendiri.
- Tata letak TV mengikuti gaya equran.id/tv (jam besar di kiri, panel info bergilir di kanan, baris
  jadwal dengan jam iqamah, ticker info), pilihan pemilik. Nama tema, warna, dan contoh isi milik
  SiMasjid sendiri (Zaitun, Kobalt, Pualam, Bata, Arang, foto masjid sendiri). Pemilik sedang
  meminta izin tim equran.id.
- Kajian diputar dari YouTube; murottal dari audio equran.id.
- Org default design system: Al Akhyar Design System (Plus Jakarta Sans).
- Poster kegiatan harus bisa ditayangkan.

## Evidence on Hand

Belum ada data pengguna, foto masjid, atau poster asli. Semua nama, jam, dan nominal di mockup
adalah data contoh dan harus ditandai demikian.

## Product Principles

1. Jadwal yang benar mengalahkan segalanya; tampilan tidak boleh mengorbankan keterbacaan waktu.
2. Terbaca dari belakang shaf: angka besar, kontras tinggi, sedikit teks.
3. Tenang di saat ibadah: layar meredup saat salat dan khutbah.
4. Gratis dan bisa dipasang sendiri oleh orang non-teknis.

## Accessibility & Inclusion

Panel pengurus WCAG 2.2 AA. Layar TV: kontras teks ≥ 7:1 untuk waktu dan jam, penanda tidak
mengandalkan warna saja, terbaca dari jarak hingga ±12 m.
