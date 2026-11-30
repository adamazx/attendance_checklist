import type { CollectionConfig } from 'payload'

import { adminOnly, readAuthenticated } from '@/access'

// Payload's date picker shows ค.ศ.; a custom พ.ศ. display is on the backlog.
const BE_HINT = 'ปฏิทินนี้แสดงปี ค.ศ. — พ.ศ. 2569 = ค.ศ. 2026, พ.ศ. 2570 = ค.ศ. 2027'

export const Term: CollectionConfig = {
  slug: 'terms',
  labels: {
    singular: 'ภาคเรียน',
    plural: 'ภาคเรียน',
  },
  admin: {
    // No "API" tab on edit views: a raw-JSON developer tool with a hard-coded English label.
    hideAPIURL: true,
    useAsTitle: 'term',
    group: 'ข้อมูลหลัก',
  },
  access: {
    read: readAuthenticated,
    create: adminOnly,
    update: adminOnly,
    delete: adminOnly,
  },
  fields: [
    {
      name: 'term',
      type: 'select',
      required: true,
      label: 'ภาคเรียน',
      options: [
        { label: 'ภาคเรียนที่ 1', value: '1' },
        { label: 'ภาคเรียนที่ 2', value: '2' },
      ],
    },
    {
      name: 'academicYear',
      type: 'relationship',
      relationTo: 'academic-years',
      required: true,
      label: 'ปีการศึกษา',
    },
    {
      // Stored as ISO/UTC; rendered in พ.ศ. with Thai month names at the UI layer later.
      name: 'startDate',
      type: 'date',
      label: 'วันที่เริ่ม',
      admin: { description: BE_HINT },
    },
    {
      // Stored as ISO/UTC; rendered in พ.ศ. with Thai month names at the UI layer later.
      name: 'endDate',
      type: 'date',
      label: 'วันที่สิ้นสุด',
      admin: { description: BE_HINT },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: false,
      label: 'ภาคเรียนที่ใช้งานอยู่',
    },
  ],
}
