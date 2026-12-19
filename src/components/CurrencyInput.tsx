import type { FocusEventHandler, KeyboardEventHandler } from 'react'
import { formatCurrencyInput, parseCurrencyInput } from '../lib/currency'

interface CurrencyInputProps {
  value: string
  onChange: (value: string) => void
  onKeyDown?: KeyboardEventHandler<HTMLInputElement>
  onBlur?: FocusEventHandler<HTMLInputElement>
  formatOnBlur?: boolean
  placeholder?: string
  wrapperClassName?: string
  inputClassName?: string
}

/**
 * Decimal text input with a `$` prefix adornment, select-all on focus,
 * and optional `x,xxx.xx` reformatting on blur.
 */
export default function CurrencyInput({
  value,
  onChange,
  onKeyDown,
  onBlur,
  formatOnBlur = true,
  placeholder,
  wrapperClassName = '',
  inputClassName = '',
}: CurrencyInputProps) {
  const handleBlur: FocusEventHandler<HTMLInputElement> = (e) => {
    if (formatOnBlur) {
      const parsed = parseCurrencyInput(value)
      if (parsed !== null) {
        onChange(formatCurrencyInput(parsed))
      }
    }
    onBlur?.(e)
  }

  return (
    <div className={`relative ${wrapperClassName}`}>
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 pointer-events-none">
        $
      </span>
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={(e) => e.target.select()}
        onKeyDown={onKeyDown}
        onBlur={handleBlur}
        placeholder={placeholder}
        className={`pl-7 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-indigo-400 ${inputClassName}`}
      />
    </div>
  )
}
