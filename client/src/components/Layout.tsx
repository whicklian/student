import React from 'react'
import {
  Activity,
  Award,
  BookOpen,
  Building2,
  ClipboardCheck,
  CreditCard,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Radio,
  Sparkles,
  Users,
} from 'lucide-react'
import type { PortalSession } from '../pages/LoginPage'

export type NavTab =
  | 'dashboard'
  | 'lecturer_home'
  | 'admin_home'
  | 'admin_users'
  | 'admin_rbac'
  | 'admin_structure'
  | 'admin_content'
  | 'admin_reports'
  | 'rbac'
  | 'institutional'
  | 'students'
  | 'registration'
  | 'exams'
  | 'grading'
  | 'attendance'
  | 'courses'
  | 'comms'
  | 'special_approvals'
  | 'publish'
  | 'progression'
  | 'documents'
  | 'finance'
  | 'graduation'

interface LayoutProps {
  session: PortalSession
  allowedTabs: NavTab[]
  portalTitle: string
  onLogout: () => void
  activeTab: NavTab
  onTabChange: (tab: NavTab) => void
  connected: boolean
  onSeedMmust: () => void
  seeding: boolean
  toast: { type: 'success' | 'error' | 'info'; message: string } | null
  onClearToast: () => void
  children: React.ReactNode
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Overview & Live Feed', icon: LayoutDashboard },
  { id: 'lecturer_home', label: 'Faculty Dashboard', icon: LayoutDashboard },
  { id: 'admin_home', label: 'System Command Center', icon: LayoutDashboard },
  { id: 'admin_users', label: 'User Management', icon: Users },
  { id: 'admin_rbac', label: 'RBAC Policy Matrix', icon: ClipboardCheck },
  { id: 'admin_structure', label: 'Academic Structure', icon: Building2 },
  { id: 'admin_content', label: 'Content Approvals', icon: FileText },
  { id: 'admin_reports', label: 'Audit & System Reports', icon: Activity },
  { id: 'rbac', label: 'Users & RBAC Matrix', icon: Users },
  { id: 'institutional', label: 'Schools & Programmes', icon: Building2 },
  { id: 'students', label: 'Admissions & Holds', icon: Users },
  { id: 'registration', label: 'My Unit Registration', icon: BookOpen },
  { id: 'grading', label: 'Gradebook & Marks', icon: ClipboardCheck },
  { id: 'attendance', label: 'Attendance Roster', icon: Users },
  { id: 'courses', label: 'Courses & Materials', icon: BookOpen },
  { id: 'comms', label: 'Comms & Exam Desk', icon: Activity },
  { id: 'special_approvals', label: 'Special Exam Approvals', icon: ClipboardCheck },
  { id: 'publish', label: 'Publish Official Results', icon: ClipboardCheck },
  { id: 'exams', label: 'Results, Supp & Special', icon: ClipboardCheck },
  { id: 'progression', label: 'Progression & Standing', icon: Award },
  { id: 'documents', label: 'Transcript, Exam & ID', icon: FileText },
  { id: 'finance', label: 'Fees & Clearance', icon: CreditCard },
  { id: 'graduation', label: 'Graduation & Reports', icon: GraduationCap },
]

export const Layout: React.FC<LayoutProps> = ({
  session,
  allowedTabs,
  portalTitle,
  onLogout,
  activeTab,
  onTabChange,
  connected,
  onSeedMmust,
  seeding,
  toast,
  onClearToast,
  children,
}) => {
  const visibleNavItems = NAV_ITEMS.filter((item) => allowedTabs.includes(item.id))
  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900">
      {/* Official MMUST Navy Sidebar */}
      <aside className="w-72 bg-[#002248] text-white flex flex-col shrink-0 shadow-xl border-r border-[#D4AF37]/30">
        {/* MMUST Crest & Branding */}
        <div className="p-5 border-b border-white/10 flex items-center gap-3.5 bg-gradient-to-b from-[#002B5B] to-[#001D3D]">
          <img
            src="/static/mmust-logo.png"
            alt="MMUST Official Crest"
            className="w-12 h-14 object-contain drop-shadow-md shrink-0"
          />
          <div className="min-w-0">
            <div className="text-xs font-bold tracking-widest text-[#F5D061] uppercase">MMUST Portal</div>
            <div className="font-serif-institutional text-sm font-bold leading-snug text-white">
              Masinde Muliro University
            </div>
            <div className="text-[11px] text-slate-300 truncate">Science &amp; Technology</div>
          </div>
        </div>

        {/* Navigation Links (Filtered by Role / Rank) */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleNavItems.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#D4AF37] text-[#001B3A] shadow-md font-semibold'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Bottom Status & Seeder */}
        <div className="p-4 border-t border-white/10 space-y-3 bg-[#001A36]">
          <button
            onClick={onSeedMmust}
            disabled={seeding}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-[#1B7A3E] hover:bg-[#166634] text-white transition cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {seeding ? 'Seeding MMUST...' : 'Seed MMUST Demo Data'}
          </button>
          <div className="flex items-center justify-between text-[11px] text-slate-300">
            <span className="flex items-center gap-1.5">
              <Radio className={`w-3.5 h-3.5 ${connected ? 'text-emerald-400 animate-pulse' : 'text-amber-400'}`} />
              {connected ? 'Real-Time SSE Live' : 'Reconnecting...'}
            </span>
            <a
              href="http://localhost:8000/docs"
              target="_blank"
              rel="noreferrer"
              className="text-[#F5D061] hover:underline flex items-center gap-1"
            >
              <FileSpreadsheet className="w-3 h-3" />
              Swagger
            </a>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Institutional Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-20 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#002B5B] text-[#F5D061]">
              {session.role} · {session.portalPath}
            </span>
            <h1 className="text-base font-bold text-slate-800 hidden sm:block">
              {portalTitle}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
                connected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              {connected ? 'Live Sync Active' : 'Offline'}
            </span>
            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="text-right">
                <div className="text-xs font-bold text-slate-800 leading-tight">{session.displayName}</div>
                <div className="text-[11px] font-mono text-slate-500">{session.username}</div>
              </div>
              <button
                onClick={onLogout}
                title="Switch Role / Sign Out"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-red-50 hover:text-red-700 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </header>

        {/* Global Toast Alert */}
        {toast && (
          <div className="px-6 pt-4">
            <div
              className={`flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium border shadow-xs ${
                toast.type === 'error'
                  ? 'bg-red-50 text-red-800 border-red-200'
                  : toast.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-blue-50 text-blue-800 border-blue-200'
              }`}
            >
              <span>{toast.message}</span>
              <button onClick={onClearToast} className="ml-4 text-xs underline cursor-pointer">
                Dismiss
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-6 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}
