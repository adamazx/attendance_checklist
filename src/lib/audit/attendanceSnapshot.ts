/**
 * Audit snapshot of an AttendanceRecord: the value stored in AuditLog `before`/`after`.
 *
 * Built from an explicit WHITELIST, never from the doc as-is. Hook docs are populated
 * to the request depth (REST default 2), so `doc.student` can be the whole Student
 * (addresses, household, welfare, …). AuditLog is append-only (can't be corrected or
 * erased under PDPA) and readable by Discipline, who must not see those fields — so
 * every relationship is reduced to its id and any field not listed here (including
 * fields added later) is dropped.
 *
 * `createdAt`/`updatedAt` are left out on purpose: the audit row has its own
 * `timestamp`, `recordedAt` already captures when the record was taken, and
 * `updatedAt` would differ on every edit and add noise to before→after diffs.
 *
 * Pure (no Payload import) so `node --test` can load it.
 */

type Id = number | string

export interface AttendanceSnapshot {
  id: Id | null
  student: Id | null
  date: string | null
  activity: Id | null
  status: string | null
  note: string | null
  classroom: Id | null
  academicYear: Id | null
  term: Id | null
  recordedBy: Id | null
  recordedAt: string | null
}

/** A relationship value (id, populated doc, or empty) → its id or null. */
const toId = (v: unknown): Id | null => {
  if (typeof v === 'number' || typeof v === 'string') return v
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    const id = (v as { id?: unknown }).id
    if (typeof id === 'number' || typeof id === 'string') return id
  }
  return null
}

/** A scalar text value → string or null (never an object). */
const toText = (v: unknown): string | null => (typeof v === 'string' ? v : null)

export const attendanceSnapshot = (doc: unknown): AttendanceSnapshot | null => {
  if (!doc || typeof doc !== 'object') return null
  const d = doc as Record<string, unknown>
  return {
    id: toId(d.id),
    student: toId(d.student),
    date: toText(d.date),
    activity: toId(d.activity),
    status: toText(d.status),
    note: toText(d.note),
    classroom: toId(d.classroom),
    academicYear: toId(d.academicYear),
    term: toId(d.term),
    recordedBy: toId(d.recordedBy),
    recordedAt: toText(d.recordedAt),
  }
}
