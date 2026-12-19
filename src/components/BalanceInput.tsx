import { useEffect, useRef, useState } from 'react'
import { formatCurrencyInput, parseCurrencyInput } from '../lib/currency'
import CurrencyInput from './CurrencyInput'

interface Props {
  value: number
  balanceDate: string | null
  onSave: (amount: number) => void
  onDateClick?: () => void
}

export default function BalanceInput({ value, balanceDate, onSave, onDateClick }: Props) {
  const [raw, setRaw] = useState(formatCurrencyInput(value))
  const [saving, setSaving] = useState(false)
  const savedRef = useRef(false)

  useEffect(() => {
    setRaw(formatCurrencyInput(value))
  }, [value])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      const parsed = parseCurrencyInput(raw)
      if (parsed !== null) {
        savedRef.current = true
        setRaw(formatCurrencyInput(parsed))
        setSaving(true)
        onSave(parsed)
        setTimeout(() => setSaving(false), 600)
        ;(e.target as HTMLInputElement).blur()
      }
    }
  }

  const handleBlur = () => {
    if (!savedRef.current) {
      setRaw(formatCurrencyInput(value))
    }
    savedRef.current = false
  }

  const formatted = balanceDate
    ? new Date(balanceDate + 'T00:00:00').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  return (
    <div className="flex items-center gap-3">
      <label className="text-sm font-medium text-gray-600 dark:text-gray-300 whitespace-nowrap">
        Today's Balance
      </label>
      <CurrencyInput
        value={raw}
        onChange={setRaw}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        formatOnBlur={false}
        inputClassName="w-40 text-right font-mono"
      />
      {saving && <span className="text-xs text-indigo-500 animate-pulse">Saving…</span>}
      {!saving && formatted && (
        <button
          onClick={onDateClick}
          className="text-xs text-gray-400 dark:text-gray-500 hover:text-indigo-500 dark:hover:text-indigo-400 transition-colors"
        >
          as of {formatted}
        </button>
      )}
    </div>
  )
}
