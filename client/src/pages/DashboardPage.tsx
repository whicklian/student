import React, { useEffect, useState } from 'react'
import {
  Activity,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  CreditCard,
  ShieldAlert,
  Users,
} from 'lucide-react'
import { api } from '../api/client'
import type { RealtimeEvent } from '../hooks/useRealtimeEvents'
import type { NavTab } from '../components/Layout'

interface Props {
  events: RealtimeEvent[]
  onNavigate: (tab: NavTab) => void
  refreshKey: number
}

export const DashboardPage: React.FC<Props> = ({ events, onNavigate, refreshKey }) => {
  const [health, setHealth] = useState<any>(null)
  const [finReport, setFinReport] = useState<any>(null)
  const [metrics, setMetrics] = useState<any>(null)

  useEffect(() => {
    api.health().then(setHealth).catch(() => {})
    api.getFinancialReport().then(setFinReport).catch(() => {})
    api.getMetrics().then(setMetrics).catch(() => {})
  }, [refreshKey, events.length])

  const counts = health?.repository_counts || {}

  const stats = [
    { label: 'Schools / Faculties', value: counts.faculties ?? 0, icon: Building2, color: 'bg-blue-50 text-[#002B5B]', tab: 'institutional' as NavTab },
    { label: 'Degree Programmes', value: counts.programmes ?? 0, icon: BookOpen, color: 'bg-indigo-50 text-indigo-700', tab: 'institutional' as NavTab },
    { label: 'Enrolled Students', value: counts.students ?? 0, icon: Users, color: 'bg-emerald-50 text-emerald-700', tab: 'students' as NavTab },
    { label: 'Course Registrations', value: counts.registrations ?? 0, icon: CheckCircle2, color: 'bg-amber-50 text-amber-700', tab: 'registration' as NavTab },
    { label: 'Compiled Results', value: counts.results ?? 0, icon: Award, color: 'bg-purple-50 text-purple-700', tab: 'exams' as NavTab },
    { label: 'Fees Collected (KES)', value: finReport ? Number(finReport.total_collected).toLocaleString() : '0', icon: CreditCard, color: 'bg-teal-50 text-teal-700', tab: 'finance' as NavTab },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Banner with MMUST Crest */}
      <div className="rounded-2xl bg-gradient-to-r from-[#002248] via-[#003366] to-[#1B7A3E] text-white p-6 shadow-lg flex flex-col md:flex-row items-center justify-between gap-6 border-b-4 border-[#D4AF37]">
        <div className="flex items-center gap-5">
          <img
            src="/static/mmust-badge.svg"
            alt="MMUST Crest"
            className="w-20 h-24 object-contain drop-shadow-lg shrink-0"
          />
          <div>
            <div className="text-xs font-bold tracking-widest text-[#F5D061] uppercase">
              Masinde Muliro University of Science and Technology
            </div>
            <h2 className="font-serif-institutional text-2xl font-bold mt-1">
              Academic Progression &amp; Management Command Center
            </h2>
            <p className="text-sm text-slate-200 mt-1 max-w-2xl">
              Real-time university operations: Schools &amp; Programmes, Course Registration with Study-Year Guards,
              Fee Payments, Main/Special/Supplementary Exams, Automated Progression Enforcement, and 7-Point Graduation Audits.
            </p>
          </div>
        </div>
        <div className="bg-white/10 backdrop-blur-xs rounded-xl p-4 text-xs space-y-1.5 border border-white/15 shrink-0 min-w-60">
          <div className="text-[#F5D061] font-bold uppercase tracking-wider">Real-Time Redis &amp; P99 SLA</div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-300">Redis Pub/Sub</span>
            <span className={`font-semibold ${metrics?.redis?.connected ? 'text-emerald-300' : 'text-amber-300'}`}>
              {metrics?.redis?.connected ? `CONNECTED (${metrics.redis.ping_ms}ms)` : 'IN-MEMORY'}
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-300">Latency P50 / P99</span>
            <span className="font-mono font-semibold text-white">
              {metrics?.latency?.p50_ms ?? 0}ms / {metrics?.latency?.p99_ms ?? 0}ms
            </span>
          </div>
          <div className="flex justify-between gap-4">
            <span className="text-slate-300">P99 SLA (&le;100ms)</span>
            <span className={`font-bold ${metrics?.latency?.p99_sla_passed !== false ? 'text-emerald-300' : 'text-red-300'}`}>
              {metrics?.latency?.p99_sla_passed !== false ? 'PASS' : 'BREACH'}
            </span>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <button
              key={s.label}
              onClick={() => onNavigate(s.tab)}
              className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs hover:shadow-md hover:border-[#D4AF37] transition text-left flex items-center justify-between cursor-pointer"
            >
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">{s.label}</div>
                <div className="text-2xl font-bold text-slate-900 mt-1">{s.value}</div>
              </div>
              <div className={`p-3 rounded-xl ${s.color}`}>
                <Icon className="w-6 h-6" />
              </div>
            </button>
          )
        })}
      </div>

      {/* Two Columns: Core University Rules + Live Real-Time Event Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Enforced University Rules */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <ShieldAlert className="w-5 h-5 text-[#002B5B]" />
            <span>Active Real-Time Academic Rules</span>
          </div>
          <ul className="space-y-3 text-sm text-slate-600">
            <li className="p-3 rounded-lg bg-slate-50 border border-slate-100">
              <strong className="text-slate-900 block">Failure Blocks Next Study Year</strong>
              Students with failed units cannot advance to Year N+1 and are blocked from registering next-year courses.
            </li>
            <li className="p-3 rounded-lg bg-slate-50 border border-slate-100">
              <strong className="text-slate-900 block">Supplementary Exams (Capped at Pass Mark)</strong>
              Eligible for failed units (within limit). Passing caps official mark at pass mark (e.g. 40% MMUST / 50%) while preserving raw marks.
            </li>
            <li className="p-3 rounded-lg bg-slate-50 border border-slate-100">
              <strong className="text-slate-900 block">Special Exams (Uncapped First Sitting)</strong>
              Medical/compassionate applications approved by Dean hold progression until sat, then award full uncapped marks.
            </li>
            <li className="p-3 rounded-lg bg-slate-50 border border-slate-100">
              <strong className="text-slate-900 block">Finance Separated from Academics</strong>
              Decimal-precision fee ledgers determine Financial Clearance separately from Academic Clearance during Graduation Audits.
            </li>
          </ul>
        </div>

        {/* Live Real-Time Event Stream */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <Activity className="w-5 h-5 text-emerald-600" />
              <span>Real-Time Institutional Audit Stream</span>
            </div>
            <span className="text-xs text-slate-500">{events.length} recent events</span>
          </div>
          <div className="flex-1 max-h-96 overflow-y-auto space-y-2.5 pr-1">
            {events.length === 0 ? (
              <div className="text-sm text-slate-400 text-center py-10">
                No events yet. Click <strong>Seed MMUST Demo Data</strong> or perform any action to see live updates here.
              </div>
            ) : (
              events.map((ev, idx) => (
                <div
                  key={`${ev.entity_id}-${idx}`}
                  className="p-3 rounded-lg border border-slate-100 bg-slate-50/70 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#002B5B]/10 text-[#002B5B] mb-1">
                      {ev.event_type}
                    </span>
                    <div className="text-sm text-slate-800 font-medium">{ev.summary}</div>
                  </div>
                  <div className="text-[11px] text-slate-400 shrink-0">
                    {new Date(ev.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
