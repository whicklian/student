import React, { useEffect, useState } from 'react'
import {
  ArrowRight,
  ExternalLink,
  Lock,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react'
import type { PortalConfig, PortalRole } from '../config/portals'

export interface PortalSession {
  username: string
  role: PortalRole
  displayName: string
  portalPath: string
}

interface LoginPageProps {
  portal: PortalConfig
  onLogin: (session: PortalSession) => void
  onSeedMmust: () => Promise<void>
}

export const LoginPage: React.FC<LoginPageProps> = ({ portal, onLogin, onSeedMmust }) => {
  const [username, setUsername] = useState(portal.defaultUsername)
  const [password, setPassword] = useState('••••••••••')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setUsername(portal.defaultUsername)
  }, [portal.path, portal.defaultUsername])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await onSeedMmust()
    } catch {
      // ignore if already seeded
    }
    onLogin({
      username: username.trim() || portal.defaultUsername,
      role: portal.role,
      displayName: portal.defaultDisplayName,
      portalPath: portal.path,
    })
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-100">
      {/* Left Institutional Brand Panel tailored to the active slash-routed portal */}
      <div className={`lg:w-1/2 bg-gradient-to-br ${portal.accentGradient} text-white p-8 lg:p-14 flex flex-col justify-between relative overflow-hidden`}>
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
            <div className="inline-block text-[10px] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded bg-[#D4AF37] text-[#001B3A] mb-1">
              {portal.badgeLabel} · {portal.path}
            </div>
            <h1 className="font-serif-institutional text-2xl lg:text-3xl font-bold leading-tight">
              Masinde Muliro University
            </h1>
            <p className="text-xs text-blue-100 mt-0.5">
              of Science &amp; Technology · P.O. Box 190-50100, Kakamega, Kenya
            </p>
          </div>
        </div>

        {/* Dedicated Portal Notice */}
        <div className="relative z-10 my-10 space-y-4">
          <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-6 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F7DC6F]">
              <Sparkles className="w-4 h-4" /> {portal.title}
            </div>
            <p className="text-sm text-blue-50 leading-relaxed">{portal.subtitle}</p>
          </div>

          <div className="text-xs text-blue-100/90 flex items-center gap-2 px-1">
            <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Powered by Real-Time Redis Pub/Sub &amp; Sub-10ms P99 Academic Engine</span>
          </div>
        </div>

        {/* Official MMUST External Links */}
        <div className="relative z-10 flex flex-wrap items-center gap-4 text-xs text-blue-100 pt-4 border-t border-white/15">
          <a href="https://www.mmust.ac.ke" target="_blank" rel="noreferrer" className="hover:text-white inline-flex items-center gap-1">
            MMUST Website <ExternalLink className="w-3 h-3" />
          </a>
          <a href="https://elearning.mmust.ac.ke" target="_blank" rel="noreferrer" className="hover:text-white inline-flex items-center gap-1">
            eLearning (LMS) <ExternalLink className="w-3 h-3" />
          </a>
          <a href="http://localhost:8000/docs" target="_blank" rel="noreferrer" className="hover:text-[#F7DC6F] inline-flex items-center gap-1">
            API Docs <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Right Sign-In Card — Strictly for THIS Portal Only */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8 space-y-6">
          <div className="text-center space-y-2">
            <img
              src="/static/mmust-badge.svg"
              alt="MMUST Badge"
              className="w-16 h-16 mx-auto object-contain"
            />
            <div className="inline-block text-[10px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-[#003366]/10 text-[#003366]">
              {portal.badgeLabel}
            </div>
            <h2 className="text-xl font-bold text-[#003366]">{portal.title}</h2>
            <p className="text-xs text-slate-500">
              Sign in with your authorized MMUST credentials for <code>{portal.path}</code>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {portal.credentialLabel}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#007BB6]"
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
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#007BB6]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#007BB6] hover:bg-[#005F8E] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition cursor-pointer disabled:opacity-60"
            >
              <span>{loading ? 'Authenticating...' : `Sign In to ${portal.badgeLabel}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-4 border-t border-slate-100 text-center text-[11px] text-slate-400">
            Dedicated URL route: <code className="text-slate-600 font-semibold">{portal.path}</code> · University of Choice
          </div>
        </div>
      </div>
    </div>
  )
}
