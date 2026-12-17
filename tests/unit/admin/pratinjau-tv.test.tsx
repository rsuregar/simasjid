// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PratinjauTv } from '#/app/admin/PratinjauTv'
import { EVENT_TV_DIPERBARUI } from '#/app/admin/tv-diperbarui'

afterEach(cleanup)

describe('PratinjauTv', () => {
  it('iframe di-remount saat event diterima', () => {
    render(<PratinjauTv src="/tv?pratinjau=1" title="Pratinjau" />)
    const awal = screen.getByTitle('Pratinjau')
    expect(awal.getAttribute('src')).toBe('/tv?pratinjau=1')
    act(() => {
      window.dispatchEvent(new CustomEvent(EVENT_TV_DIPERBARUI))
    })
    const baru = screen.getByTitle('Pratinjau')
    expect(baru).not.toBe(awal)
    expect(awal.isConnected).toBe(false)
  })

  it('listener dilepas saat unmount', () => {
    const lepas = vi.spyOn(window, 'removeEventListener')
    const { unmount } = render(<PratinjauTv src="/tv" title="P" />)
    unmount()
    expect(lepas).toHaveBeenCalledWith(
      EVENT_TV_DIPERBARUI,
      expect.any(Function),
    )
    lepas.mockRestore()
  })
})
