'use client'

import { Trash2, UserPlus, Users } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { ItemPengurusMasjid, PeranPengurusMasjid } from '#/lib/admin/pengurus'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  hapusAksesPengurusMasjidAction,
  tambahPengurusMasjidAction,
} from '../actions-masjid'

const OPSI_PERAN: ReadonlyArray<{
  nilai: PeranPengurusMasjid
  label: string
  ket: string
}> = [
  {
    nilai: 'admin',
    label: 'Admin Masjid',
    ket: 'Kelola seluruh pengaturan, jadwal, konten, dan kas masjid ini.',
  },
  {
    nilai: 'editor',
    label: 'Editor Konten',
    ket: 'Kelola petugas Jumat, agenda, tayangan, siaran, pengumuman, dan Remote TV.',
  },
  {
    nilai: 'bendahara',
    label: 'Bendahara',
    ket: 'Catat kas masjid, ekspor CSV, dan kelola QRIS.',
  },
]

const LABEL_PERAN: Record<string, string> = {
  owner: 'Owner',
  admin: 'Admin',
  editor: 'Editor',
  bendahara: 'Bendahara',
}

export function PengurusMasjidCard({
  namaMasjid,
  pengurusAwal,
  userIdAktif,
}: {
  namaMasjid: string
  pengurusAwal: ItemPengurusMasjid[]
  userIdAktif: string
}) {
  const router = useRouter()
  const [nama, setNama] = useState('')
  const [email, setEmail] = useState('')
  const [kataSandi, setKataSandi] = useState('')
  const [peranDipilih, setPeranDipilih] = useState<PeranPengurusMasjid[]>([
    'admin',
  ])
  const [sedangKirim, setSedangKirim] = useState(false)
  const [sedangHapusId, setSedangHapusId] = useState<string | null>(null)
  const [pesan, setPesan] = useState<{
    jenis: 'ok' | 'galat'
    teks: string
  } | null>(null)

  function togglePeran(nilai: PeranPengurusMasjid) {
    setPeranDipilih((prev) =>
      prev.includes(nilai)
        ? prev.filter((p) => p !== nilai)
        : [...prev, nilai],
    )
  }

  async function submitTambah(e: React.FormEvent) {
    e.preventDefault()
    setSedangKirim(true)
    setPesan(null)
    try {
      const res = await tambahPengurusMasjidAction({
        nama,
        email,
        kataSandi,
        peran: peranDipilih,
      })
      if (!res.ok) {
        setPesan({ jenis: 'galat', teks: res.error })
        return
      }
      setNama('')
      setEmail('')
      setKataSandi('')
      setPeranDipilih(['admin'])
      setPesan({
        jenis: 'ok',
        teks: res.akunBaru
          ? 'Akun pengurus baru berhasil dibuat dan ditugaskan ke masjid ini.'
          : 'Pengguna berhasil ditugaskan ke masjid ini.',
      })
      router.refresh()
    } finally {
      setSedangKirim(false)
    }
  }

  async function cabutAkses(userId: string, namaPengurus: string) {
    setSedangHapusId(userId)
    setPesan(null)
    try {
      const res = await hapusAksesPengurusMasjidAction(userId)
      if (!res.ok) {
        setPesan({ jenis: 'galat', teks: res.error })
        return
      }
      setPesan({
        jenis: 'ok',
        teks: `Akses ${namaPengurus} pada masjid ini telah dicabut.`,
      })
      router.refresh()
    } finally {
      setSedangHapusId(null)
    }
  }

  return (
    <Card id="pengurus-masjid" className="scroll-mt-20">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Users className="size-5 text-primary" aria-hidden="true" />
          <CardTitle className="font-serif text-xl">
            Pengurus {namaMasjid}
          </CardTitle>
        </div>
        <CardDescription>
          Admin, editor, dan bendahara yang ditambahkan di sini hanya memiliki
          akses pada masjid ini.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {pesan && (
          <div
            role="status"
            aria-live="polite"
            className={
              pesan.jenis === 'ok'
                ? 'rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900'
                : 'rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive'
            }
          >
            {pesan.teks}
          </div>
        )}

        <div className="space-y-2.5">
          <h3 className="text-sm font-semibold text-foreground">
            Daftar pengurus aktif ({pengurusAwal.length})
          </h3>
          {pengurusAwal.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada pengurus tercatat.
            </p>
          ) : (
            <div className="divide-y divide-border rounded-xl border border-border">
              {pengurusAwal.map((p) => (
                <div
                  key={p.userId}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">
                      {p.nama}{' '}
                      {p.userId === userIdAktif && (
                        <span className="text-xs text-muted-foreground">
                          (Anda)
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {p.email}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {p.peran.map((r) => (
                      <Badge
                        key={r}
                        variant={r === 'owner' ? 'default' : 'secondary'}
                      >
                        {LABEL_PERAN[r] ?? r}
                      </Badge>
                    ))}
                    {!p.adalahOwner && p.userId !== userIdAktif && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-10 text-destructive hover:bg-destructive/10"
                        disabled={sedangHapusId === p.userId}
                        onClick={() => void cabutAkses(p.userId, p.nama)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        <span>Cabut</span>
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={submitTambah}
          className="space-y-4 rounded-xl border border-border bg-muted/30 p-4"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <UserPlus className="size-4 text-primary" aria-hidden="true" />
            <span>Tambah admin / pengurus untuk masjid ini</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="pengurus-nama">Nama lengkap</Label>
              <Input
                id="pengurus-nama"
                required
                placeholder="Bpk. Ahmad"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="min-h-11 bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pengurus-email">Email</Label>
              <Input
                id="pengurus-email"
                type="email"
                required
                placeholder="admin2@masjid.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-11 bg-background"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pengurus-sandi">
                Kata sandi (min. 10 karakter)
              </Label>
              <Input
                id="pengurus-sandi"
                type="password"
                required
                minLength={10}
                placeholder="Minimal 10 karakter"
                value={kataSandi}
                onChange={(e) => setKataSandi(e.target.value)}
                className="min-h-11 bg-background"
              />
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">
              Peran di {namaMasjid}
            </legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {OPSI_PERAN.map((opsi) => {
                const aktif = peranDipilih.includes(opsi.nilai)
                return (
                  <label
                    key={opsi.nilai}
                    className={
                      aktif
                        ? 'flex cursor-pointer items-start gap-2.5 rounded-lg border border-primary bg-accent/60 p-3 text-sm'
                        : 'flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-background p-3 text-sm hover:bg-muted/50'
                    }
                  >
                    <input
                      type="checkbox"
                      checked={aktif}
                      onChange={() => togglePeran(opsi.nilai)}
                      className="mt-0.5 size-4 accent-primary"
                    />
                    <span>
                      <span className="block font-semibold text-foreground">
                        {opsi.label}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {opsi.ket}
                      </span>
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <Button type="submit" className="min-h-11" disabled={sedangKirim}>
            {sedangKirim ? 'Menyimpan…' : 'Tambah pengurus'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
