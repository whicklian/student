import React, { useEffect, useState } from 'react'
import {
  Activity,
  Building2,
  CheckCircle2,
  CheckSquare,
  Download,
  FileCheck,
  Gauge,
  KeyRound,
  Megaphone,
  Radio,
  RotateCcw,
  Search,
  Server,
  Shield,
  Square,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react'
import { api } from '../api/client'
import type { NavTab } from '../components/Layout'
import type { PortalRole } from '../config/portals'
import {
  ALL_PERMISSIONS,
  DEFAULT_RBAC_MATRIX,
  loadRbacMatrix,
  saveRbacMatrix,
  type Permission,
} from '../config/rbac'
import type { RealtimeEvent } from '../hooks/useRealtimeEvents'
import { InstitutionalPage } from '../pages/InstitutionalPage'

interface Props {
  activeTab: string
  events: RealtimeEvent[]
  onNavigate: (tab: NavTab) => void
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

const ROLES: PortalRole[] = ['STUDENT', 'LECTURER', 'DEAN', 'REGISTRAR', 'FINANCE', 'ADMIN']

interface PortalAccount {
  id: string
  username: string
  name: string
  role: PortalRole
  email: string
  active: boolean
  source: 'STAFF' | 'STUDENT_DB'
}

export const AdminWorkspace: React.FC<Props> = ({ activeTab, events, onNavigate, notify, refreshKey }) => {
  const [health, setHealth] = useState<any>(null)
  const [metrics, setMetrics] = useState<any>(null)
  const [reports, setReports] = useState<{ academic?: any; financial?: any; progression?: any; graduation?: any }>({})
  const [stressRunning, setStressRunning] = useState(false)
  const [lastBench, setLastBench] = useState<{ n: number; p50: number; p95: number; p99: number; pass: boolean } | null>(null)

  // Live RBAC Matrix (persisted in localStorage)
  const [rbac, setRbac] = useState<Record<PortalRole, Permission[]>>(() => loadRbacMatrix())
  const [rbacCategory, setRbacCategory] = useState<string>('ALL')

  // Users (Staff + synced real Students from Backend!)
  const [staffAccounts, setStaffAccounts] = useState<PortalAccount[]>([
    { id: 'u-lec', username: 'LEC/SCI/0142', name: 'Dr. Samuel Ochieng', role: 'LECTURER', email: 's.ochieng@mmust.ac.ke', active: true, source: 'STAFF' },
    { id: 'u-dean', username: 'DEAN/SCI/001', name: 'Dr. Kelvin Omieno', role: 'DEAN', email: 'dean.sci@mmust.ac.ke', active: true, source: 'STAFF' },
    { id: 'u-reg', username: 'REG/MMUST/001', name: 'Prof. Academic Registrar', role: 'REGISTRAR', email: 'registrar@mmust.ac.ke', active: true, source: 'STAFF' },
    { id: 'u-fin', username: 'FIN/MMUST/008', name: 'CPA Jane Wambui', role: 'FINANCE', email: 'finance@mmust.ac.ke', active: true, source: 'STAFF' },
    { id: 'u-adm', username: 'ADMIN/MMUST/001', name: 'Chief ICT Administrator', role: 'ADMIN', email: 'ict.admin@mmust.ac.ke', active: true, source: 'STAFF' },
  ])
  const [studentAccounts, setStudentAccounts] = useState<PortalAccount[]>([])
  const [userSearch, setUserSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<string>('ALL')
  const [newUser, setNewUser] = useState({ username: '', name: '', email: '', role: 'LECTURER' as PortalRole })

  // Content Approval & Broadcast Workflow
  const [contentQueue, setContentQueue] = useState([
    { id: 'cnt1', source: 'School of Computing (SCI)', category: 'Academic Notice', title: '2025/2026 Semester 1 Orientation & Lab Allocation', submittedAt: 'Today 09:15', status: 'PENDING' },
    { id: 'cnt2', source: 'Finance Office', category: 'Fee Guide', title: 'Updated M-Pesa Paybill & Bank Slip Reconciliation Guide', submittedAt: 'Today 08:40', status: 'PENDING' },
    { id: 'cnt3', source: 'Office of the Registrar', category: 'Senate Notice', title: 'Special & Supplementary Examination Timetable Published', submittedAt: 'Yesterday', status: 'PUBLISHED' },
  ])
  const [broadcastText, setBroadcastText] = useState('')
  const [broadcasts, setBroadcasts] = useState<{ id: string; text: string; time: string }[]>([])

  // Audit filter
  const [auditSearch, setAuditSearch] = useState('')
  const [auditTypeFilter, setAuditTypeFilter] = useState('ALL')

  const loadTelemetry = async () => {
    try {
      const [h, m, stds, acad, fin, prog, grad] = await Promise.all([
        api.health(),
        api.getMetrics(),
        api.listStudents(),
        api.getAcademicReport(),
        api.getFinancialReport(),
        api.getProgressionReport(),
        api.getGraduationReport(),
      ])
      setHealth(h)
      setMetrics(m)
      setReports({ academic: acad, financial: fin, progression: prog, graduation: grad })
      setStudentAccounts(
        stds.map((s) => ({
          id: s.id,
          username: s.registration_number,
          name: `${s.first_name} ${s.last_name}`,
          role: 'STUDENT' as PortalRole,
          email: s.email,
          active: s.student_status === 'ACTIVE',
          source: 'STUDENT_DB' as const,
        })),
      )
    } catch {
      // ignore transient telemetry error
    }
  }

  useEffect(() => {
    loadTelemetry()
    const timer = setInterval(loadTelemetry, 5000) // Auto-refresh telemetry every 5s
    return () => clearInterval(timer)
  }, [refreshKey, events.length])

  // Real-Time In-Browser P99 Load Probe (50 concurrent API calls)
  const handleRunLiveP99Probe = async () => {
    setStressRunning(true)
    const endpoints = ['/api/v1/health', '/api/v1/schools', '/api/v1/students', '/api/v1/events/recent', '/api/v1/metrics']
    const N = 50
    try {
      const durations = await Promise.all(
        Array.from({ length: N }, async (_, i) => {
          const t0 = performance.now()
          await fetch(endpoints[i % endpoints.length])
          return performance.now() - t0
        }),
      )
      durations.sort((a, b) => a - b)
      const p50 = Number(durations[Math.floor(0.5 * N) - 1].toFixed(2))
      const p95 = Number(durations[Math.floor(0.95 * N) - 1].toFixed(2))
      const p99 = Number(durations[Math.ceil(0.99 * N) - 1].toFixed(2))
      const pass = p99 <= 100
      setLastBench({ n: N, p50, p95, p99, pass })
      await loadTelemetry()
      notify(pass ? 'success' : 'error', `Live P99 Probe (${N} concurrent calls): P50=${p50}ms · P95=${p95}ms · P99=${p99}ms (${pass ? 'PASS' : 'BREACH'})`)
    } catch (err: any) {
      notify('error', err.message)
    } finally {
      setStressRunning(false)
    }
  }

  const togglePermission = (role: PortalRole, perm: Permission) => {
    setRbac((prev) => {
      const current = prev[role] || []
      const exists = current.includes(perm)
      const next = { ...prev, [role]: exists ? current.filter((p) => p !== perm) : [...current, perm] }
      saveRbacMatrix(next)
      return next
    })
    notify('info', `RBAC updated: ${perm} for ${role}.`)
  }

  const handleResetRbac = () => {
    setRbac(DEFAULT_RBAC_MATRIX)
    saveRbacMatrix(DEFAULT_RBAC_MATRIX)
    notify('success', 'RBAC policy matrix restored to MMUST institutional defaults.')
  }

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newUser.username.trim() || !newUser.name.trim()) return
    setStaffAccounts((prev) => [
      {
        id: `u-${Date.now()}`,
        username: newUser.username.trim().toUpperCase(),
        name: newUser.name.trim(),
        role: newUser.role,
        email: newUser.email.trim() || `${newUser.username.toLowerCase()}@mmust.ac.ke`,
        active: true,
        source: 'STAFF',
      },
      ...prev,
    ])
    notify('success', `Provisioned ${newUser.role} account: ${newUser.username.toUpperCase()}`)
    setNewUser({ username: '', name: '', email: '', role: 'LECTURER' })
  }

  const handleDeleteUser = async (u: PortalAccount) => {
    if (u.username === 'ADMIN/MMUST/001') {
      notify('error', 'Primary System Administrator account cannot be deleted.')
      return
    }
    if (!window.confirm(`Permanently delete user ${u.name} (${u.username})?`)) return

    if (u.source === 'STUDENT_DB') {
      try {
        await api.deleteStudent(u.id)
        setStudentAccounts((prev) => prev.filter((x) => x.id !== u.id))
        notify('success', `Deleted student account ${u.username} from backend in real time.`)
        loadTelemetry()
      } catch (err: any) {
        notify('error', err.message)
      }
    } else {
      setStaffAccounts((prev) => prev.filter((x) => x.id !== u.id))
      notify('success', `Deleted staff account ${u.username}.`)
    }
  }

  const handleExportAuditCsv = () => {
    const header = 'Timestamp,EventType,EntityType,EntityID,Summary\n'
    const body = events
      .map((e) => `${e.timestamp},${e.event_type},${e.entity_type},${e.entity_id},"${e.summary.replace(/"/g, '""')}"`)
      .join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `MMUST_Audit_Logs_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    notify('success', 'Audit logs exported to CSV.')
  }

  const allAccounts = [...staffAccounts, ...studentAccounts]

  // =========================================================================
  // TAB 1: SYSTEM COMMAND CENTER (admin_home)
  // =========================================================================
  if (activeTab === 'admin_home') {
    const counts = health?.repository_counts || {}
    return (
      <div className="space-y-6">
        {/* Executive ICT & VC Telemetry Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#002B5B] to-[#007BB6] text-white p-6 shadow-lg border-b-4 border-[#D4AF37] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <img src="/static/mmust-logo.png" alt="MMUST Logo" className="w-16 h-16 object-contain bg-white rounded-full p-1 shadow-md shrink-0" />
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#F7DC6F]">
                Masinde Muliro University · Real-Time ICT Command Center
              </div>
              <h2 className="font-serif-institutional text-2xl font-bold mt-0.5">
                System Health, Redis Pub/Sub &amp; P99 SLA Monitor
              </h2>
              <p className="text-xs text-blue-100 mt-1">
                Auto-refreshing every 5 seconds · Live SSE connected · Storage: <strong>{health?.storage_backend || 'in_memory'}</strong> · Uptime: <strong>{health?.uptime_seconds ?? 0}s</strong>
              </p>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-xl p-4 border border-white/15 text-xs space-y-2 min-w-72">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#F7DC6F] uppercase flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 animate-pulse text-emerald-400" /> Redis &amp; Latency SLA
              </span>
              <button
                onClick={handleRunLiveP99Probe}
                disabled={stressRunning}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#D4AF37] hover:bg-[#c5a028] text-[#001B3A] font-bold text-[11px] cursor-pointer disabled:opacity-60"
              >
                <Zap className="w-3 h-3" /> {stressRunning ? 'Testing...' : 'Run P99 Test'}
              </button>
            </div>
            <div className="flex justify-between">
              <span className="text-blue-100">Redis Broker</span>
              <span className={`font-bold ${metrics?.redis?.connected ? 'text-emerald-300' : 'text-amber-300'}`}>
                {metrics?.redis?.connected ? `CONNECTED (${metrics.redis.ping_ms}ms)` : 'FALLBACK'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-blue-100">Server P50 / P95 / P99</span>
              <span className="font-mono font-bold">
                {metrics?.latency?.p50_ms ?? 0} / {metrics?.latency?.p95_ms ?? 0} / {metrics?.latency?.p99_ms ?? 0}ms
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-blue-100">SLA Status (&le;100ms)</span>
              <span className={`font-bold ${metrics?.latency?.p99_sla_passed !== false ? 'text-emerald-300' : 'text-red-300'}`}>
                {metrics?.latency?.p99_sla_passed !== false ? 'PASS' : 'BREACH'} ({metrics?.latency?.total_requests ?? 0} reqs)
              </span>
            </div>
          </div>
        </div>

        {/* Live Browser P99 Probe Result Banner */}
        {lastBench && (
          <div className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${lastBench.pass ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-red-50 border-red-200 text-red-900'}`}>
            <div className="flex items-center gap-2 font-bold">
              <Gauge className="w-4 h-4" />
              <span>Latest Live Concurrent Probe ({lastBench.n} simultaneous HTTP requests):</span>
            </div>
            <div className="font-mono font-bold flex gap-4">
              <span>P50: {lastBench.p50}ms</span>
              <span>P95: {lastBench.p95}ms</span>
              <span>P99: {lastBench.p99}ms</span>
              <span className="px-2 py-0.5 rounded bg-emerald-600 text-white">{lastBench.pass ? 'SLA PASSED' : 'BREACH'}</span>
            </div>
          </div>
        )}

        {/* Institutional KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {[
            { label: 'Total Accounts', value: allAccounts.length, tab: 'admin_users' as NavTab, color: 'text-[#003366]' },
            { label: 'Schools', value: counts.faculties ?? 0, tab: 'admin_structure' as NavTab, color: 'text-[#007BB6]' },
            { label: 'Programmes', value: counts.programmes ?? 0, tab: 'admin_structure' as NavTab, color: 'text-indigo-700' },
            { label: 'Students', value: counts.students ?? 0, tab: 'admin_users' as NavTab, color: 'text-emerald-700' },
            { label: 'Pending Approvals', value: contentQueue.filter((c) => c.status === 'PENDING').length, tab: 'admin_content' as NavTab, color: 'text-amber-700' },
            { label: 'Fees Collected', value: `KES ${Number(reports.financial?.total_collected || 0).toLocaleString()}`, tab: 'admin_reports' as NavTab, color: 'text-teal-700' },
          ].map((k) => (
            <button
              key={k.label}
              onClick={() => onNavigate(k.tab)}
              className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-[#007BB6] transition text-left cursor-pointer"
            >
              <div className="text-[10px] uppercase font-bold text-slate-500">{k.label}</div>
              <div className={`text-xl font-bold mt-1 ${k.color}`}>{k.value}</div>
            </button>
          ))}
        </div>

        {/* Repository Health + Live Real-Time Audit Stream */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Server className="w-4 h-4 text-[#003366]" /> Live Data Repositories
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(counts).map(([repo, cnt]) => (
                <div key={repo} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex justify-between items-center">
                  <span className="capitalize text-slate-600">{repo.replace(/_/g, ' ')}</span>
                  <strong className="font-mono text-[#003366]">{String(cnt)}</strong>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" /> Live Redis Event Stream ({events.length})
              </h3>
              <button onClick={() => onNavigate('admin_reports')} className="text-xs font-bold text-[#007BB6] hover:underline cursor-pointer">
                Full Audit Logs &rarr;
              </button>
            </div>
            <div className="flex-1 max-h-80 overflow-y-auto space-y-2 pr-1">
              {events.slice(0, 15).map((ev, i) => (
                <div key={`${ev.entity_id}-${i}`} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-start justify-between gap-2 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#003366]/10 text-[#003366] mr-1.5">
                      {ev.event_type}
                    </span>
                    <span className="text-slate-800 font-medium">{ev.summary}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // TAB 2: USER MANAGEMENT (admin_users)
  // =========================================================================
  if (activeTab === 'admin_users') {
    const filteredUsers = allAccounts.filter((u) => {
      const q = userSearch.toLowerCase()
      const matchesQ = !q || u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
      const matchesRole = roleFilter === 'ALL' || u.role === roleFilter
      return matchesQ && matchesRole
    })

    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <Users className="w-6 h-6 text-[#003366]" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">Institutional User &amp; Account Management</h2>
            <p className="text-xs text-slate-500">
              Manage staff &amp; live-synced student accounts, reassign roles, reset passwords, and toggle account status.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-48">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  placeholder="Search name, Reg/PF No, or email..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold"
              >
                <option value="ALL">All Roles ({allAccounts.length})</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {filteredUsers.map((u) => (
                <div key={u.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-[#003366]">{u.username}</span>
                      <span className="font-bold text-sm text-slate-900">{u.name}</span>
                      {u.source === 'STUDENT_DB' && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Live Student DB
                        </span>
                      )}
                    </div>
                    <div className="text-slate-500 mt-0.5">{u.email}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    {u.source === 'STAFF' ? (
                      <select
                        value={u.role}
                        onChange={(e) => {
                          const nextRole = e.target.value as PortalRole
                          setStaffAccounts((prev) => prev.map((x) => (x.id === u.id ? { ...x, role: nextRole } : x)))
                          notify('info', `Reassigned ${u.username} to ${nextRole}.`)
                        }}
                        className="px-2 py-1 border border-slate-300 rounded text-xs font-bold bg-blue-50 text-blue-900"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="px-2.5 py-1 rounded bg-blue-100 text-blue-900 font-bold">STUDENT</span>
                    )}
                    <button
                      onClick={() => notify('success', `Password reset token dispatched to ${u.email}.`)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 font-semibold cursor-pointer"
                    >
                      <KeyRound className="w-3 h-3" /> Reset PW
                    </button>
                    {u.source === 'STAFF' && (
                      <button
                        onClick={() => {
                          setStaffAccounts((prev) => prev.map((x) => (x.id === u.id ? { ...x, active: !x.active } : x)))
                          notify('info', `Updated active status for ${u.username}.`)
                        }}
                        className={`px-2.5 py-1 rounded font-bold cursor-pointer ${u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}
                      >
                        {u.active ? 'ACTIVE' : 'DISABLED'}
                      </button>
                    )}
                    {u.username !== 'ADMIN/MMUST/001' && (
                      <button
                        onClick={() => handleDeleteUser(u)}
                        title={`Delete ${u.username}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 font-bold transition cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateUser} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 h-fit">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#1B7A3E]" /> Provision New Staff Account
            </h3>
            <input
              required
              placeholder="Staff PF Number (e.g. LEC/SCI/0205)"
              value={newUser.username}
              onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
            <input
              required
              placeholder="Full Name"
              value={newUser.name}
              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
            <input
              type="email"
              placeholder="Official Email (@mmust.ac.ke)"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
            <select
              value={newUser.role}
              onChange={(e) => setNewUser({ ...newUser, role: e.target.value as PortalRole })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <button className="w-full py-2.5 rounded-lg bg-[#003366] hover:bg-[#002248] text-[#F7DC6F] text-xs font-bold cursor-pointer">
              Create Portal Account
            </button>
          </form>
        </div>
      </div>
    )
  }

  // =========================================================================
  // TAB 3: LIVE RBAC POLICY MATRIX (admin_rbac)
  // =========================================================================
  if (activeTab === 'admin_rbac') {
    const categories = ['ALL', 'Student', 'Lecturer', 'Dean', 'Registrar', 'Finance', 'Admin']
    const filteredPerms = ALL_PERMISSIONS.filter((p) => rbacCategory === 'ALL' || p.category === rbacCategory)

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Shield className="w-6 h-6 text-[#003366]" />
            <div>
              <h2 className="text-xl font-bold text-slate-900">Role-Based Access Control (RBAC) Matrix</h2>
              <p className="text-xs text-slate-500">
                Changes save immediately and enforce widget visibility across /, /lecturer, /dean, /registrar, and /finance.
              </p>
            </div>
          </div>
          <button
            onClick={handleResetRbac}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setRbacCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                rbacCategory === cat ? 'bg-[#003366] text-[#F7DC6F]' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="uppercase text-slate-500 border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="py-2.5 px-3">Permission / Widget</th>
                {ROLES.map((r) => (
                  <th key={r} className="py-2.5 px-2 text-center">
                    <div>{r}</div>
                    <div className="text-[10px] font-normal text-slate-400">({(rbac[r] || []).length} granted)</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPerms.map((perm) => (
                <tr key={perm.key} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3">
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 mr-2">{perm.category}</span>
                    <span className="font-semibold text-slate-900">{perm.label}</span>
                  </td>
                  {ROLES.map((role) => {
                    const granted = (rbac[role] || []).includes(perm.key)
                    return (
                      <td key={role} className="py-2.5 px-2 text-center">
                        <button
                          onClick={() => togglePermission(role, perm.key)}
                          className="inline-flex items-center justify-center cursor-pointer"
                          title={`Toggle ${perm.key} for ${role}`}
                        >
                          {granted ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4 text-slate-300" />}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  // =========================================================================
  // TAB 4: ACADEMIC STRUCTURE (admin_structure)
  // =========================================================================
  if (activeTab === 'admin_structure') {
    return <InstitutionalPage notify={notify} refreshKey={refreshKey} />
  }

  // =========================================================================
  // TAB 5: CONTENT APPROVAL WORKFLOW & SYSTEM BROADCASTS (admin_content)
  // =========================================================================
  if (activeTab === 'admin_content') {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <FileCheck className="w-6 h-6 text-[#003366]" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">Content Approval Workflow &amp; Portal Broadcasts</h2>
            <p className="text-xs text-slate-500">Approve department submissions before publishing to student &amp; staff portals.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-800">Department Submission Queue ({contentQueue.length})</h3>
            {contentQueue.map((item) => (
              <div key={item.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-100 text-[#003366] mr-2">{item.category}</span>
                  <span className="font-bold text-sm text-slate-900">{item.title}</span>
                  <div className="text-slate-500 mt-1">Submitted by <strong>{item.source}</strong> · {item.submittedAt}</div>
                </div>
                {item.status === 'PENDING' ? (
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => {
                        setContentQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'PUBLISHED' } : x)))
                        notify('success', `Published "${item.title}" to the live MMUST portal.`)
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                    >
                      Approve &amp; Publish
                    </button>
                    <button
                      onClick={() => {
                        setContentQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'REJECTED' } : x)))
                        notify('info', `Rejected "${item.title}".`)
                      }}
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-bold cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  <span className={`font-bold px-2.5 py-1 rounded-full ${item.status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                    {item.status}
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 h-fit">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#007BB6]" /> System-Wide Broadcast
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!broadcastText.trim()) return
                setBroadcasts((prev) => [{ id: String(Date.now()), text: broadcastText.trim(), time: new Date().toLocaleTimeString() }, ...prev])
                setBroadcastText('')
                notify('success', 'System-wide banner broadcast sent to all active portals.')
              }}
              className="space-y-2.5"
            >
              <textarea
                required
                rows={3}
                placeholder="Urgent maintenance window or Senate circular..."
                value={broadcastText}
                onChange={(e) => setBroadcastText(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
              <button className="w-full py-2 rounded-lg bg-[#007BB6] text-white text-xs font-bold cursor-pointer">
                Publish Broadcast
              </button>
            </form>
            {broadcasts.map((b) => (
              <div key={b.id} className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs">
                <div className="font-semibold text-amber-900">{b.text}</div>
                <div className="text-[10px] text-amber-700 mt-0.5">Sent at {b.time}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // TAB 6: SYSTEM REPORTS & FULL AUDIT TRAIL (admin_reports)
  // =========================================================================
  const eventTypes = ['ALL', ...Array.from(new Set(events.map((e) => e.event_type)))]
  const filteredEvents = events.filter((e) => {
    const matchesType = auditTypeFilter === 'ALL' || e.event_type === auditTypeFilter
    const q = auditSearch.toLowerCase()
    const matchesQ = !q || e.summary.toLowerCase().includes(q) || e.event_type.toLowerCase().includes(q)
    return matchesType && matchesQ
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Activity className="w-6 h-6 text-[#003366]" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">System Audit Trail &amp; Institutional Reports</h2>
            <p className="text-xs text-slate-500">Live who-did-what-and-when audit logs streamed via Redis Pub/Sub + cohort analytics.</p>
          </div>
        </div>
        <button
          onClick={handleExportAuditCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-xs font-bold cursor-pointer"
        >
          <Download className="w-4 h-4" /> Export Audit CSV
        </button>
      </div>

      {/* 4-Domain Cohort Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="font-bold text-slate-500 uppercase">Academic Pass Rate</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{reports.academic?.overall_pass_rate_percent ?? 0}%</div>
          <div className="text-slate-400 mt-0.5">{reports.academic?.total_students ?? 0} students evaluated</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="font-bold text-slate-500 uppercase">Revenue Collected</div>
          <div className="text-2xl font-bold text-[#003366] mt-1">KES {Number(reports.financial?.total_collected || 0).toLocaleString()}</div>
          <div className="text-slate-400 mt-0.5">Outstanding: KES {Number(reports.financial?.total_outstanding || 0).toLocaleString()}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="font-bold text-slate-500 uppercase">Progression Audits</div>
          <div className="text-2xl font-bold text-indigo-700 mt-1">{reports.progression?.total_evaluated_students ?? 0}</div>
          <div className="text-slate-400 mt-0.5">Evaluated by Senate Engine</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="font-bold text-slate-500 uppercase">Graduation Eligible</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{reports.graduation?.eligible_count ?? 0}</div>
          <div className="text-slate-400 mt-0.5">Conditional: {reports.graduation?.conditional_count ?? 0} · Ineligible: {reports.graduation?.ineligible_count ?? 0}</div>
        </div>
      </div>

      {/* Filterable Real-Time Audit Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-56 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              placeholder="Search audit events..."
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
          </div>
          <select
            value={auditTypeFilter}
            onChange={(e) => setAuditTypeFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold"
          >
            {eventTypes.map((et) => (
              <option key={et} value={et}>{et}</option>
            ))}
          </select>
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 text-xs">
          {filteredEvents.map((ev, idx) => (
            <div key={`${ev.entity_id}-${idx}`} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded bg-[#003366]/10 text-[#003366]">{ev.event_type}</span>
                <span className="text-slate-800 font-medium">{ev.summary}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">{new Date(ev.timestamp).toLocaleString()}</span>
            </div>
          ))}
          {filteredEvents.length === 0 && <p className="text-center text-slate-400 py-8">No matching audit log entries.</p>}
        </div>
      </div>
    </div>
  )
}
