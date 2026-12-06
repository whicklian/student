import React, { useState } from 'react'
import { CheckSquare, KeyRound, Shield, Square, UserCheck, UserPlus } from 'lucide-react'
import type { NavTab } from '../components/Layout'
import type { PortalRole } from '../config/portals'
import { ALL_PERMISSIONS, loadRbacMatrix, saveRbacMatrix, type Permission } from '../config/rbac'
import type { RealtimeEvent } from '../hooks/useRealtimeEvents'
import { DashboardPage } from '../pages/DashboardPage'
import { DocumentsPage } from '../pages/DocumentsPage'
import { ExamsPage } from '../pages/ExamsPage'
import { FinancePage } from '../pages/FinancePage'
import { GraduationPage } from '../pages/GraduationPage'
import { InstitutionalPage } from '../pages/InstitutionalPage'
import { ProgressionPage } from '../pages/ProgressionPage'
import { RegistrationPage } from '../pages/RegistrationPage'
import { StudentsPage } from '../pages/StudentsPage'

interface Props {
  activeTab: string
  events: RealtimeEvent[]
  onNavigate: (tab: NavTab) => void
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

const ROLES: PortalRole[] = ['STUDENT', 'LECTURER', 'DEAN', 'REGISTRAR', 'FINANCE', 'ADMIN']

export const AdminWorkspace: React.FC<Props> = ({ activeTab, events, onNavigate, notify, refreshKey }) => {
  const [rbac, setRbac] = useState<Record<PortalRole, Permission[]>>(() => loadRbacMatrix())
  const [contentQueue, setContentQueue] = useState([
    { id: 'cnt1', source: 'School of Computing (SCI)', title: '2025/2026 Orientation Schedule Update', status: 'PENDING' },
    { id: 'cnt2', source: 'Finance Office', title: 'Updated M-Pesa Paybill Fee Payment Guide', status: 'PENDING' },
  ])
  const [userSearch, setUserSearch] = useState('')
  const [users, setUsers] = useState([
    { id: 'u1', username: 'SIT/B/01-00123/2025', name: 'Wanjiku Kamau', role: 'STUDENT' as PortalRole, active: true },
    { id: 'u2', username: 'LEC/SCI/0142', name: 'Dr. Samuel Ochieng', role: 'LECTURER' as PortalRole, active: true },
    { id: 'u3', username: 'DEAN/SCI/001', name: 'Dr. Kelvin Omieno', role: 'DEAN' as PortalRole, active: true },
    { id: 'u4', username: 'REG/MMUST/001', name: 'Prof. Academic Registrar', role: 'REGISTRAR' as PortalRole, active: true },
    { id: 'u5', username: 'FIN/MMUST/008', name: 'CPA Jane Wambui', role: 'FINANCE' as PortalRole, active: true },
  ])
  const [newUser, setNewUser] = useState({ username: '', name: '', role: 'LECTURER' as PortalRole })

  const togglePermission = (role: PortalRole, perm: Permission) => {
    setRbac((prev) => {
      const current = prev[role] || []
      const exists = current.includes(perm)
      const next = {
        ...prev,
        [role]: exists ? current.filter((p) => p !== perm) : [...current, perm],
      }
      saveRbacMatrix(next)
      return next
    })
    notify('info', `Saved RBAC permission ${perm} for ${role} (active immediately across portals).`)
  }

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newUser.username.trim() || !newUser.name.trim()) return
    setUsers((prev) => [{ id: String(Date.now()), ...newUser, active: true }, ...prev])
    setNewUser({ username: '', name: '', role: 'LECTURER' })
    notify('success', `Account ${newUser.username} created with role ${newUser.role}.`)
  }

  const toggleActive = (id: string) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, active: !u.active } : u)))
    notify('info', 'User account status updated.')
  }

  if (activeTab === 'dashboard') return <DashboardPage events={events} onNavigate={onNavigate} refreshKey={refreshKey} />
  if (activeTab === 'institutional') return <InstitutionalPage notify={notify} refreshKey={refreshKey} />
  if (activeTab === 'students') return <StudentsPage notify={notify} refreshKey={refreshKey} />
  if (activeTab === 'registration') return <RegistrationPage notify={notify} refreshKey={refreshKey} />
  if (activeTab === 'exams') return <ExamsPage notify={notify} refreshKey={refreshKey} />
  if (activeTab === 'progression') return <ProgressionPage notify={notify} refreshKey={refreshKey} />
  if (activeTab === 'documents') return <DocumentsPage notify={notify} refreshKey={refreshKey} />
  if (activeTab === 'finance') return <FinancePage notify={notify} refreshKey={refreshKey} />
  if (activeTab === 'graduation') return <GraduationPage notify={notify} refreshKey={refreshKey} />

  // Dedicated RBAC & User Management View
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <Shield className="w-6 h-6 text-[#003366]" />
        <div>
          <h2 className="text-xl font-bold text-slate-900">User Management &amp; Role-Based Access Control (RBAC)</h2>
          <p className="text-xs text-slate-500">
            Manage portal accounts across all ranks and configure the live RBAC permissions matrix.
          </p>
        </div>
      </div>

      {/* User Management */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#003366]" /> Institutional Accounts ({users.length})
            </h3>
            <input
              placeholder="Search users..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              className="px-2.5 py-1 border border-slate-300 rounded-lg text-xs"
            />
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            {users
              .filter(
                (u) =>
                  u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                  u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
                  u.role.toLowerCase().includes(userSearch.toLowerCase()),
              )
              .map((u) => (
              <div key={u.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-[#003366] mr-2">{u.username}</span>
                  <span className="font-semibold">{u.name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">{u.role}</span>
                  <button
                    onClick={() => notify('success', `Password reset link sent for ${u.username}.`)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-xs hover:bg-slate-50 cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3" /> Reset PW
                  </button>
                  <button
                    onClick={() => toggleActive(u.id)}
                    className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${u.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}
                  >
                    {u.active ? 'ACTIVE' : 'DISABLED'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleCreateUser} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 h-fit">
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-[#1B7A3E]" /> Provision Portal Account
          </h3>
          <input
            required
            placeholder="Username / PF / Reg No"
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
          <select
            value={newUser.role}
            onChange={(e) => setNewUser({ ...newUser, role: e.target.value as PortalRole })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <button className="w-full py-2 rounded-lg bg-[#003366] text-white text-xs font-bold cursor-pointer">
            Create Account
          </button>
        </form>
      </div>

      {/* Content Approval Workflow */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
        <h3 className="font-bold text-slate-800">Content Approval Workflow (Department Submissions)</h3>
        <div className="space-y-2">
          {contentQueue.map((item) => (
            <div key={item.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold text-slate-900">{item.title}</div>
                <div className="text-slate-500">Submitted by: {item.source}</div>
              </div>
              {item.status === 'PENDING' ? (
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      setContentQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'PUBLISHED' } : x)))
                      notify('success', `Published "${item.title}" to the university portal.`)
                    }}
                    className="px-3 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer"
                  >
                    Approve &amp; Publish
                  </button>
                  <button
                    onClick={() => {
                      setContentQueue((q) => q.map((x) => (x.id === item.id ? { ...x, status: 'REJECTED' } : x)))
                      notify('info', `Rejected "${item.title}".`)
                    }}
                    className="px-3 py-1 rounded bg-red-600 text-white font-bold cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              ) : (
                <span className="font-bold px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800">{item.status}</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Live RBAC Matrix */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs overflow-x-auto">
        <h3 className="font-bold text-slate-800 mb-3">Live Role-Based Access Control (RBAC) Matrix</h3>
        <table className="w-full text-xs text-left">
          <thead className="uppercase text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-2 pr-4">Permission / Capability</th>
              {ROLES.map((r) => (
                <th key={r} className="py-2 px-2 text-center">{r}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ALL_PERMISSIONS.map((perm) => (
              <tr key={perm.key}>
                <td className="py-2 pr-4">
                  <span className="font-semibold text-slate-800">{perm.label}</span>
                  <span className="ml-2 text-[10px] font-mono text-slate-400">{perm.key}</span>
                </td>
                {ROLES.map((role) => {
                  const granted = (rbac[role] || []).includes(perm.key)
                  return (
                    <td key={role} className="py-2 px-2 text-center">
                      <button
                        onClick={() => togglePermission(role, perm.key)}
                        className="inline-flex items-center justify-center cursor-pointer"
                        title={`Toggle ${perm.key} for ${role}`}
                      >
                        {granted ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300" />
                        )}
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
