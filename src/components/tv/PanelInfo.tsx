'use client'

import type { StatusMurottal } from '#/hooks/tv/useSuaraTv'
import type { SlidePanel } from '#/lib/tv/siklus'
import type {
  TvAgendaItem,
  TvHariBesar,
  TvPetugasJumat,
  TvQris,
  TvSiaranItem,
  TvTayanganItem,
} from '#/lib/tv/snapshot'
import { namaSuratArab } from '#/lib/tv/surat-arab'
import type { TokenTema } from '#/lib/tv/tema'
import { formatTanggalPanjang } from '#/lib/waktu/hijriah'
import { hariDiZona, jamDiZona, tanggalDiZona } from '#/lib/waktu/zona'
import type { ZonaWaktu } from '#/lib/waktu/zona'

const BULAN_PENDEK = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

const HARI_PENDEK = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

function formatTanggalPendek(tanggal: string): string {
  const [y, m, d] = tanggal.split('-').map(Number)
  if (!y || !m || !d) return tanggal
  return `${d} ${BULAN_PENDEK[m - 1] ?? ''} ${y}`
}

function formatWaktuAgenda(
  mulaiIso: string,
  selesaiIso: string | null,
  zona: ZonaWaktu,
): string {
  const mulaiMs = Date.parse(mulaiIso)
  if (Number.isNaN(mulaiMs)) return ''
  const tgl = tanggalDiZona(mulaiMs, zona)
  const [, m, d] = tgl.split('-').map(Number)
  const hari = HARI_PENDEK[hariDiZona(mulaiMs, zona)] ?? ''
  const jamMulai = jamDiZona(mulaiMs, zona).slice(0, 5)
  const selesaiMs = selesaiIso ? Date.parse(selesaiIso) : Number.NaN
  const jamSelesai = !Number.isNaN(selesaiMs)
    ? `–${jamDiZona(selesaiMs, zona).slice(0, 5)}`
    : ''
  return `${hari}, ${d} ${BULAN_PENDEK[(m ?? 1) - 1] ?? ''} · ${jamMulai}${jamSelesai}`
}

export type KontrolMurottalProps = {
  status: StatusMurottal
  bisu: boolean
  onTogglePutar: () => void
  onToggleBisu: () => void
}

export type PanelInfoProps = {
  slides?: SlidePanel[]
  activeIndex?: number
  nama: string
  alamat: string
  t: TokenTema
  zonaWaktu?: ZonaWaktu
  kontrolMurottal?: KontrolMurottalProps
}

function LabelBadge({ teks, t }: { teks: string; t: TokenTema }) {
  return (
    <span
      style={{
        display: 'inline-block',
        alignSelf: 'flex-start',
        fontSize: 16,
        lineHeight: 1,
        fontWeight: 800,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        padding: '8px 14px',
        borderRadius: 999,
        background: t.fill,
        color: t.onFill,
      }}
    >
      {teks}
    </span>
  )
}

function SlideJumat({ data, t }: { data: TvPetugasJumat; t: TokenTema }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 18,
        flex: 1,
        minHeight: 0,
      }}
    >
      <LabelBadge
        teks={`Info Jumat · ${formatTanggalPendek(data.tanggal)}`}
        t={t}
      />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '16px 24px',
        }}
      >
        <div>
          <p style={{ margin: 0, fontSize: 18, color: t.muted, fontWeight: 600 }}>
            Khatib
          </p>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: 30,
              lineHeight: 1.2,
              fontWeight: 800,
              color: t.text,
            }}
          >
            {data.khatib}
          </p>
        </div>
        <div>
          <p style={{ margin: 0, fontSize: 18, color: t.muted, fontWeight: 600 }}>
            Imam
          </p>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: 30,
              lineHeight: 1.2,
              fontWeight: 700,
              color: t.text,
            }}
          >
            {data.imam}
          </p>
        </div>
        {data.muadzin && (
          <div>
            <p
              style={{ margin: 0, fontSize: 18, color: t.muted, fontWeight: 600 }}
            >
              Muadzin
            </p>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: 24,
                lineHeight: 1.25,
                fontWeight: 600,
                color: t.text,
              }}
            >
              {data.muadzin}
            </p>
          </div>
        )}
      </div>
      {data.tema && (
        <div
          style={{
            paddingTop: 14,
            borderTop: `1px solid ${t.border}`,
          }}
        >
          <p style={{ margin: 0, fontSize: 17, color: t.muted, fontWeight: 600 }}>
            Tema Khutbah
          </p>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: 24,
              lineHeight: 1.3,
              fontWeight: 700,
              color: t.accent,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {data.tema}
          </p>
        </div>
      )}
    </div>
  )
}

function SlideTeks({ data, t }: { data: TvTayanganItem; t: TokenTema }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        flex: 1,
        minHeight: 0,
      }}
    >
      <LabelBadge teks="Info Masjid" t={t} />
      <h2
        style={{
          margin: 0,
          fontSize: 34,
          lineHeight: 1.2,
          fontWeight: 800,
          color: t.text,
        }}
      >
        {data.judul}
      </h2>
      {data.isi && (
        <p
          style={{
            margin: 0,
            fontSize: 24,
            lineHeight: 1.45,
            color: t.muted,
            display: '-webkit-box',
            WebkitLineClamp: 6,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {data.isi}
        </p>
      )}
    </div>
  )
}

function SlidePoster({ data, t }: { data: TvTayanganItem; t: TokenTema }) {
  const rentang = data.selesaiTanggal
    ? `${formatTanggalPendek(data.mulaiTanggal)} – ${formatTanggalPendek(data.selesaiTanggal)}`
    : `Mulai ${formatTanggalPendek(data.mulaiTanggal)}`

  return (
    <div
      style={{
        display: 'flex',
        gap: 24,
        alignItems: 'center',
        flex: 1,
        minHeight: 0,
      }}
    >
      {data.gambarUrl && (
        <div
          style={{
            width: 260,
            height: 325,
            maxHeight: '100%',
            flexShrink: 0,
            borderRadius: 16,
            overflow: 'hidden',
            background: 'rgba(0,0,0,0.22)',
            border: `1px solid ${t.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={data.gambarUrl}
            alt={data.judul}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
            }}
          />
        </div>
      )}
      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <LabelBadge teks="Poster Kegiatan" t={t} />
        <h2
          style={{
            margin: 0,
            fontSize: 28,
            lineHeight: 1.2,
            fontWeight: 800,
            color: t.text,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {data.judul}
        </h2>
        {data.isi && (
          <p
            style={{
              margin: 0,
              fontSize: 20,
              lineHeight: 1.4,
              color: t.muted,
              display: '-webkit-box',
              WebkitLineClamp: 4,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {data.isi}
          </p>
        )}
        <p
          style={{
            margin: '4px 0 0',
            fontSize: 18,
            fontWeight: 600,
            color: t.accent,
          }}
        >
          {rentang}
        </p>
      </div>
    </div>
  )
}

function SlideAyatDoa({ data, t }: { data: TvTayanganItem; t: TokenTema }) {
  const arabPanjang = (data.teksArab?.length ?? 0) > 150
  const terjemahPanjang = (data.terjemahan?.length ?? 0) > 180

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 10,
        flex: 1,
        minHeight: 0,
      }}
    >
      <LabelBadge
        teks={data.jenis === 'ayat' ? 'Ayat Pilihan' : 'Doa Harian'}
        t={t}
      />
      {data.teksArab && (
        <p
          lang="ar"
          dir="rtl"
          style={{
            margin: 0,
            fontFamily: "'Amiri', serif",
            fontSize: arabPanjang ? 25 : 31,
            lineHeight: 1.55,
            textAlign: 'right',
            color: t.text,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {data.teksArab}
        </p>
      )}
      {data.terjemahan && (
        <p
          style={{
            margin: 0,
            fontSize: terjemahPanjang ? 18 : 20,
            lineHeight: 1.38,
            color: t.muted,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {data.terjemahan}
        </p>
      )}
      <p
        style={{
          margin: 0,
          fontSize: 19,
          fontWeight: 700,
          color: t.accent,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {data.rujukan || data.judul}
      </p>
    </div>
  )
}

function SlideAgenda({
  items,
  zona,
  t,
}: {
  items: TvAgendaItem[]
  zona: ZonaWaktu
  t: TokenTema
}) {
  const daftar = items.slice(0, 4)

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        flex: 1,
        minHeight: 0,
      }}
    >
      <LabelBadge teks="Agenda Masjid (7 Hari)" t={t} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {daftar.map((item) => {
          const detail = [item.pemateri, item.tempat]
            .filter(Boolean)
            .join(' · ')
          return (
            <div
              key={`${item.id}-${item.mulai}`}
              style={{
                paddingBottom: 10,
                borderBottom: `1px solid ${t.border}`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  gap: 12,
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: 22,
                    fontWeight: 700,
                    color: t.text,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {item.judul}
                </p>
                <span
                  style={{
                    fontSize: 17,
                    fontWeight: 600,
                    color: t.accent,
                    flexShrink: 0,
                  }}
                >
                  {formatWaktuAgenda(item.mulai, item.selesai, zona)}
                </span>
              </div>
              {detail && (
                <p
                  style={{
                    margin: '2px 0 0',
                    fontSize: 17,
                    color: t.muted,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {detail}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function SlideQris({ data, t }: { data: TvQris; t: TokenTema }) {
  return (
    <div
      style={{
        display: 'flex',
        gap: 24,
        alignItems: 'center',
        flex: 1,
        minHeight: 0,
      }}
    >
      <div
        style={{
          width: 380,
          height: 380,
          flexShrink: 0,
          padding: 16,
          boxSizing: 'border-box',
          borderRadius: 20,
          background: '#FFFFFF',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={data.url}
          alt="Kode QRIS"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
          }}
        />
      </div>
      <div
        style={{
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <LabelBadge teks="INFAQ LEWAT QRIS" t={t} />
        <p
          style={{
            margin: 0,
            fontSize: 26,
            lineHeight: 1.25,
            fontWeight: 800,
            color: t.text,
          }}
        >
          {data.penerima}
        </p>
        {data.ajakan && (
          <p
            style={{
              margin: 0,
              fontSize: 20,
              lineHeight: 1.4,
              color: t.muted,
              display: '-webkit-box',
              WebkitLineClamp: 5,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {data.ajakan}
          </p>
        )}
      </div>
    </div>
  )
}

function SlideHariBesar({ data, t }: { data: TvHariBesar; t: TokenTema }) {
  return (
    <div
      data-testid="slide-hari-besar"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 12,
        flex: 1,
        minHeight: 0,
      }}
    >
      <LabelBadge teks="Hari Besar Islam" t={t} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <p
          lang="ar"
          dir="rtl"
          style={{
            margin: 0,
            fontFamily: "'Amiri', serif",
            fontSize: 34,
            lineHeight: 1.45,
            textAlign: 'right',
            color: t.accent,
          }}
        >
          {data.arab}
        </p>
        <h2
          style={{
            margin: 0,
            fontSize: 34,
            lineHeight: 1.15,
            fontWeight: 800,
            color: t.text,
          }}
        >
          {data.nama}
        </h2>
        <p
          style={{
            margin: 0,
            fontSize: 20,
            fontWeight: 600,
            color: t.muted,
          }}
        >
          {data.tanggalHijriah} · {formatTanggalPanjang(data.tanggalMasehi)}
        </p>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 14,
          paddingTop: 10,
          borderTop: `1px solid ${t.border}`,
        }}
      >
        <span
          style={{
            fontSize: 64,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: '-0.03em',
            color: t.accent,
          }}
        >
          {data.hariLagi}
        </span>
        <span
          style={{
            fontSize: 26,
            fontWeight: 600,
            color: t.text,
          }}
        >
          hari lagi
        </span>
      </div>
      <p
        style={{
          margin: 0,
          fontSize: 16,
          lineHeight: 1.35,
          color: t.muted,
        }}
      >
        Perkiraan. Tanggal pasti mengikuti ketetapan pemerintah.
      </p>
    </div>
  )
}

function SlideMurottal({
  data,
  zona,
  t,
  kontrol,
}: {
  data: TvSiaranItem
  zona: ZonaWaktu
  t: TokenTema
  kontrol?: KontrolMurottalProps
}) {
  const selesaiMs = Date.parse(data.selesai)
  const selesaiJam = !Number.isNaN(selesaiMs)
    ? jamDiZona(selesaiMs, zona).slice(0, 5)
    : ''
  const suratLatin = data.suratNama || data.judul
  const suratArab = namaSuratArab(data.suratNomor)
  const qari = data.qariNama || data.qari
  const sedangPutar = kontrol?.status === 'memutar'
  const statusTeks = !kontrol
    ? 'Audio: equran.id'
    : kontrol.status === 'memutar'
      ? 'Sedang diputar · OK jeda'
      : kontrol.status === 'terblokir'
        ? 'Tekan OK untuk putar'
        : 'Dijeda · Tekan OK lanjut'

  return (
    <div
      data-testid="slide-murottal"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 14,
        flex: 1,
        minHeight: 0,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 16,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            padding: '8px 14px',
            borderRadius: 999,
            background: t.fill,
            color: t.onFill,
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
          >
            <rect x="2" y="6" width="2.5" height="8" rx="1" />
            <rect x="6.75" y="2" width="2.5" height="12" rx="1" />
            <rect x="11.5" y="4" width="2.5" height="10" rx="1" />
          </svg>
          MUROTTAL
        </span>
        {selesaiJam && (
          <span
            style={{
              fontSize: 18,
              fontWeight: 600,
              color: t.muted,
            }}
          >
            sampai {selesaiJam}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {suratArab && (
          <p
            lang="ar"
            dir="rtl"
            style={{
              margin: 0,
              fontFamily: "'Amiri', serif",
              fontSize: 48,
              lineHeight: 1.45,
              textAlign: 'right',
              color: t.accent,
            }}
          >
            {suratArab}
          </p>
        )}
        <h2
          style={{
            margin: 0,
            fontSize: 36,
            lineHeight: 1.18,
            fontWeight: 800,
            color: t.text,
          }}
        >
          {suratLatin}
        </h2>
        {qari && (
          <p
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 600,
              color: t.muted,
            }}
          >
            {qari}
          </p>
        )}
      </div>

      <div
        style={{
          paddingTop: 12,
          borderTop: `1px solid ${t.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        {kontrol ? (
          <div
            data-testid="murottal-toolbar"
            style={{ display: 'flex', alignItems: 'center', gap: 10 }}
          >
            <button
              type="button"
              data-testid="tombol-murottal-putar"
              onClick={kontrol.onTogglePutar}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 16px',
                borderRadius: 999,
                border: `1px solid ${t.border}`,
                background: sedangPutar ? t.cell : t.fill,
                color: sedangPutar ? t.text : t.onFill,
                fontSize: 16,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {sedangPutar ? (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <rect x="2" y="2" width="3.5" height="10" rx="1" />
                  <rect x="8.5" y="2" width="3.5" height="10" rx="1" />
                </svg>
              ) : (
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M3 2.2v9.6a.6.6 0 0 0 .9.5l8-4.8a.6.6 0 0 0 0-1l-8-4.8a.6.6 0 0 0-.9.5z" />
                </svg>
              )}
              <span>{sedangPutar ? 'Jeda' : 'Putar'}</span>
            </button>
            <button
              type="button"
              data-testid="tombol-murottal-bisu"
              onClick={kontrol.onToggleBisu}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '8px 14px',
                borderRadius: 999,
                border: `1px solid ${t.border}`,
                background: kontrol.bisu ? t.fill : t.cell,
                color: kontrol.bisu ? t.onFill : t.text,
                fontSize: 16,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <span>{kontrol.bisu ? 'Suarakan' : 'Bisukan'}</span>
            </button>
          </div>
        ) : (
          <span
            style={{
              fontSize: 17,
              fontWeight: 600,
              color: t.muted,
            }}
          >
            Audio: equran.id
          </span>
        )}
        <span
          style={{
            fontSize: 16,
            fontWeight: 600,
            color: kontrol?.status === 'terblokir' ? t.accent : t.muted,
          }}
        >
          {kontrol ? statusTeks : ''}
        </span>
      </div>
    </div>
  )
}

export function PanelInfo({
  slides = [],
  activeIndex = 0,
  nama,
  alamat,
  t,
  zonaWaktu = 'Asia/Makassar',
  kontrolMurottal,
}: PanelInfoProps) {
  if (slides.length === 0) {
    return (
      <aside
        data-testid="panel-info"
        style={{
          position: 'relative',
          width: 700,
          flexShrink: 0,
          boxSizing: 'border-box',
          borderRadius: 28,
          background: t.panel,
          border: `1px solid ${t.border}`,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            flex: 1,
            boxSizing: 'border-box',
            padding: '34px 40px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div
            style={{
              paddingBottom: 18,
              borderBottom: `1px solid ${t.border}`,
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 36,
                lineHeight: 1.18,
                fontWeight: 800,
                letterSpacing: '-0.01em',
              }}
            >
              {nama}
            </p>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: 22,
                lineHeight: 1.35,
                color: t.muted,
              }}
            >
              {alamat}
            </p>
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <p
              lang="ar"
              dir="rtl"
              style={{
                margin: 0,
                fontFamily: "'Amiri', serif",
                fontSize: 36,
                lineHeight: 1.65,
                textAlign: 'right',
              }}
            >
              يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا نُودِيَ لِلصَّلَاةِ مِنْ يَوْمِ الْجُمُعَةِ فَاسْعَوْا إِلَىٰ ذِكْرِ
              اللَّهِ وَذَرُوا الْبَيْعَ ۚ ذَٰلِكُمْ خَيْرٌ لَكُمْ إِنْ كُنْتُمْ تَعْلَمُونَ
            </p>
            <p
              style={{
                margin: 0,
                fontSize: 22,
                lineHeight: 1.4,
                color: t.muted,
              }}
            >
              “Wahai orang-orang yang beriman, apabila (seruan) untuk
              melaksanakan salat pada hari Jumat telah dikumandangkan, segeralah
              mengingat Allah dan tinggalkanlah jual beli. Yang demikian itu
              lebih baik bagimu jika kamu mengetahui.”
            </p>
            <p
              style={{
                margin: 0,
                fontSize: 22,
                fontWeight: 700,
                color: t.accent,
              }}
            >
              QS Al-Jumu&apos;ah 62:9
            </p>
          </div>
        </div>
      </aside>
    )
  }

  const indeksAktif =
    ((activeIndex % slides.length) + slides.length) % slides.length

  return (
    <aside
      data-testid="panel-info"
      style={{
        position: 'relative',
        width: 700,
        flexShrink: 0,
        boxSizing: 'border-box',
        borderRadius: 28,
        background: t.panel,
        border: `1px solid ${t.border}`,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          flex: 1,
          minHeight: 0,
          boxSizing: 'border-box',
          padding: '28px 36px 22px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <div style={{ position: 'relative', flex: 1, minHeight: 0 }}>
          {slides.map((s, i) => {
            const aktif = i === indeksAktif
            return (
              <div
                key={s.id}
                aria-hidden={!aktif}
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  opacity: aktif ? 1 : 0,
                  pointerEvents: aktif ? 'auto' : 'none',
                  transition: 'opacity 600ms ease-in-out',
                }}
              >
                {s.jenis === 'jumat' ? (
                  <SlideJumat data={s.data} t={t} />
                ) : s.jenis === 'agenda' ? (
                  <SlideAgenda items={s.items} zona={zonaWaktu} t={t} />
                ) : s.jenis === 'qris' ? (
                  <SlideQris data={s.data} t={t} />
                ) : s.jenis === 'haribesar' ? (
                  <SlideHariBesar data={s.data} t={t} />
                ) : s.jenis === 'murottal' ? (
                  <SlideMurottal
                    data={s.data}
                    zona={zonaWaktu}
                    t={t}
                    kontrol={kontrolMurottal}
                  />
                ) : s.data.jenis === 'poster' ? (
                  <SlidePoster data={s.data} t={t} />
                ) : s.data.jenis === 'ayat' || s.data.jenis === 'doa' ? (
                  <SlideAyatDoa data={s.data} t={t} />
                ) : (
                  <SlideTeks data={s.data} t={t} />
                )}
              </div>
            )
          })}
        </div>

        {slides.length > 1 && (
          <div
            data-testid="panel-info-dots"
            aria-hidden="true"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexShrink: 0,
            }}
          >
            {slides.map((s, i) => {
              const isActive = i === indeksAktif
              return (
                <span
                  key={s.id}
                  style={{
                    width: isActive ? 44 : 10,
                    height: 10,
                    borderRadius: 999,
                    background: isActive ? t.accentSolid : t.track,
                    transition:
                      'width 320ms ease, background-color 320ms ease',
                  }}
                />
              )
            })}
          </div>
        )}
      </div>
    </aside>
  )
}
