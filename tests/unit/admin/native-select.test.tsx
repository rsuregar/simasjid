// @vitest-environment jsdom
import { createRef } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SelectNative } from '@/components/ui/native-select'

afterEach(() => {
  cleanup()
})

describe('SelectNative', () => {
  it('merender select dengan appearance-none, ruang kanan pr-10, dan chevron kustom aria-hidden', () => {
    const { container } = render(
      <SelectNative aria-label="Pilih Qari" defaultValue="05">
        <option value="05">Misyari Rasyid Al-Afasi</option>
        <option value="03">Abdurrahman As-Sudais</option>
      </SelectNative>,
    )

    const select = screen.getByRole('combobox', { name: 'Pilih Qari' })
    expect(select.className).toContain('appearance-none')
    expect(select.className).toContain('pr-10')
    expect(select.className).toContain('pl-3.5')

    const ikon = container.querySelector('svg[aria-hidden="true"]')
    expect(ikon).not.toBeNull()
    expect(ikon?.getAttribute('class')).toContain('right-3.5')
    expect(ikon?.getAttribute('class')).toContain('pointer-events-none')
  })

  it('meneruskan wrapperClassName, ref, dan event onChange ke elemen select', () => {
    const onChange = vi.fn()
    const ref = createRef<HTMLSelectElement>()

    const { container } = render(
      <SelectNative
        ref={ref}
        aria-label="Pilih kategori"
        wrapperClassName="w-auto"
        value="a"
        onChange={onChange}
      >
        <option value="a">Opsi A</option>
        <option value="b">Opsi B</option>
      </SelectNative>,
    )

    const wrapper = container.querySelector(
      '[data-slot="select-native-wrapper"]',
    )
    expect(wrapper?.className).toContain('w-auto')

    const select = screen.getByRole('combobox', { name: 'Pilih kategori' })
    expect(ref.current).toBe(select)

    fireEvent.change(select, { target: { value: 'b' } })
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})
