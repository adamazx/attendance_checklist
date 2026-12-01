import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import { Footer } from '@/components/shell/Footer'
import { SCHOOL_FULL_NAME } from '@/lib/school'

/**
 * Public pages (no sign-in): slim brand header + the site footer.
 * Never call requireUser/getCurrentUser here — these pages must render signed out
 * and stay static.
 */
export default function PublicLayout(props: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b-2 border-brand-gold bg-brand-red text-on-dark print:hidden">
        <div className="mx-auto flex min-h-15 max-w-[1080px] items-center justify-between gap-3 px-4 py-2.5">
          <Link className="flex min-w-0 items-center gap-2.5 no-underline" href="/login">
            <Image alt="" className="size-8 shrink-0" height={32} src="/brand/logo-mtyk-256.png" unoptimized width={32} />
            <span className="min-w-0">
              <span className="block text-lg leading-tight font-bold">ระบบครูที่ปรึกษา</span>
              <span className="block truncate text-xs text-gold-soft">{SCHOOL_FULL_NAME}</span>
            </span>
          </Link>
          <Link
            className="shrink-0 rounded-full border border-brand-gold bg-on-dark/15 px-3.5 py-1.5 font-semibold no-underline hover:bg-on-dark/25"
            href="/login"
          >
            เข้าสู่ระบบ
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1080px] flex-1 px-4 print:max-w-none print:px-0">{props.children}</main>
      <div className="print:hidden">
        <Footer />
      </div>
    </div>
  )
}
