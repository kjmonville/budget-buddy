import test from 'node:test'
import assert from 'node:assert/strict'
import type { AdhocTransaction, RecurringTransaction, SkippedOccurrence } from '../src/types.ts'
import { isAdhocCleared, sortAdhocForSchedule, sortRecurringForSchedule } from '../src/lib/schedule.ts'

function makeRecurring(overrides: Partial<RecurringTransaction> & { id: string; name: string }): RecurringTransaction {
  return {
    type: 'expense',
    amount: 100,
    recurrence_type: 'monthly_fixed',
    day_of_month: null,
    month: null,
    day_of_week: null,
    nth_week: null,
    biweekly_anchor: null,
    start_date: null,
    occurrence_count: null,
    notes: null,
    active: 1,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

test('sortRecurringForSchedule sorts monthly_fixed by unclamped day_of_month ascending without mutating input', () => {
  const input = [
    makeRecurring({ id: 'd31', name: 'Day 31', day_of_month: 31 }),
    makeRecurring({ id: 'd1', name: 'Day 1', day_of_month: 1 }),
    makeRecurring({ id: 'd30', name: 'Day 30', day_of_month: 30 }),
    makeRecurring({ id: 'd29', name: 'Day 29', day_of_month: 29 }),
    makeRecurring({ id: 'd15', name: 'Day 15', day_of_month: 15 }),
  ]
  const originalIds = input.map((r) => r.id)

  // February 2026 (28 days): days 29, 30, 31 must remain distinct and ordered 29 < 30 < 31
  const sorted = sortRecurringForSchedule(input, 2026, 2)

  assert.deepEqual(sorted.map((r) => r.id), ['d1', 'd15', 'd29', 'd30', 'd31'])
  assert.deepEqual(input.map((r) => r.id), originalIds)
})

test('sortRecurringForSchedule interleaves monthly_nth_weekday by current month day and places absent 5th weekday after day 31', () => {
  // February 2026: Feb 1 is Sunday.
  // 2nd Tuesday = Feb 10, Last Friday = Feb 27, 5th Wednesday = absent in Feb 2026.
  const input = [
    makeRecurring({ id: 'fifth-wed', name: 'Fifth Wed', recurrence_type: 'monthly_nth_weekday', day_of_week: 3, nth_week: 5 }),
    makeRecurring({ id: 'd31', name: 'Day 31', recurrence_type: 'monthly_fixed', day_of_month: 31 }),
    makeRecurring({ id: 'last-fri', name: 'Last Fri', recurrence_type: 'monthly_nth_weekday', day_of_week: 5, nth_week: -1 }),
    makeRecurring({ id: 'd12', name: 'Day 12', recurrence_type: 'monthly_fixed', day_of_month: 12 }),
    makeRecurring({ id: 'second-tue', name: 'Second Tue', recurrence_type: 'monthly_nth_weekday', day_of_week: 2, nth_week: 2 }),
    makeRecurring({ id: 'd5', name: 'Day 5', recurrence_type: 'monthly_fixed', day_of_month: 5 }),
  ]

  const sorted = sortRecurringForSchedule(input, 2026, 2)
  assert.deepEqual(sorted.map((r) => r.id), [
    'd5',         // day 5
    'second-tue', // day 10
    'd12',        // day 12
    'last-fri',   // day 27
    'd31',        // day 31 (unclamped)
    'fifth-wed',  // no occurrence in Feb 2026 -> after day 31
  ])

  // In April 2026: Apr 1 is Wednesday, so 5th Wednesday = Apr 29 (before day 31)
  const sortedApr = sortRecurringForSchedule(input, 2026, 4)
  assert.equal(sortedApr.findIndex((r) => r.id === 'fifth-wed') < sortedApr.findIndex((r) => r.id === 'd31'), true)
})

test('sortRecurringForSchedule orders all four groups and breaks ties by case-insensitive name ascending', () => {
  // February 2026: Feb 10 is 2nd Tuesday; Feb has no 5th Wed or 5th Thu
  const input = [
    makeRecurring({ id: 'y-dec-31', name: 'Year End', recurrence_type: 'yearly', month: 12, day_of_month: 31 }),
    makeRecurring({ id: 'y-jan-15-b', name: 'zeta annual', recurrence_type: 'yearly', month: 1, day_of_month: 15 }),
    makeRecurring({ id: 'y-jan-15-a', name: 'Alpha Annual', recurrence_type: 'yearly', month: 1, day_of_month: 15 }),
    makeRecurring({ id: 'y-jan-2', name: 'Jan 2', recurrence_type: 'yearly', month: 1, day_of_month: 2 }),
    makeRecurring({ id: 'bw-sat', name: 'Biweekly Sat', recurrence_type: 'biweekly', day_of_week: 6, biweekly_anchor: '2026-02-07' }),
    makeRecurring({ id: 'bw-sun-b', name: 'biweekly z', recurrence_type: 'biweekly', day_of_week: 0, biweekly_anchor: '2026-02-01' }),
    makeRecurring({ id: 'bw-sun-a', name: 'Biweekly A', recurrence_type: 'biweekly', day_of_week: 0, biweekly_anchor: '2026-02-01' }),
    makeRecurring({ id: 'w-fri', name: 'Weekly Fri', recurrence_type: 'weekly', day_of_week: 5 }),
    makeRecurring({ id: 'w-sun-b', name: 'weekly b', recurrence_type: 'weekly', day_of_week: 0 }),
    makeRecurring({ id: 'w-sun-a', name: 'Weekly A', recurrence_type: 'weekly', day_of_week: 0 }),
    makeRecurring({ id: 'm-absent-b', name: 'Zulu 5th Thu', recurrence_type: 'monthly_nth_weekday', day_of_week: 4, nth_week: 5 }),
    makeRecurring({ id: 'm-absent-a', name: 'alpha 5th Wed', recurrence_type: 'monthly_nth_weekday', day_of_week: 3, nth_week: 5 }),
    makeRecurring({ id: 'm-10-fixed', name: 'car Payment', recurrence_type: 'monthly_fixed', day_of_month: 10 }),
    makeRecurring({ id: 'm-10-nth', name: 'Auto Insurance', recurrence_type: 'monthly_nth_weekday', day_of_week: 2, nth_week: 2 }),
  ]

  const sorted = sortRecurringForSchedule(input, 2026, 2)
  assert.deepEqual(sorted.map((r) => r.id), [
    // Group 1: monthly (day 10 tie broken by name: Auto Insurance < car Payment; absent 5th weekdays after day 31, tie broken by name)
    'm-10-nth',
    'm-10-fixed',
    'm-absent-a',
    'm-absent-b',
    // Group 2: weekly (Sun=0 tie broken by name -> Fri=5)
    'w-sun-a',
    'w-sun-b',
    'w-fri',
    // Group 3: biweekly (Sun=0 tie broken by name -> Sat=6)
    'bw-sun-a',
    'bw-sun-b',
    'bw-sat',
    // Group 4: yearly (Jan 2 -> Jan 15 tie broken by name -> Dec 31)
    'y-jan-2',
    'y-jan-15-a',
    'y-jan-15-b',
    'y-dec-31',
  ])
})

function makeAdhoc(overrides: Partial<AdhocTransaction> & { id: string; name: string; date: string }): AdhocTransaction {
  return {
    type: 'expense',
    amount: 50,
    notes: null,
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

test('sortAdhocForSchedule sorts by date descending with case-insensitive name tie-breaker without mutating input', () => {
  const input = [
    makeAdhoc({ id: 'past', name: 'Old Bill', date: '2026-01-10' }),
    makeAdhoc({ id: 'same-b', name: 'zoning Fee', date: '2026-06-15' }),
    makeAdhoc({ id: 'future', name: 'Tax Refund', date: '2027-03-01' }),
    makeAdhoc({ id: 'same-a', name: 'Airfare', date: '2026-06-15' }),
    makeAdhoc({ id: 'cleared-mid', name: 'Cleared Hotel', date: '2026-09-20' }),
  ]
  const originalIds = input.map((t) => t.id)

  const sorted = sortAdhocForSchedule(input)

  assert.deepEqual(sorted.map((t) => t.id), [
    'future',      // 2027-03-01 (furthest future at top)
    'cleared-mid', // 2026-09-20 (stays in natural date position)
    'same-a',      // 2026-06-15 (Airfare < zoning Fee)
    'same-b',      // 2026-06-15
    'past',        // 2026-01-10 (oldest past at bottom)
  ])
  assert.deepEqual(input.map((t) => t.id), originalIds)
})

function makeSkipped(overrides: Partial<SkippedOccurrence> & { id: string; transaction_id: string; date: string }): SkippedOccurrence {
  return {
    transaction_type: 'adhoc',
    mode: 'cleared',
    created_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

test('isAdhocCleared matches transaction_id, date, and mode cleared (ignoring deleted and mismatched dates)', () => {
  const txCleared = makeAdhoc({ id: 'tx-1', name: 'Cleared', date: '2026-06-15' })
  const txDeleted = makeAdhoc({ id: 'tx-2', name: 'Deleted', date: '2026-06-15' })
  const txWrongDate = makeAdhoc({ id: 'tx-3', name: 'Edited Date', date: '2026-06-20' })
  const txUncleared = makeAdhoc({ id: 'tx-4', name: 'Paid Only', date: '2026-06-15' })
  const txLegacyMode = makeAdhoc({ id: 'tx-5', name: 'Legacy Mode', date: '2026-06-15' })

  const skipped: SkippedOccurrence[] = [
    makeSkipped({ id: 's-1', transaction_id: 'tx-1', date: '2026-06-15', mode: 'cleared' }),
    makeSkipped({ id: 's-2', transaction_id: 'tx-2', date: '2026-06-15', mode: 'deleted' }),
    makeSkipped({ id: 's-3', transaction_id: 'tx-3', date: '2026-06-15', mode: 'cleared' }),
    // Simulate missing mode from older payload
    { ...makeSkipped({ id: 's-5', transaction_id: 'tx-5', date: '2026-06-15' }), mode: undefined as unknown as 'cleared' },
  ]

  assert.equal(isAdhocCleared(txCleared, skipped), true)
  assert.equal(isAdhocCleared(txDeleted, skipped), false)
  assert.equal(isAdhocCleared(txWrongDate, skipped), false)
  assert.equal(isAdhocCleared(txUncleared, skipped), false)
  assert.equal(isAdhocCleared(txLegacyMode, skipped), true)
})




