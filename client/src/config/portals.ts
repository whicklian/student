import type { NavTab } from '../components/Layout'

export type PortalRole = 'STUDENT' | 'LECTURER' | 'DEAN' | 'REGISTRAR' | 'FINANCE' | 'ADMIN'

export interface PortalConfig {
  path: string
  role: PortalRole
  title: string
  subtitle: string
  badgeLabel: string
  credentialLabel: string
  defaultUsername: string
  defaultDisplayName: string
  accentGradient: string
  allowedTabs: NavTab[]
  defaultTab: NavTab
}

export const PORTAL_CONFIGS: Record<PortalRole, PortalConfig> = {
  STUDENT: {
    path: '/',
    role: 'STUDENT',
    title: 'Student Self-Service Portal',
    subtitle: 'Register Your Semester Units, View Published Results, Apply for Special/Supp Exams, Check Fees & Print ID/Exam Card/Transcript',
    badgeLabel: 'STUDENT PORTAL',
    credentialLabel: 'Student Registration Number',
    defaultUsername: 'SIT/B/01-00123/2025',
    defaultDisplayName: 'Wanjiku Kamau',
    accentGradient: 'from-[#003366] via-[#00558C] to-[#007BB6]',
    allowedTabs: ['dashboard', 'registration', 'exams', 'documents', 'finance'],
    defaultTab: 'dashboard',
  },
  LECTURER: {
    path: '/lecturer',
    role: 'LECTURER',
    title: 'Lecturer & Examinations Portal',
    subtitle: 'Teaching Management, Weighted CAT/Exam Gradebook, Attendance Analytics, Course Materials & Class Communication',
    badgeLabel: 'LECTURER PORTAL',
    credentialLabel: 'Lecturer Staff PF Number',
    defaultUsername: 'LEC/SCI/0142',
    defaultDisplayName: 'Dr. Samuel Ochieng',
    accentGradient: 'from-[#0F3D5E] via-[#155E75] to-[#0E7490]',
    allowedTabs: ['lecturer_home', 'grading', 'attendance', 'courses', 'comms'],
    defaultTab: 'lecturer_home',
  },
  DEAN: {
    path: '/dean',
    role: 'DEAN',
    title: 'Dean of School Administration Portal',
    subtitle: 'Review & Approve Special Exam Applications, Manage School Departments & Monitor Pass Rates',
    badgeLabel: 'DEAN PORTAL',
    credentialLabel: 'Dean Staff PF Number',
    defaultUsername: 'DEAN/SCI/001',
    defaultDisplayName: 'Dr. Kelvin Omieno (Dean, SCI)',
    accentGradient: 'from-[#2E1065] via-[#4C1D95] to-[#003366]',
    allowedTabs: ['special_approvals', 'institutional'],
    defaultTab: 'special_approvals',
  },
  REGISTRAR: {
    path: '/registrar',
    role: 'REGISTRAR',
    title: 'Office of the Academic Registrar (Senate)',
    subtitle: 'Student Admissions, Programmes, Official Result Publication, Senate Progression Engine & 7-Point Graduation Audits',
    badgeLabel: 'REGISTRAR PORTAL',
    credentialLabel: 'Registrar Staff PF Number',
    defaultUsername: 'REG/MMUST/001',
    defaultDisplayName: 'Prof. Academic Registrar',
    accentGradient: 'from-[#002248] via-[#003366] to-[#1B7A3E]',
    allowedTabs: ['dashboard', 'institutional', 'students', 'publish', 'progression', 'documents', 'graduation'],
    defaultTab: 'dashboard',
  },
  FINANCE: {
    path: '/finance',
    role: 'FINANCE',
    title: 'Finance & Student Accounts Portal',
    subtitle: 'Fee Structures, KES Invoicing, M-Pesa/Bank Reconciliation & Financial Clearance',
    badgeLabel: 'FINANCE PORTAL',
    credentialLabel: 'Finance Officer PF Number',
    defaultUsername: 'FIN/MMUST/008',
    defaultDisplayName: 'CPA Jane Wambui (Finance)',
    accentGradient: 'from-[#064E3B] via-[#047857] to-[#003366]',
    allowedTabs: ['finance', 'graduation'],
    defaultTab: 'finance',
  },
  ADMIN: {
    path: '/admin',
    role: 'ADMIN',
    title: 'System Administrator & VC Command Center',
    subtitle: 'User Management, Live RBAC Matrix, Academic Structure, Content Approvals, Audit Logs & Real-Time Redis/P99 Telemetry',
    badgeLabel: 'SYSTEM ADMIN',
    credentialLabel: 'Administrator Username',
    defaultUsername: 'ADMIN/MMUST/001',
    defaultDisplayName: 'Chief ICT Administrator',
    accentGradient: 'from-[#111827] via-[#002B5B] to-[#007BB6]',
    allowedTabs: ['admin_home', 'admin_users', 'admin_rbac', 'admin_structure', 'admin_content', 'admin_reports'],
    defaultTab: 'admin_home',
  },
}

export function resolvePortalFromPath(pathname: string): PortalConfig {
  const clean = pathname.replace(/\/+$/, '').toLowerCase() || '/'
  if (clean === '/lecturer') return PORTAL_CONFIGS.LECTURER
  if (clean === '/dean') return PORTAL_CONFIGS.DEAN
  if (clean === '/registrar') return PORTAL_CONFIGS.REGISTRAR
  if (clean === '/finance') return PORTAL_CONFIGS.FINANCE
  if (clean === '/admin') return PORTAL_CONFIGS.ADMIN
  return PORTAL_CONFIGS.STUDENT
}
