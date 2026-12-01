import type { Metadata } from 'next'
import React from 'react'

import {
  PRIVACY_SECTIONS,
  PRIVACY_STATUS,
  PRIVACY_TITLE,
  type PrivacyBlock,
} from '@/lib/privacy/content'

// Public and static: no auth, no Payload, no request data.
export const dynamic = 'force-static'

const isDraft = PRIVACY_STATUS === 'draft'

export const metadata: Metadata = {
  title: 'นโยบายความเป็นส่วนตัว | ระบบครูที่ปรึกษา',
  ...(isDraft ? { robots: { index: false, follow: false } } : {}),
}

/** `**bold**`, `` `code` `` and `[placeholder]` → React nodes. Everything else is text. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]*\])/g)
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return <strong key={i}>{<Inline text={part.slice(2, -2)} />}</strong>
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code className="rounded bg-gold-pale px-1 text-[0.9em]" key={i}>
              {part.slice(1, -1)}
            </code>
          )
        }
        if (part.startsWith('[') && part.endsWith(']')) {
          return (
            <mark className="rounded bg-gold-soft px-1 font-semibold text-brand-red-dark" key={i}>
              {part}
            </mark>
          )
        }
        return <React.Fragment key={i}>{part}</React.Fragment>
      })}
    </>
  )
}

function Block({ block }: { block: PrivacyBlock }) {
  if (block.kind === 'p') {
    return (
      <p className="my-3 leading-relaxed">
        <Inline text={block.text} />
      </p>
    )
  }
  if (block.kind === 'ul') {
    return (
      <ul className="my-3 list-disc space-y-1.5 pl-6 leading-relaxed">
        {block.items.map((item, i) => (
          <li key={i}>
            <Inline text={item} />
          </li>
        ))}
      </ul>
    )
  }
  return (
    <div className="my-4 overflow-x-auto rounded-lg border border-line bg-surface print:overflow-visible">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-gold-pale">
          <tr>
            {block.head.map((h, i) => (
              <th className="border-b border-line px-3 py-2 align-top font-semibold" key={i} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, r) => (
            <tr className="border-b border-line last:border-b-0" key={r}>
              {row.map((cell, c) => {
                const content = <Inline text={cell} />
                return c === 0 ? (
                  <th className="min-w-32 px-3 py-2 align-top font-medium" key={c} scope="row">
                    {content}
                  </th>
                ) : (
                  <td className="min-w-40 px-3 py-2 align-top" key={c}>
                    {content}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl py-6 text-text-ink print:py-0">
      {isDraft ? (
        <div
          className="mb-5 rounded-lg border-2 border-action-amber bg-gold-pale px-4 py-3 font-semibold text-on-amber"
          role="note"
        >
          ฉบับร่าง — รอโรงเรียนอนุมัติ ยังไม่มีผลใช้บังคับ
        </div>
      ) : null}
      <h1 className="text-2xl leading-snug font-bold text-brand-red-dark">{PRIVACY_TITLE}</h1>
      {PRIVACY_SECTIONS.map((section) => (
        <section aria-labelledby={`privacy-${section.id}`} className="mt-7" key={section.id}>
          <h2 className="text-lg font-bold text-brand-red" id={`privacy-${section.id}`}>
            {section.id}. {section.heading}
          </h2>
          {section.blocks.map((block, i) => (
            <Block block={block} key={i} />
          ))}
        </section>
      ))}
    </article>
  )
}
