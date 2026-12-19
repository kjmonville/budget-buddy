import type { AdhocTransaction, RecurringTransaction, SkippedOccurrence } from '../types.ts'
import { expandRecurring } from './recurrence.ts'

interface RecurringSortKey {
  group: number
  primary: number
  secondary: number
}

function compareNames(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: 'base' })
}

function recurringSortKey(rule: RecurringTransaction, year: number, month: number): RecurringSortKey {
  switch (rule.recurrence_type) {
    case 'monthly_fixed':
      return { group: 0, primary: rule.day_of_month ?? 32, secondary: 0 }
    case 'monthly_nth_weekday': {
      const dates = expandRecurring(rule, year, month)
      const day = dates.length > 0 ? Number(dates[0].split('-')[2]) : 32
      return { group: 0, primary: day, secondary: 0 }
    }
    case 'weekly':
      return { group: 1, primary: rule.day_of_week ?? 7, secondary: 0 }
    case 'biweekly':
      return { group: 2, primary: rule.day_of_week ?? 7, secondary: 0 }
    case 'yearly':
      return { group: 3, primary: rule.month ?? 13, secondary: rule.day_of_month ?? 32 }
  }
}

export function sortRecurringForSchedule(
  items: RecurringTransaction[],
  refYear?: number,
  refMonth?: number
): RecurringTransaction[] {
  const now = new Date()
  const year = refYear ?? now.getFullYear()
  const month = refMonth ?? now.getMonth() + 1

  return items
    .map((item) => ({ item, key: recurringSortKey(item, year, month) }))
    .sort((a, b) =>
      a.key.group - b.key.group ||
      a.key.primary - b.key.primary ||
      a.key.secondary - b.key.secondary ||
      compareNames(a.item.name, b.item.name)
    )
    .map(({ item }) => item)
}

export function sortAdhocForSchedule(items: AdhocTransaction[]): AdhocTransaction[] {
  return [...items].sort((a, b) => {
    if (a.date !== b.date) return a.date > b.date ? -1 : 1
    return compareNames(a.name, b.name)
  })
}

export function isAdhocCleared(tx: AdhocTransaction, skipped: SkippedOccurrence[]): boolean {
  return skipped.some(
    (s) => s.transaction_id === tx.id && s.date === tx.date && (s.mode ?? 'cleared') === 'cleared'
  )
}


