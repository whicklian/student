/**
 * Role-Based Access Control (RBAC) Matrix for the MMUST University Portal.
 * Defines explicit permissions per role before rendering any workspace widget or tool.
 */

import type { PortalRole } from './portals'

export type Permission =
  | 'student.todo'
  | 'student.register_units'
  | 'student.view_own_grades'
  | 'student.pay_fees'
  | 'student.documents'
  | 'student.support_ticket'
  | 'lecturer.courses_materials'
  | 'lecturer.gradebook'
  | 'lecturer.attendance'
  | 'lecturer.announcements'
  | 'dean.college_kpis'
  | 'dean.faculty_directory'
  | 'dean.special_exam_approve'
  | 'dean.news_approval'
  | 'dean.policies'
  | 'registrar.admissions'
  | 'registrar.publish_results'
  | 'registrar.progression'
  | 'registrar.graduation'
  | 'finance.invoicing'
  | 'finance.payments'
  | 'admin.user_management'
  | 'admin.rbac_matrix'
  | 'admin.content_approval'
  | 'admin.system_telemetry'

export interface PermissionMeta {
  key: Permission
  label: string
  category: string
}

export const ALL_PERMISSIONS: PermissionMeta[] = [
  { key: 'student.todo', label: 'Personal To-Do & Alerts', category: 'Student' },
  { key: 'student.register_units', label: 'Self Unit Registration', category: 'Student' },
  { key: 'student.view_own_grades', label: 'Own Grades & Transcript', category: 'Student' },
  { key: 'student.pay_fees', label: 'View Own Fees & Pay Now', category: 'Student' },
  { key: 'student.documents', label: 'Document Checklist & Print', category: 'Student' },
  { key: 'student.support_ticket', label: 'Support Requests', category: 'Student' },
  { key: 'lecturer.courses_materials', label: 'Course Syllabus & Notes', category: 'Lecturer' },
  { key: 'lecturer.gradebook', label: 'Class Gradebook & CSV', category: 'Lecturer' },
  { key: 'lecturer.attendance', label: 'Attendance Roster', category: 'Lecturer' },
  { key: 'lecturer.announcements', label: 'Class Announcements', category: 'Lecturer' },
  { key: 'dean.college_kpis', label: 'School KPIs & Retention', category: 'Dean' },
  { key: 'dean.faculty_directory', label: 'Faculty & Staff Directory', category: 'Dean' },
  { key: 'dean.special_exam_approve', label: 'Special Exam Approvals', category: 'Dean' },
  { key: 'dean.news_approval', label: 'School News & Events', category: 'Dean' },
  { key: 'dean.policies', label: 'Committees & Policy Docs', category: 'Dean' },
  { key: 'registrar.admissions', label: 'Admissions & Holds', category: 'Registrar' },
  { key: 'registrar.publish_results', label: 'Senate Result Publication', category: 'Registrar' },
  { key: 'registrar.progression', label: 'Senate Progression Engine', category: 'Registrar' },
  { key: 'registrar.graduation', label: '7-Point Graduation Audits', category: 'Registrar' },
  { key: 'finance.invoicing', label: 'Fee Structures & Invoicing', category: 'Finance' },
  { key: 'finance.payments', label: 'Payment Verification', category: 'Finance' },
  { key: 'admin.user_management', label: 'User & Role Management', category: 'Admin' },
  { key: 'admin.rbac_matrix', label: 'RBAC Policy Matrix', category: 'Admin' },
  { key: 'admin.content_approval', label: 'Content Approval Queue', category: 'Admin' },
  { key: 'admin.system_telemetry', label: 'Redis, P99 & Audit Logs', category: 'Admin' },
]

export const DEFAULT_RBAC_MATRIX: Record<PortalRole, Permission[]> = {
  STUDENT: [
    'student.todo',
    'student.register_units',
    'student.view_own_grades',
    'student.pay_fees',
    'student.documents',
    'student.support_ticket',
  ],
  LECTURER: [
    'lecturer.courses_materials',
    'lecturer.gradebook',
    'lecturer.attendance',
    'lecturer.announcements',
  ],
  DEAN: [
    'dean.college_kpis',
    'dean.faculty_directory',
    'dean.special_exam_approve',
    'dean.news_approval',
    'dean.policies',
  ],
  REGISTRAR: [
    'registrar.admissions',
    'registrar.publish_results',
    'registrar.progression',
    'registrar.graduation',
    'student.documents',
  ],
  FINANCE: [
    'finance.invoicing',
    'finance.payments',
    'registrar.graduation',
  ],
  ADMIN: ALL_PERMISSIONS.map((p) => p.key),
}

const RBAC_STORAGE_KEY = 'mmust_rbac_matrix_v1'

export function loadRbacMatrix(): Record<PortalRole, Permission[]> {
  try {
    const raw = localStorage.getItem(RBAC_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return { ...DEFAULT_RBAC_MATRIX, ...parsed }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_RBAC_MATRIX
}

export function saveRbacMatrix(matrix: Record<PortalRole, Permission[]>): void {
  try {
    localStorage.setItem(RBAC_STORAGE_KEY, JSON.stringify(matrix))
  } catch {
    // ignore storage errors
  }
}

export function hasPermission(role: PortalRole, permission: Permission, matrix?: Record<PortalRole, Permission[]>): boolean {
  const active = matrix || loadRbacMatrix()
  return (active[role] || []).includes(permission)
}
