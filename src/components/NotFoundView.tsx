import Link from 'next/link'
import React from 'react'

/**
 * The frontend's Thai 404. Static on purpose: no user lookup, no props, and the
 * same text for every cause — it must never reveal whether a record (e.g. a
 * student id) exists.
 */
export function NotFoundView() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-bg-cream px-4 py-10 text-text-ink">
      <div className="w-full max-w-md rounded-xl border-t-4 border-brand-gold bg-surface px-6 py-8 text-center shadow-card">
        <p className="text-4xl font-bold text-brand-red" aria-hidden="true">
          404
        </p>
        <h1 className="mt-2 text-xl font-bold text-brand-red-dark">ไม่พบหน้าที่ต้องการ</h1>
        <p className="mt-2 text-muted">ลิงก์อาจไม่ถูกต้อง หรือคุณไม่มีสิทธิ์เข้าถึงหน้านี้</p>
        <Link
          className="mt-5 inline-block rounded-full bg-brand-red px-5 py-2 font-semibold text-on-dark no-underline hover:bg-brand-red-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold"
          href="/"
        >
          กลับหน้าหลัก
        </Link>
      </div>
    </main>
  )
}
