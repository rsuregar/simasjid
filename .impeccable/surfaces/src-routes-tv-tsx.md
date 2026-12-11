---
version: 1
slug: "src-routes-tv-tsx"
primary_target: "src/routes/tv.tsx"
related_targets: []
---

# Layar TV (`/tv`)

Mode: Experience-in-Operate: jamaah membaca waktu dari jauh, tanpa interaksi.
Tugas: tahu jam sekarang, waktu salat berikutnya dan sisa waktunya, jam iqamah, info Jumat, poster kegiatan, QRIS infaq, siaran kajian dan murottal, pengumuman darurat dan kabar duka.
Batas: 1920×1080 diskalakan, terbaca 3–15 m, browser TV murah, tema dipilih admin. Tata letak mengikuti gaya equran.id/tv atas pilihan pemilik (PRD §5.5); tema, warna, nama tema, dan contoh isi milik SiMasjid sendiri.

## Direction contract

THESIS: Jam masjid yang tenang dan langsung terbaca: satu jam besar, satu hitung mundur, enam waktu salat. Tidak ada hiasan yang bersaing dengan angka.
OWN-WORLD: Lima tema token (Zaitun bawaan: zaitun gelap + kuningan; Kobalt: kobalt + kunyit; Pualam: pualam terang + arang + hijau; Bata: bata tua + krem; Arang: hitam + kuning). Plus Jakarta Sans untuk Latin, Amiri untuk Arab, keduanya dibundel. Angka tabular. Sel jadwal bersudut 22 px; sel berikutnya terisi warna aksen dengan pil "Berikutnya" (Ramadan: "Berbuka"; setelah Isya: "Besok"). Bilah progres 12 px di bawah hitung mundur. Darurat (pita kuning) dan duka (gelap netral) tidak ikut tema.
STORY: Jamaah melirik layar, membaca jam, lalu "Menuju Ashar 45:48" dan sel Ashar yang menyala. Panel kanan berputar: petugas Jumat, poster, ayat, QRIS, hari besar.
FIRST VIEWPORT: Atas: nama masjid kiri, tanggal Masehi + Hijriah kanan. Tengah kiri: jam 300 px + detik 104 px, "Menuju X" + hitung mundur, bilah progres. Tengah kanan: panel 700 px. Bawah: 6 sel jadwal (Ramadan 7 dengan Imsak), angka ≥ 68 px, lalu ticker INFO 76 px. Video kajian: pemutar 1280×720 kiri, jam + jadwal tegak kanan, judul di bawah video.
FORM: Gaya equran.id dengan tema sendiri. Arah lama "Dinding Ubin Kufi" (seed 79b9ab26) diarsipkan di kanvas sebagai cadangan bila tim equran.id keberatan.
REFERENCE: kanvas https://claude.ai/artifact/GdMTHTY3dD4sNT2pHn2whx (`project/Main.dc.html` dan artboard 1–15).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
