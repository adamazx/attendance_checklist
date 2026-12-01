/**
 * The school's display name and affiliation — the single source for every page,
 * metadata and report export. Pure (no React), so the node test runner can load it.
 */
import { PRIVACY_STATUS } from './privacy/content.ts'

export const SCHOOL_NAME = 'โรงเรียนมัธยมหนองเขียด'
export const SCHOOL_AFFILIATION = 'องค์การบริหารส่วนจังหวัดขอนแก่น'

/** `โรงเรียน… องค์การบริหารส่วนจังหวัดขอนแก่น` — the name line used in headers and footers. */
export const SCHOOL_FULL_NAME = `${SCHOOL_NAME} ${SCHOOL_AFFILIATION}`

/** Postal address shown in the site footer. */
export const SCHOOL_ADDRESS = 'บ้านหนองเขียด ต.หนองเขียด อ.ชุมแพ จ.ขอนแก่น 40290'

/** Main office phone, display format. Derive `tel:` hrefs by stripping non-digits. */
export const SCHOOL_PHONE = '088-564-5070'

/** The school's public website. */
export const SCHOOL_WEBSITE = 'https://www.mtyk.ac.th'

/**
 * The privacy-notice page: the app's own /privacy once the school approves it
 * (PRIVACY_STATUS 'published'). `null` while it is a draft — the footer and the
 * login page then show no link at all. An internal path opens in the same tab;
 * an external URL opens in a new one.
 */
export const SCHOOL_PRIVACY_URL: string | null = PRIVACY_STATUS === 'published' ? '/privacy' : null
