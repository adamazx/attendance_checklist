/**
 * Student photos (groundwork) — one photo per student, minors' PII.
 *
 * - `student` is the single source of truth (unique → one photo per student);
 *   `Student.photos` is a virtual join back to it.
 * - Read: admin + discipline all; an advisor only photos of students in their own
 *   classrooms. Payload's file route (/api/student-photos/file/…) checks the same
 *   access, so a file URL is not a way around it.
 * - Stored files are renamed to a random UUID, so URLs and the disk never carry a
 *   student or national ID.
 *
 * Storage (decision D6) is selected by env in payload.config.ts (`readS3Env`):
 *  - all S3_* vars set → S3-compatible bucket (R2 / AWS S3 / SeaweedFS in dev) via
 *    @payloadcms/storage-s3;
 *  - none set → local disk (media/student-photos, gitignored) — DEV ONLY, Vercel's
 *    filesystem is ephemeral;
 *  - some set → startup error.
 * Either way, files and thumbnails are served only through Payload's access-checked
 * file route — no public or signed bucket URLs, no client uploads. The bucket MUST
 * be private in every environment (no public access, no public ACLs/policies).
 * Docs uploaded while on one storage are not visible from the other (dev: re-upload).
 *
 * Bulk import (decision D5): /admin/import-students → tab "รูปนักเรียน"
 * (components/ImportStudents/PhotoImportPanel.tsx). Files are named by **studentId**
 * — never national ID; 13-digit stems are refused in the browser and never sent.
 * Dry run: POST /api/students/photo-match gets the stems only (no image bytes).
 * Then each file is its own REST request (POST, or PATCH to replace), so every
 * photo still passes the size cap (MAX_PHOTO_BYTES), mime check, UUID rename and
 * admin-only write.
 */
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import type {
  Access,
  CollectionBeforeOperationHook,
  CollectionConfig,
  RelationshipFieldSingleValidation,
} from 'payload'

import { adminOnly, advisorClassroomIds, isAdminOrDiscipline } from '@/access'
import { MAX_PHOTO_MB } from '@/lib/import/photos/photoStems'

const dirname = path.dirname(fileURLToPath(import.meta.url))

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png' }

/** Replace the uploaded file name with a UUID before Payload stores it. */
const randomizeFilename: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if ((operation === 'create' || operation === 'update') && req.file) {
    const ext = EXT[req.file.mimetype] ?? path.extname(req.file.name).slice(1).toLowerCase()
    req.file.name = `${randomUUID()}.${ext}`
  }
  return args
}

const photoRead: Access = async ({ req }) => {
  const user = req.user
  if (!user) return false
  if (isAdminOrDiscipline(user)) return true
  const ids = await advisorClassroomIds(req)
  return { 'student.classroom': { in: ids } }
}

export const StudentPhotos: CollectionConfig = {
  slug: 'student-photos',
  labels: {
    singular: 'รูปนักเรียน',
    plural: 'รูปนักเรียน',
  },
  admin: {
    // No "API" tab on edit views: a raw-JSON developer tool with a hard-coded English label.
    hideAPIURL: true,
    group: 'ข้อมูลหลัก',
    defaultColumns: ['filename', 'student', 'updatedAt'],
    description: `รูปนักเรียน 1 รูปต่อ 1 คน (JPG/PNG ไม่เกิน ${MAX_PHOTO_MB}MB)`,
  },
  access: {
    read: photoRead,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  hooks: {
    beforeOperation: [randomizeFilename],
  },
  upload: {
    staticDir: path.resolve(dirname, '../../media/student-photos'),
    mimeTypes: ['image/jpeg', 'image/png'],
    // Re-encode the stored ORIGINAL (phone photos can carry home GPS). With any
    // resizeOptions set, Payload 3.92.1 (uploads/generateFileData.js) runs
    // sharp(file).rotate().resize(...) on the original — rotate() applies the EXIF
    // orientation first — and saves that buffer. sharp drops EXIF/GPS/XMP on output
    // unless `withMetadata` is set: keep `withMetadata` UNSET on this collection.
    // Without resizeOptions the original is stored byte-for-byte, metadata included.
    resizeOptions: { width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true },
    // disableListColumn: keep the size's raw sub-fields ("Sizes > Thumbnail > URL", …,
    // English labels) out of the list/join column pickers. Admin-only, no schema change.
    imageSizes: [{ name: 'thumbnail', width: 240, admin: { disableListColumn: true } }],
    adminThumbnail: 'thumbnail',
    // Minors' photos: never cached by a CDN/shared cache, nor kept in the browser
    // cache of a shared school computer after logout. Applied by Payload's
    // local-disk file handler and by storage-s3's handler (200/206 and 304).
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'private, no-store')
      return headers
    },
  },
  fields: [
    {
      name: 'student',
      type: 'relationship',
      relationTo: 'students',
      required: true,
      unique: true,
      label: 'นักเรียน',
      admin: { description: 'นักเรียนหนึ่งคนมีรูปได้หนึ่งรูป' },
      // Checked here, not only by the unique index: validation runs before Payload
      // writes the file, so a refused second photo leaves no orphan file on disk.
      validate: (async (value, { id, req }) => {
        if (value == null) return 'กรุณาเลือกนักเรียน'
        const studentId = typeof value === 'object' ? (value as unknown as { id: number }).id : value
        const taken = await req.payload.find({
          collection: 'student-photos',
          where: { and: [{ student: { equals: studentId } }, ...(id ? [{ id: { not_equals: id } }] : [])] },
          depth: 0,
          limit: 1,
          overrideAccess: true,
          req,
        })
        return taken.totalDocs === 0 ? true : 'นักเรียนคนนี้มีรูปอยู่แล้ว — แก้ไขรูปเดิมแทนการเพิ่มใหม่'
      }) as RelationshipFieldSingleValidation,
    },
    // Thai labels for Payload's built-in upload fields whose labels are hard-coded
    // English (shown in the column picker). Label only: Payload deep-merges these
    // over its base upload fields, so the schema is unchanged.
    { name: 'url', type: 'text', label: 'ลิงก์ไฟล์' },
    { name: 'thumbnailURL', type: 'text', label: 'ลิงก์รูปย่อ' },
    { name: 'mimeType', type: 'text', label: 'ชนิดไฟล์' },
  ],
}
