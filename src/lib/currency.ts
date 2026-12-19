function formatAbsAmount(amount: number): string {
  return Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

/** Formats a numeric amount as USD (`$x,xxx.xx`, `-$x,xxx.xx`, or `+$x,xxx.xx` when `signed`). */
export function formatCurrency(amount: number, options?: { signed?: boolean }): string {
  const formatted = formatAbsAmount(amount)
  if (formatted === '0.00') return '$0.00'
  const sign = amount < 0 ? '-' : options?.signed ? '+' : ''
  return `${sign}$${formatted}`
}

/** Formats a numeric amount as `x,xxx.xx` (or `-x,xxx.xx`) for an input with a `$` adornment. */
export function formatCurrencyInput(amount: number): string {
  const formatted = formatAbsAmount(amount)
  if (formatted === '0.00') return '0.00'
  return amount < 0 ? `-${formatted}` : formatted
}

/** Parses user-entered currency text (allowing `$` and commas), returning `null` if blank or invalid. */
export function parseCurrencyInput(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/,/g, '')
    .replace(/^([+-]?)\s*\$\s*/, '$1')
    .replace(/^\$\s*([+-]?)/, '$1')
    .trim()
  if (cleaned === '') return null
  const num = Number(cleaned)
  return Number.isFinite(num) ? num : null
}
