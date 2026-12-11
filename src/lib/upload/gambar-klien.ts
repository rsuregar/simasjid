'use client'

import type { KategoriUpload } from './server'

const KUALITAS_WEBP = [0.88, 0.78, 0.68, 0.56, 0.45] as const

async function muatGambar(
  file: Blob,
): Promise<{ gambar: HTMLImageElement; bersihkan: () => void }> {
  const url = URL.createObjectURL(file)
  try {
    const gambar = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Gagal membaca berkas gambar'))
      img.src = url
    })
    return {
      gambar,
      bersihkan: () => URL.revokeObjectURL(url),
    }
  } catch (err) {
    URL.revokeObjectURL(url)
    throw err
  }
}

function kanvasKeBlob(
  canvas: HTMLCanvasElement,
  kualitas: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Gagal mengonversi gambar ke WebP'))
          return
        }
        resolve(blob)
      },
      'image/webp',
      kualitas,
    )
  })
}

export async function bacaDimensiGambar(
  file: File,
): Promise<{ lebar: number; tinggi: number }> {
  const { gambar, bersihkan } = await muatGambar(file)
  try {
    return {
      lebar: gambar.naturalWidth || gambar.width,
      tinggi: gambar.naturalHeight || gambar.height,
    }
  } finally {
    bersihkan()
  }
}

export async function kompresGambarKeWebp(
  file: File,
  maxSisi = 1920,
  maxByte = 1024 * 1024,
): Promise<{ blob: Blob; lebar: number; tinggi: number }> {
  const { gambar, bersihkan } = await muatGambar(file)
  try {
    const asliLebar = gambar.naturalWidth || gambar.width
    const asliTinggi = gambar.naturalHeight || gambar.height
    const sisiTerpanjang = Math.max(asliLebar, asliTinggi)
    const skala = sisiTerpanjang > maxSisi ? maxSisi / sisiTerpanjang : 1
    const lebar = Math.max(1, Math.round(asliLebar * skala))
    const tinggi = Math.max(1, Math.round(asliTinggi * skala))

    const canvas = document.createElement('canvas')
    canvas.width = lebar
    canvas.height = tinggi
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Gagal menyiapkan kanvas kompresi gambar')
    }
    ctx.drawImage(gambar, 0, 0, lebar, tinggi)

    let blobTerakhir: Blob | null = null
    for (const kualitas of KUALITAS_WEBP) {
      blobTerakhir = await kanvasKeBlob(canvas, kualitas)
      if (blobTerakhir.size <= maxByte) {
        return { blob: blobTerakhir, lebar, tinggi }
      }
    }

    if (!blobTerakhir) {
      throw new Error('Gagal mengompresi gambar ke WebP')
    }
    return { blob: blobTerakhir, lebar, tinggi }
  } finally {
    bersihkan()
  }
}

export async function unggahGambar(
  fileOrBlob: Blob,
  kategori: KategoriUpload,
  namaFile = 'gambar.webp',
): Promise<string> {
  const formData = new FormData()
  formData.append('kategori', kategori)
  formData.append('file', fileOrBlob, namaFile)

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  })

  let data: { ok?: boolean; url?: string; error?: string } = {}
  try {
    data = (await res.json()) as typeof data
  } catch {
    data = {}
  }

  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Gagal mengunggah gambar')
  }

  return data.url
}
