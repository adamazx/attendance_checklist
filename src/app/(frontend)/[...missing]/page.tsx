import { notFound } from 'next/navigation'

/**
 * Unmatched URLs → the frontend's Thai not-found page. With two root layouts
 * (frontend + Payload) there is no app/not-found; this catch-all routes the misses
 * into (frontend)/not-found.tsx instead of Next's built-in English 404. Static
 * segments (admin, api, privacy, login, …) and public/ files always win over it.
 */
export default function Missing() {
  notFound()
}
