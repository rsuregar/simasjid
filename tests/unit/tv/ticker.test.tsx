import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Ticker } from '#/components/tv/Ticker'
import { TEMA } from '#/lib/tv/tema'

const TEKS_PANJANG = [
  'Luruskan dan rapatkan shaf demi kesempurnaan salat berjamaah',
  'Matikan atau senyapkan ponsel saat salat berlangsung',
  'Jaga kebersihan masjid dan lingkungan sekitarnya',
].join(' | ')

describe('Ticker', () => {
  it('memecah teks menjadi butir dan merender dua salinan identik; salinan kedua disembunyikan dari pembaca layar', () => {
    render(<Ticker runningText={TEKS_PANJANG} basi={null} t={TEMA.zaitun} />)
    const trek = screen.getByTestId('tv-ticker-track')
    expect(trek.children).toHaveLength(2)
    const [a, b] = Array.from(trek.children) as HTMLElement[]
    expect(a.textContent).toBe(b.textContent)
    expect(a.textContent).toContain('Luruskan dan rapatkan shaf')
    expect(a.textContent).toContain('Jaga kebersihan masjid')
    expect(a).not.toHaveAttribute('aria-hidden')
    expect(b).toHaveAttribute('aria-hidden', 'true')
  })

  // jsdom tidak menghitung tata letak. Pengukuran di peramban sungguhan ada di
  // tests/e2e/m2.spec.ts; tes ini menjaga kelas yang mencegah bug "teks bertumpuk".
  it('trek tidak boleh menyusut, supaya dua kolom selebar isi dan salinan tidak bertumpuk', () => {
    render(<Ticker runningText={TEKS_PANJANG} basi={null} t={TEMA.zaitun} />)
    expect(screen.getByTestId('tv-ticker-track')).toHaveClass(
      'grid',
      'grid-cols-2',
      'w-max',
      'shrink-0',
    )
  })

  it('tidak merender apa pun bila tidak ada teks', () => {
    const { container } = render(
      <Ticker runningText="  " basi={null} t={TEMA.zaitun} />,
    )
    expect(container).toBeEmptyDOMElement()
  })
})
