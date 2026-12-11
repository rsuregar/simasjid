import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { hapusItem, pindahItem } from '#/lib/admin/playlist-form'
import type { ItemPlaylist } from '#/lib/siaran/playlist'
import { DaftarPlaylist } from '../../../src/app/admin/siaran/DaftarPlaylist'

const SURAT: ItemPlaylist[] = [
  { suratNomor: 18, suratNama: 'Al-Kahfi' },
  { suratNomor: 36, suratNama: 'Yasin' },
  { suratNomor: 67, suratNama: 'Al-Mulk' },
]

/** Pemilik state seperti SiaranClient: daftar berubah, komponen digambar ulang. */
function Pembungkus({ awal }: { awal: ItemPlaylist[] }) {
  const [items, setItems] = useState(awal)
  return (
    <DaftarPlaylist
      id="siaran-daftar"
      items={items}
      jenis="murottal"
      onPindah={(i, arah) => setItems((d) => pindahItem(d, i, arah))}
      onHapus={(i) => setItems((d) => hapusItem(d, i))}
    />
  )
}

function tombol(nama: string) {
  return screen.getByRole('button', { name: nama })
}

describe('DaftarPlaylist', () => {
  it('daftar punya semantik list, bisa difokuskan dari tautan galat, dan bernomor urut', () => {
    render(<Pembungkus awal={SURAT} />)
    const daftar = screen.getByRole('list', { name: 'Daftar surat playlist' })
    expect(daftar).toHaveAttribute('id', 'siaran-daftar')
    expect(daftar).toHaveAttribute('tabindex', '-1')
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('menurunkan item: fokus tetap pada tombol turun item yang sama di posisi barunya', () => {
    render(<Pembungkus awal={SURAT} />)
    fireEvent.click(tombol('Turunkan Al-Kahfi'))
    expect(tombol('Turunkan Al-Kahfi')).toHaveFocus()
    const nama = screen
      .getAllByRole('listitem')
      .map((li) => li.textContent ?? '')
    expect(nama[1]).toContain('Al-Kahfi')
  })

  it('item sampai ke ujung bawah: fokus pindah ke tombol naik (tombol turun jadi nonaktif)', () => {
    render(<Pembungkus awal={SURAT.slice(0, 2)} />)
    fireEvent.click(tombol('Turunkan Al-Kahfi'))
    expect(tombol('Turunkan Al-Kahfi')).toBeDisabled()
    expect(tombol('Naikkan Al-Kahfi')).toHaveFocus()
  })

  it('item sampai ke ujung atas: fokus pindah ke tombol turun', () => {
    render(<Pembungkus awal={SURAT} />)
    fireEvent.click(tombol('Naikkan Yasin'))
    expect(tombol('Naikkan Yasin')).toBeDisabled()
    expect(tombol('Turunkan Yasin')).toHaveFocus()
  })

  it('menaikkan item di tengah: fokus tetap pada tombol naik item itu', () => {
    render(
      <Pembungkus
        awal={[...SURAT, { suratNomor: 55, suratNama: 'Ar-Rahman' }]}
      />,
    )
    fireEvent.click(tombol('Naikkan Al-Mulk'))
    expect(tombol('Naikkan Al-Mulk')).toHaveFocus()
  })

  it('menghapus item: fokus ke tombol hapus item yang menggantikan posisinya', () => {
    render(<Pembungkus awal={SURAT} />)
    fireEvent.click(tombol('Hapus Al-Kahfi dari playlist'))
    expect(tombol('Hapus Yasin dari playlist')).toHaveFocus()
  })

  it('menghapus item terakhir: fokus ke tombol hapus item sebelumnya', () => {
    render(<Pembungkus awal={SURAT} />)
    fireEvent.click(tombol('Hapus Al-Mulk dari playlist'))
    expect(tombol('Hapus Yasin dari playlist')).toHaveFocus()
  })

  it('menghapus satu-satunya item tidak melempar galat (pemilik yang mengatur fokus)', () => {
    render(<Pembungkus awal={SURAT.slice(0, 1)} />)
    fireEvent.click(tombol('Hapus Al-Kahfi dari playlist'))
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
  })
})
