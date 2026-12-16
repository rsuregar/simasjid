export function amankanSel(nilai: string): string {
  let sel = /^[=+\-@\t\r]/.test(nilai) ? `'${nilai}` : nilai
  if (/[,"\r\n]/.test(sel)) sel = `"${sel.replace(/"/g, '""')}"`
  return sel
}

export function buatCsv(baris: string[][]): string {
  return '﻿' + baris.map((b) => b.map(amankanSel).join(',')).join('\r\n')
}
