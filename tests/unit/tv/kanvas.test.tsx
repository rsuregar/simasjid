// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { TvKanvas } from '#/components/tv/TvKanvas'
import { TEMA } from '#/lib/tv/tema'

afterEach(() => {
  cleanup()
})

describe('TvKanvas', () => {
  it('menskalakan kanvas memakai CSS zoom (bukan transform scale) agar font tetap tajam', () => {
    const innerWidthAsli = window.innerWidth
    const innerHeightAsli = window.innerHeight
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      value: 960,
    })
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      value: 540,
    })

    try {
      render(
        <TvKanvas tema={TEMA.zaitun} nowMs={0}>
          <div>Uji TV</div>
        </TvKanvas>,
      )

      const kanvas = screen.getByTestId('tv-kanvas')
      expect(kanvas.style.zoom).toBe('0.5')
      expect(kanvas.style.transform).not.toContain('scale(')
      expect(kanvas.parentElement?.className).toContain('bg-tv-bg')
      expect(kanvas.parentElement?.style.getPropertyValue('--tv-bg')).toBe(
        TEMA.zaitun.bg,
      )
    } finally {
      Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        value: innerWidthAsli,
      })
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        value: innerHeightAsli,
      })
    }
  })

  it('menggeser kanvas dengan translate anti burn-in tanpa scale()', () => {
    render(
      <TvKanvas tema={TEMA.zaitun} nowMs={600_000}>
        <div>Uji Geser</div>
      </TvKanvas>,
    )

    const kanvas = screen.getByTestId('tv-kanvas')
    expect(kanvas.style.transform).toBe('translate(3px)')
    expect(kanvas.style.transform).not.toContain('scale(')
  })
})
