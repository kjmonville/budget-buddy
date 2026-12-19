import test from 'node:test'
import assert from 'node:assert/strict'
import { formatCurrency, formatCurrencyInput, parseCurrencyInput } from '../src/lib/currency.ts'

test('formatCurrency formats positive, zero, and negative amounts as $x,xxx.xx', () => {
  assert.equal(formatCurrency(1000), '$1,000.00')
  assert.equal(formatCurrency(1234.5), '$1,234.50')
  assert.equal(formatCurrency(0), '$0.00')
  assert.equal(formatCurrency(-0), '$0.00')
  assert.equal(formatCurrency(-500), '-$500.00')
  assert.equal(formatCurrency(-1234.56), '-$1,234.56')
  assert.equal(formatCurrency(-0.001), '$0.00')
})

test('formatCurrency supports signed option for +$x,xxx.xx / -$x,xxx.xx', () => {
  assert.equal(formatCurrency(500, { signed: true }), '+$500.00')
  assert.equal(formatCurrency(-1234.56, { signed: true }), '-$1,234.56')
  assert.equal(formatCurrency(0, { signed: true }), '$0.00')
  assert.equal(formatCurrency(-0.001, { signed: true }), '$0.00')
})

test('formatCurrencyInput formats as x,xxx.xx without $ sign', () => {
  assert.equal(formatCurrencyInput(1000), '1,000.00')
  assert.equal(formatCurrencyInput(1234.5), '1,234.50')
  assert.equal(formatCurrencyInput(0), '0.00')
  assert.equal(formatCurrencyInput(-0), '0.00')
  assert.equal(formatCurrencyInput(-0.001), '0.00')
  assert.equal(formatCurrencyInput(-500), '-500.00')
  assert.equal(formatCurrencyInput(-1234.56), '-1,234.56')
})

test('parseCurrencyInput strips $ and commas and rejects blank or invalid inputs', () => {
  assert.equal(parseCurrencyInput('1000'), 1000)
  assert.equal(parseCurrencyInput('1,000.00'), 1000)
  assert.equal(parseCurrencyInput('$1,234.5'), 1234.5)
  assert.equal(parseCurrencyInput('  $ 1,234.56  '), 1234.56)
  assert.equal(parseCurrencyInput('-$500.25'), -500.25)
  assert.equal(parseCurrencyInput('$-500.25'), -500.25)
  assert.equal(parseCurrencyInput('.50'), 0.5)
  assert.equal(parseCurrencyInput('0'), 0)
  assert.equal(parseCurrencyInput(''), null)
  assert.equal(parseCurrencyInput('   '), null)
  assert.equal(parseCurrencyInput('$'), null)
  assert.equal(parseCurrencyInput('abc'), null)
  assert.equal(parseCurrencyInput('12abc'), null)
  assert.equal(parseCurrencyInput('12 34'), null)
  assert.equal(parseCurrencyInput('Infinity'), null)
})
