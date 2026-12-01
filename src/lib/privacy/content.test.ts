/**
 * Unit tests for the privacy-notice content — run with `pnpm test`.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  assertPublishable,
  findPlaceholders,
  PRIVACY_SECTIONS,
  PRIVACY_STATUS,
  type PrivacySection,
  sectionTexts,
} from './content.ts'

test(
  'published notice has no [ … ] placeholders (skipped while draft)',
  { skip: PRIVACY_STATUS === 'draft' ? 'PRIVACY_STATUS is draft' : false },
  () => {
    assert.doesNotThrow(() => assertPublishable(PRIVACY_STATUS, PRIVACY_SECTIONS))
  },
)

const fixture: PrivacySection[] = [
  { id: '1', heading: 'ติดต่อ', blocks: [{ kind: 'table', head: ['a', 'b'], rows: [['อีเมล', '[ระบุอีเมล]']] }] },
]

test('a published notice with a placeholder fails', () => {
  assert.throws(() => assertPublishable('published', fixture), /placeholders/)
})

test('a draft notice may keep placeholders', () => {
  assert.doesNotThrow(() => assertPublishable('draft', fixture))
  assert.deepEqual(findPlaceholders(fixture), [{ sectionId: '1', text: '[ระบุอีเมล]' }])
})

test('only sections 1–11 are published: no reviewer note, appendix or sources', () => {
  assert.deepEqual(
    PRIVACY_SECTIONS.map((s) => s.id),
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
  )
  const all = PRIVACY_SECTIONS.flatMap(sectionTexts).join('\n')
  for (const banned of ['ถึงผู้ตรวจ', 'ภาคผนวก: เรื่องที่', 'แหล่งอ้างอิง', '(ไม่เผยแพร่)']) {
    assert.ok(!all.includes(banned), `must not contain "${banned}"`)
  }
})

test('the draft keeps its placeholders verbatim', { skip: PRIVACY_STATUS !== 'draft' }, () => {
  const texts = findPlaceholders(PRIVACY_SECTIONS).map((p) => p.text)
  assert.ok(texts.includes('[ระบุอีเมล @mtyk.ac.th]'))
  assert.ok(texts.includes('[__ ปีการศึกษา]'))
})
