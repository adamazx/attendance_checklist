/**
 * Unit tests for the AttendanceRecord audit snapshot — run with `pnpm test`.
 * The live hook wiring (REST ?depth=2 → audit-logs rows) is checked against the
 * dev server, not here.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import { attendanceSnapshot } from './attendanceSnapshot.ts'

const WHITELIST = [
  'id',
  'student',
  'date',
  'activity',
  'status',
  'note',
  'classroom',
  'academicYear',
  'term',
  'recordedBy',
  'recordedAt',
].sort()

/** Fails if any value anywhere in the tree is an object/array. */
const assertFlat = (value: Record<string, unknown>) => {
  for (const [k, v] of Object.entries(value)) {
    assert.ok(v === null || typeof v !== 'object', `${k} must not be an object`)
  }
}

// Shaped like a depth-2 REST doc: relationships populated, with nested relations.
const academicYear = { id: 3, year: 2569, createdAt: 'x', updatedAt: 'x' }
const classroom = { id: 5, name: 'ม.3/2', academicYear, advisors: [{ id: 9, email: 'a@example.test' }] }
const depth2Doc = {
  id: 100,
  student: {
    id: 7,
    firstName: 'ทดสอบ',
    classroom,
    addresses: { house: { line1: '1' } },
    household: { income: 1 },
    welfare: [{ kind: 'x' }],
    nationalIdMasked: 'x-xxxx-xxxxx-12-3',
    photo: { id: 11, url: '/x.jpg' },
  },
  date: '2026-11-27',
  activity: { id: 2, name: 'คณิต' },
  status: 'late',
  note: 'รถเสีย',
  classroom,
  academicYear,
  term: { id: 4, name: '2', academicYear },
  recordedBy: { id: 9, email: 'a@example.test', roles: ['advisor'] },
  recordedAt: '2026-11-27T01:00:00.000Z',
  createdAt: '2026-11-27T01:00:00.000Z',
  updatedAt: '2026-11-28T01:00:00.000Z',
}

test('attendanceSnapshot: depth-2 doc → only whitelisted keys, relationships as ids', () => {
  const snap = attendanceSnapshot(depth2Doc)
  assert.ok(snap)
  assert.deepEqual(Object.keys(snap).sort(), WHITELIST)
  assert.deepEqual(snap, {
    id: 100,
    student: 7,
    date: '2026-11-27',
    activity: 2,
    status: 'late',
    note: 'รถเสีย',
    classroom: 5,
    academicYear: 3,
    term: 4,
    recordedBy: 9,
    recordedAt: '2026-11-27T01:00:00.000Z',
  })
  assertFlat(snap as unknown as Record<string, unknown>)
  // Nothing from the populated Student leaks anywhere in the serialized value.
  const json = JSON.stringify(snap)
  for (const leak of ['firstName', 'addresses', 'household', 'welfare', 'nationalIdMasked', 'email']) {
    assert.ok(!json.includes(leak), `${leak} leaked`)
  }
})

test('attendanceSnapshot: depth-0 doc gives the same shape as depth-2', () => {
  const depth0 = {
    ...depth2Doc,
    student: 7,
    activity: 2,
    classroom: 5,
    academicYear: 3,
    term: 4,
    recordedBy: 9,
  }
  assert.deepEqual(attendanceSnapshot(depth0), attendanceSnapshot(depth2Doc))
})

test('attendanceSnapshot: unknown / future fields are dropped', () => {
  const snap = attendanceSnapshot({ ...depth2Doc, secret: 'x', extra: { nested: true }, createdAt: 'x' })
  assert.ok(snap)
  assert.deepEqual(Object.keys(snap).sort(), WHITELIST)
})

test('attendanceSnapshot: null / missing relationships stay null', () => {
  const snap = attendanceSnapshot({
    id: 1,
    student: 7,
    date: '2026-11-27',
    activity: null,
    status: 'present',
    term: undefined,
  })
  assert.ok(snap)
  assert.equal(snap.activity, null)
  assert.equal(snap.term, null)
  assert.equal(snap.classroom, null)
  assert.equal(snap.academicYear, null)
  assert.equal(snap.recordedBy, null)
  assert.equal(snap.note, null)
  assertFlat(snap as unknown as Record<string, unknown>)
})

test('attendanceSnapshot: string ids pass through; a populated value without an id becomes null', () => {
  const snap = attendanceSnapshot({ id: 'abc', student: { id: 'stu-1' }, classroom: { name: 'no id' }, note: { x: 1 } })
  assert.ok(snap)
  assert.equal(snap.id, 'abc')
  assert.equal(snap.student, 'stu-1')
  assert.equal(snap.classroom, null)
  assert.equal(snap.note, null)
})

test('attendanceSnapshot: non-object input → null', () => {
  assert.equal(attendanceSnapshot(null), null)
  assert.equal(attendanceSnapshot(undefined), null)
  assert.equal(attendanceSnapshot(42), null)
})
