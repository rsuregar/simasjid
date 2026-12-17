import type { HasilSegarkanLayar } from '#/lib/remote/segarkan-layar'

function daftarNama(
  perangkat: HasilSegarkanLayar['perangkat'],
  status: 'dikirim' | 'sudah_menunggu',
): string {
  return perangkat
    .filter((p) => p.status === status)
    .map((p) => p.nama)
    .join(', ')
}

/** Kalimat ringkasan hasil tombol "Perbarui layar TV sekarang". */
export function ringkasHasilPerbarui(hasil: HasilSegarkanLayar): string {
  const bagian: string[] = []
  const namaDikirim = daftarNama(hasil.perangkat, 'dikirim')

  if (hasil.hintAktif) {
    if (hasil.dikirim > 0) {
      bagian.push(
        `Perubahan akan tampil dalam ±5 detik. TV Android (${namaDikirim}) juga diminta memuat ulang penuh dalam ±15 detik.`,
      )
    } else {
      bagian.push('Perubahan akan tampil di semua layar TV dalam ±5 detik.')
    }
  } else if (hasil.dikirim > 0) {
    bagian.push(
      `Perintah muat ulang dikirim ke ${hasil.dikirim} TV (${namaDikirim}). TV memperbarui dalam ±15 detik.`,
    )
  } else if (hasil.totalPerangkat === 0) {
    bagian.push(
      'Belum ada TV Android yang dipasangkan. Layar TV di browser memperbarui otomatis tiap 60 detik; tekan F5/muat ulang di TV untuk segera.',
    )
  } else {
    bagian.push('Layar TV di browser memperbarui otomatis tiap 60 detik.')
  }

  if (hasil.sudahMenunggu > 0) {
    bagian.push(
      `Perintah sebelumnya masih menunggu TV ${daftarNama(hasil.perangkat, 'sudah_menunggu')} (TV mungkin sedang mati; perintah berlaku 15 menit).`,
    )
  }
  return bagian.join(' ')
}
