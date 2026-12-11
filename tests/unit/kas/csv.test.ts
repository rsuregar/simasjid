import { describe, expect, it } from 'vitest'
import { amankanSel, buatCsv } from '#/lib/kas/csv'

describe('csv kas', () => {
  it('menetralkan awalan rumus', () => {
    expect(amankanSel('=1+1')).toBe("'=1+1")
    expect(amankanSel('@x')).toBe("'@x")
    expect(amankanSel('-5')).toBe("'-5")
    expect(amankanSel('+1')).toBe("'+1")
    expect(amankanSel('\tx')).toBe("'\tx")
    expect(amankanSel('aman')).toBe('aman')
  })
  it('mengutip koma, kutip ganda, dan baris baru', () => {
    expect(amankanSel('a,b')).toBe('"a,b"')
    expect(amankanSel('a"b')).toBe('"a""b"')
    expect(amankanSel('a\nb')).toBe('"a\nb"')
    expect(amankanSel('=a,b')).toBe('"\'=a,b"')
  })
  it('buatCsv memakai BOM dan CRLF', () => {
    const csv = buatCsv([
      ['a', 'b'],
      ['=c', 'd,e'],
    ])
    expect(csv.startsWith('﻿')).toBe(true)
    expect(csv.slice(1)).toBe('a,b\r\n\'=c,"d,e"')
  })
})
