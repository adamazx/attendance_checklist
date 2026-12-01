import Image from 'next/image'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import React from 'react'

import { LoginForm } from '@/components/auth/LoginForm'
import { getCurrentUser } from '@/lib/auth/currentUser'
import { SCHOOL_FULL_NAME, SCHOOL_PRIVACY_URL } from '@/lib/school'

export const metadata = { title: 'เข้าสู่ระบบ | ระบบครูที่ปรึกษา' }

export default async function LoginPage() {
  if (await getCurrentUser()) redirect('/')

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-brand-red-dark px-4 py-10">
      <div className="w-full max-w-sm overflow-hidden rounded-xl border-t-4 border-brand-gold bg-surface shadow-card">
        <div className="bg-brand-red px-6 py-6 text-center text-on-dark">
          <Image
            alt=""
            className="mx-auto size-16"
            height={64}
            priority
            src="/brand/logo-mtyk-256.png"
            unoptimized
            width={64}
          />
          <h1 className="mt-2 text-xl font-bold">ระบบครูที่ปรึกษา</h1>
          <p className="mt-1 text-sm text-gold-soft">{SCHOOL_FULL_NAME}</p>
        </div>
        <LoginForm />
      </div>
      {SCHOOL_PRIVACY_URL ? (
        <Link
          className="rounded-sm text-sm text-gold-soft underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-gold"
          href={SCHOOL_PRIVACY_URL}
        >
          นโยบายความเป็นส่วนตัว
        </Link>
      ) : null}
    </main>
  )
}
