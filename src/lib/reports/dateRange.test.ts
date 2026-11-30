/**
 * Unit tests for the report date ranges — run with `pnpm test`.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  MAX_RANGE_DAYS,
  REPORT_YEARS_BACK,
  daysBetween,
  mondayOf,
  parseRange,
  quickRanges,
  reportYearBounds,
  resolveExportRange,
} from './dateRange.ts'

const TODAY = '2026-11-04' // a Wednesday

test('mondayOf: weekdays and Sunday map to that week’s Monday', () => {
  assert.equal(mondayOf('2026-11-02'), '2026-11-02') // Monday
  assert.equal(mondayOf(TODAY), '2026-11-02')
  assert.equal(mondayOf('2026-11-08'), '2026-11-02') // Sunday
  assert.equal(mondayOf('2026-01-01'), '2025-12-29') // across a year
})

test('quickRanges: today, this week, this month, and the active term up to today', () => {
  const ranges = quickRanges(TODAY, { from: '2026-11-01', to: '2027-03-31' })
  assert.deepEqual(
    ranges.map((r) => [r.key, r.from, r.to]),
    [
      ['today', TODAY, TODAY],
      ['week', '2026-11-02', TODAY],
      ['month', '2026-11-01', TODAY],
      ['term', '2026-11-01', TODAY],
    ],
  )
})

test('quickRanges: a finished term ends on its end date; no or future term is left out', () => {
  const past = quickRanges(TODAY, { from: '2026-05-15', to: '2026-10-10' })
  assert.deepEqual(past.at(-1), { from: '2026-05-15', key: 'term', label: 'เทอมนี้', to: '2026-10-10' })
  assert.equal(quickRanges(TODAY, null).length, 3)
  assert.equal(quickRanges(TODAY, { from: '2026-12-01', to: '2027-03-31' }).length, 3)
})

test('parseRange: nothing requested gives this month', () => {
  assert.deepEqual(parseRange({}, TODAY), { from: '2026-11-01', notices: [], to: TODAY })
})

test('parseRange: a valid range passes through', () => {
  assert.deepEqual(parseRange({ from: '2026-10-01', to: '2026-10-31' }, TODAY), {
    from: '2026-10-01',
    notices: [],
    to: '2026-10-31',
  })
})

test('parseRange: an unreal or missing day falls back to this month', () => {
  for (const req of [{ from: '2026-02-31', to: TODAY }, { from: '2026-10-01' }, { from: 'x', to: 'y' }]) {
    const r = parseRange(req, TODAY)
    assert.deepEqual([r.from, r.to, r.notices], ['2026-11-01', TODAY, ['invalid']])
  }
})

test('parseRange: reversed is swapped, a future end becomes today', () => {
  assert.deepEqual(parseRange({ from: '2026-10-31', to: '2026-10-01' }, TODAY).notices, ['swapped'])
  const future = parseRange({ from: '2026-11-01', to: '2026-12-31' }, TODAY)
  assert.deepEqual([future.from, future.to, future.notices], ['2026-11-01', TODAY, ['future']])
  const allFuture = parseRange({ from: '2026-12-01', to: '2026-12-31' }, TODAY)
  assert.deepEqual([allFuture.from, allFuture.to], [TODAY, TODAY])
})

test('parseRange: a range longer than the cap keeps its end', () => {
  const r = parseRange({ from: '2024-01-01', to: '2026-10-31' }, TODAY)
  assert.equal(r.to, '2026-10-31')
  assert.equal(daysBetween(r.from, r.to) + 1, MAX_RANGE_DAYS)
  assert.deepEqual(r.notices, ['too_long'])
})

test('resolveExportRange: a valid past range is used as asked', () => {
  assert.deepEqual(resolveExportRange({ from: '2026-11-01', to: '2026-11-03' }, TODAY), {
    ok: true,
    range: { from: '2026-11-01', to: '2026-11-03' },
  })
  assert.deepEqual(resolveExportRange({ from: TODAY, to: TODAY }, TODAY), { ok: true, range: { from: TODAY, to: TODAY } })
})

test('resolveExportRange: missing or unreal days are refused, not defaulted', () => {
  for (const requested of [{}, { from: '2026-11-01' }, { to: '2026-11-01' }, { from: '2026-02-30', to: '2026-03-01' }, { from: 'x', to: '2026-11-01' }]) {
    assert.deepEqual(resolveExportRange(requested, TODAY), { error: 'invalid', ok: false })
  }
})

test('resolveExportRange: a reversed range is refused, not swapped', () => {
  assert.deepEqual(resolveExportRange({ from: '2026-11-03', to: '2026-11-01' }, TODAY), { error: 'reversed', ok: false })
})

test('resolveExportRange: a range over MAX_RANGE_DAYS is refused, not shortened', () => {
  const to = '2026-11-01'
  const longest = new Date(Date.UTC(2026, 10, 1 - (MAX_RANGE_DAYS - 1))).toISOString().slice(0, 10)
  const tooLong = new Date(Date.UTC(2026, 10, 1 - MAX_RANGE_DAYS)).toISOString().slice(0, 10)
  assert.equal(resolveExportRange({ from: longest, to }, TODAY).ok, true)
  assert.deepEqual(resolveExportRange({ from: tooLong, to }, TODAY), { error: 'too_long', ok: false })
})

test('resolveExportRange: a future end is clamped to today; a future start is refused', () => {
  assert.deepEqual(resolveExportRange({ from: '2026-11-01', to: '2027-03-31' }, TODAY), {
    ok: true,
    range: { from: '2026-11-01', to: TODAY },
  })
  assert.deepEqual(resolveExportRange({ from: '2026-11-05', to: '2026-11-06' }, TODAY), { error: 'future', ok: false })
  // Length is measured after clamping: the days past today hold no records.
  assert.equal(resolveExportRange({ from: '2025-11-05', to: '2027-01-01' }, TODAY).ok, true)
})

test('reportYearBounds: today = 2027-01-15 offers 2570, and REPORT_YEARS_BACK years of history', () => {
  const bounds = reportYearBounds('2027-01-15', [])
  assert.deepEqual(bounds, { maxYear: 2027, minYear: 2027 - REPORT_YEARS_BACK })
  assert.ok(bounds.maxYear + 543 >= 2570)
})

test('reportYearBounds: reaches the year the active academic year ends in, and back to the earliest term', () => {
  const terms = [
    { activeYear: false, from: '2023-05-16', to: '2023-09-30' },
    { activeYear: true, from: '2026-05-16', to: '2026-10-10' },
    { activeYear: true, from: '2026-11-01', to: '2027-03-31' }, // term 2 of 2569 ends in 2570
  ]
  assert.deepEqual(reportYearBounds('2026-11-30', terms), { maxYear: 2027, minYear: 2026 - REPORT_YEARS_BACK })
  // A term older than the history window extends it.
  assert.equal(reportYearBounds('2026-11-30', [{ activeYear: false, from: '2019-05-16', to: '2019-09-30' }]).minYear, 2019)
  // A past year's term never extends the end; undated terms are ignored.
  assert.deepEqual(
    reportYearBounds('2026-11-30', [
      { activeYear: false, from: '2027-05-16', to: '2028-03-31' },
      { activeYear: true, from: null, to: null },
    ]),
    { maxYear: 2026, minYear: 2026 - REPORT_YEARS_BACK },
  )
})
