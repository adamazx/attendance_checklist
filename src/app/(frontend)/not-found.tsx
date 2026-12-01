import type { Metadata } from 'next'

import { NotFoundView } from '@/components/NotFoundView'

// Catches notFound() anywhere under the frontend root layout, and unmatched URLs
// via [...missing]. Renders outside the (app) layout: no user lookup, no navbar.
export const metadata: Metadata = { title: 'ไม่พบหน้าที่ต้องการ | ระบบครูที่ปรึกษา' }

export default function NotFound() {
  return <NotFoundView />
}
