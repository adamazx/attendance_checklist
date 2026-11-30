import type { Access, CollectionBeforeValidateHook, CollectionConfig, Endpoint } from 'payload'

import { Forbidden } from 'payload'

import { adminFieldAccess, adminOnly, isAdmin, isAdminOrDiscipline } from '@/access'
import { PASSWORD_RESET_HELP } from '@/lib/auth/passwordReset'

/**
 * Replaces Payload's POST /api/users/forgot-password. The app has no email adapter,
 * so the built-in flow could never deliver a reset link; it only wrote the
 * recipient's email address to the server log (console email adapter). Payload
 * matches a collection's own endpoints before its built-in ones (sanitize pushes
 * the defaults after `endpoints`), so this handler wins. Same answer for every
 * request: no token is created, nothing is logged, and it does not reveal whether
 * an account exists. Admins reset passwords in /admin → ชื่อผู้ใช้.
 */
const forgotPasswordDisabled: Endpoint = {
  path: '/forgot-password',
  method: 'post',
  handler: () => Response.json({ message: PASSWORD_RESET_HELP }, { status: 403 }),
}

/**
 * Read scoping for users:
 * - admin & discipline may read every user record;
 * - any other authenticated user may read only their own record;
 * - an unauthenticated request reads nothing.
 */
const usersRead: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isAdminOrDiscipline(user)) return true
  return { id: { equals: user.id } }
}

/**
 * Update scoping for users:
 * - an admin may edit any account;
 * - any other authenticated user may edit ONLY their own record;
 * - an unauthenticated request is denied.
 * The `role` field stays admin-only (adminFieldAccess), so a self-update
 * can never escalate privileges. Without this explicit function, Payload's
 * default would let any logged-in user edit (or take over) any account.
 */
const usersUpdate: Access = ({ req: { user } }) => {
  if (!user) return false
  if (isAdmin(user)) return true
  return { id: { equals: user.id } }
}

/**
 * A non-admin may change their password or email only through
 * /api/account/change-password, which verifies the current password and sets this
 * flag. `req.context` is server-only, so a REST/GraphQL client cannot forge it;
 * without this, anyone at an unattended session could take over the account.
 */
const guardCredentialChange: CollectionBeforeValidateHook = ({ data, operation, originalDoc, req }) => {
  if (operation !== 'update' || !req.user || isAdmin(req.user)) return data
  const changesCredentials = Boolean(data?.password) || (data?.email && data.email !== originalDoc?.email)
  if (changesCredentials && !req.context.passwordChangeVerified) throw new Forbidden(req.t)
  return data
}

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: 'ชื่อผู้ใช้',
    plural: 'ชื่อผู้ใช้',
  },
  admin: {
    // No "API" tab on edit views: a raw-JSON developer tool with a hard-coded English label.
    hideAPIURL: true,
    useAsTitle: 'fullName',
    defaultColumns: ['fullName', 'email', 'role'],
    group: 'ข้อมูลหลัก',
  },
  auth: {
    // Cookie flags only; no `domain` → host-only cookie. `secure` is off in dev so
    // login still works over http://localhost.
    cookies: { secure: process.env.NODE_ENV === 'production', sameSite: 'Lax' },
    // Per-account lockout (Payload has no per-IP limit; that is fail2ban's job on
    // the proxy). 5 failures → locked for 15 minutes.
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    // One school day (8 h). The teacher UI never refreshes the token, so this is
    // a hard limit on how long a login lasts.
    tokenExpiration: 8 * 60 * 60,
  },
  endpoints: [forgotPasswordDisabled],
  access: {
    read: usersRead,
    create: adminOnly,
    update: usersUpdate,
    delete: adminOnly,
    // Payload's default lets any logged-in user clear any account's lockout,
    // which would reset the login-attempt counter and allow unlimited guessing.
    unlock: adminOnly,
    // Payload admin panel is for admin & discipline only. Advisors use the
    // frontend (/students/[id] etc.); in /admin their field-level access left
    // student field groups rendering empty. Gates the panel only, not login or REST.
    admin: ({ req: { user } }) => isAdminOrDiscipline(user),
  },
  hooks: {
    beforeValidate: [guardCredentialChange],
  },
  fields: [
    // Email added by default
    // Add more fields as needed
    {
      name: 'fullName',
      type: 'text',
      required: true,
      label: 'ชื่อ-นามสกุล',
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'advisor',
      label: 'บทบาท',
      options: [
        { label: 'ผู้ดูแลระบบ', value: 'admin' },
        { label: 'ครูที่ปรึกษา', value: 'advisor' },
        { label: 'ฝ่ายปกครอง', value: 'discipline' },
      ],
      // Only admins may set or change a user's role (prevents privilege escalation).
      access: {
        create: adminFieldAccess,
        update: adminFieldAccess,
      },
    },
  ],
}
