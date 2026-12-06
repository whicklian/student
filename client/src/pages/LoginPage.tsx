import React, { useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  ExternalLink,
  GraduationCap,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'

export type PortalRole = 'REGISTRAR' | 'STUDENT' | 'DEAN' | 'FINANCE'

export interface PortalSession {
  username: string
  role: PortalRole
  displayName: string
}

interface LoginPageProps {
  onLogin: (session: PortalSession) => void
  onSeedMmust: () => Promise<void>
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin, onSeedMmust }) => {
  const [role, setRole] = useState<PortalRole>('REGISTRAR')
  const [username, setUsername] = useState('REGISTRAR/MMUST/001')
  const [password, setPassword] = useState('••••••••••')
  const [loading, setLoading] = useState(false)

  const handleRoleSelect = (nextRole: PortalRole) => {
    setRole(nextRole)
    if (nextRole === 'STUDENT') setUsername('SIT/B/01-00123/2025')
    else if (nextRole === 'REGISTRAR') setUsername('REGISTRAR/MMUST/001')
    else if (nextRole === 'DEAN') setUsername('DEAN/SCI/001')
    else setUsername('FINANCE/MMUST/001')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await onSeedMmust()
    } catch {
      // ignore if already seeded
    }
    const labels: Record<PortalRole, string> = {
      REGISTRAR: 'Academic Registrar (Admin)',
      STUDENT: 'Wanjiku Kamau (Student)',
      DEAN: 'Dean — School of Computing (SCI)',
      FINANCE: 'University Finance Officer',
    }
    onLogin({
      username: username.trim() || 'MMUST/USER',
      role,
      displayName: labels[role],
    })
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-100">
      {/* Left Institutional Brand Panel (MMUST ERP Style) */}
      <div className="lg:w-1/2 bg-gradient-to-br from-[#003366] via-[#00558C] to-[#007BB6] text-white p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-white/5 blur-2xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-72 h-72 rounded-full bg-[#D4AF37]/15 blur-2xl pointer-events-none" />

        {/* Header & Official MMUST Seal */}
        <div className="relative z-10 flex items-center gap-4">
          <img
            src="/static/mmust-badge.svg"
            alt="MMUST Official Institutional Seal"
            className="w-20 h-20 object-contain drop-shadow-xl shrink-0"
          />
          <div>
            <div className="text-xs font-bold tracking-widest uppercase text-[#F7DC6F]">
              Masinde Muliro University of Science &amp; Technology
            </div>
            <h1 className="font-serif-institutional text-2xl lg:text-3xl font-bold mt-1 leading-tight">
              University ERP &amp; Student Portal
            </h1>
            <p className="text-xs text-blue-100 mt-1">P.O. Box 190-50100, Kakamega, Kenya · University of Choice</p>
          </div>
        </div>

        {/* Portal Announcements & Capabilities */}
        <div className="relative z-10 my-10 space-y-5">
          <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F7DC6F]">
              <Sparkles className="w-4 h-4" /> 2025/2026 Academic Year Notice
            </div>
            <p className="text-sm text-blue-50 leading-relaxed">
              Online unit registration, real-time fee statements, supplementary &amp; special examination applications,
              automated academic progression, and graduation clearance are open on the MMUST Portal.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-white/10 border border-white/10 flex items-start gap-2.5">
              <BookOpen className="w-4 h-4 text-[#F7DC6F] shrink-0 mt-0.5" />
              <div>
                <strong className="block text-white">Real-Time Progression Guard</strong>
                <span className="text-blue-100">Blocks next-year registration when units are failed.</span>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white/10 border border-white/10 flex items-start gap-2.5">
              <GraduationCap className="w-4 h-4 text-[#F7DC6F] shrink-0 mt-0.5" />
              <div>
                <strong className="block text-white">Special &amp; Supplementary Exams</strong>
                <span className="text-blue-100">Uncapped special sittings &amp; pass-capped supplementaries.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Official MMUST Quick Links Footer */}
        <div className="relative z-10 flex flex-wrap items-center gap-4 text-xs text-blue-100 pt-4 border-t border-white/15">
          <a href="https://www.mmust.ac.ke" target="_blank" rel="noreferrer" className="hover:text-white inline-flex items-center gap-1">
            MMUST Website <ExternalLink className="w-3 h-3" />
          </a>
          <a href="https://elearning.mmust.ac.ke" target="_blank" rel="noreferrer" className="hover:text-white inline-flex items-center gap-1">
            eLearning (LMS) <ExternalLink className="w-3 h-3" />
          </a>
          <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer" className="hover:text-[#F7DC6F] inline-flex items-center gap-1">
            REST API Swagger <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Right Sign-In Card */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8 space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/static/mmust-badge.svg"
              alt="MMUST Badge"
              className="w-16 h-16 mx-auto object-contain"
            />
            <h2 className="text-xl font-bold text-[#003366]">Sign In to MMUST Portal</h2>
            <p className="text-xs text-slate-500">
              Select your institutional role and sign in with your Registration / PF Number
            </p>
          </div>

          {/* Role Selector Tabs */}
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'REGISTRAR', label: 'Registrar / Admin' },
                { id: 'STUDENT', label: 'Student Portal' },
                { id: 'DEAN', label: 'Dean / Exams' },
                { id: 'FINANCE', label: 'Finance Officer' },
              ] as { id: PortalRole; label: string }[]
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleRoleSelect(r.id)}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                  role === r.id
                    ? 'bg-[#007BB6] text-white border-[#007BB6] shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#007BB6]/50'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {role === 'STUDENT' ? 'Registration / Admission Number' : 'Staff PF Number / Username'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#007BB6]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#007BB6]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#007BB6] hover:bg-[#005F8E] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? 'Signing In...' : 'Log In to Portal'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" /> Auto-seeds MMUST Demo Data
            </span>
            <span>ERP v2.0 Live</span>
          </div>
        </div>
      </div>
    </div>
  )
}
