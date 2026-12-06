import React, { useEffect, useState } from 'react'
import { CheckCircle2, GraduationCap, ShieldAlert, XCircle } from 'lucide-react'
import { api } from '../api/client'

interface Props {
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const GraduationPage: React.FC<Props> = ({ notify, refreshKey }) => {
  const [students, setStudents] = useState<any[]>([])
  const [studentId, setStudentId] = useState('')
  const [audit, setAudit] = useState<any>(null)
  const [reports, setReports] = useState<{ academic?: any; financial?: any; progression?: any; graduation?: any }>({})

  const load = async () => {
    try {
      const [stds, acad, fin, prog, grad] = await Promise.all([
        api.listStudents(),
        api.getAcademicReport(),
        api.getFinancialReport(),
        api.getProgressionReport(),
        api.getGraduationReport(),
      ])
      setStudents(stds)
      setReports({ academic: acad, financial: fin, progression: prog, graduation: grad })
      if (stds[0] && !studentId) setStudentId(stds[0].id)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    load()
  }, [refreshKey])

  const handleRunAudit = async () => {
    if (!studentId) return
    try {
      const rec = await api.checkGraduationEligibility(studentId)
      setAudit(rec)
      notify(
        rec.eligibility_status === 'ELIGIBLE' ? 'success' : 'info',
        `Graduation Audit: ${rec.eligibility_status}`,
      )
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <GraduationCap className="w-6 h-6 text-[#002B5B]" />
          <h2 className="text-xl font-bold text-slate-900">7-Point Graduation Audit &amp; Institutional Reports</h2>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.registration_number} — {s.first_name} {s.last_name}
              </option>
            ))}
          </select>
          <button
            onClick={handleRunAudit}
            className="px-4 py-2 rounded-lg bg-[#002B5B] hover:bg-[#001F42] text-[#F5D061] text-sm font-bold cursor-pointer"
          >
            Run Graduation Audit
          </button>
        </div>
      </div>

      {/* Individual Audit Result */}
      {audit && (
        <div
          className={`p-6 rounded-xl border-2 space-y-4 ${
            audit.eligibility_status === 'ELIGIBLE'
              ? 'bg-emerald-50 border-emerald-300'
              : audit.eligibility_status === 'CONDITIONAL'
                ? 'bg-amber-50 border-amber-300'
                : 'bg-red-50 border-red-300'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {audit.eligibility_status === 'ELIGIBLE' ? (
                <CheckCircle2 className="w-8 h-8 text-emerald-700" />
              ) : audit.eligibility_status === 'CONDITIONAL' ? (
                <ShieldAlert className="w-8 h-8 text-amber-700" />
              ) : (
                <XCircle className="w-8 h-8 text-red-700" />
              )}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Senate Graduation Standing</div>
                <div className="text-xl font-bold text-slate-900">{audit.eligibility_status}</div>
              </div>
            </div>
            {audit.degree_classification && (
              <div className="px-4 py-2 rounded-lg bg-[#002B5B] text-[#F5D061] font-bold text-sm">
                {audit.degree_classification}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-white/80 border border-slate-200">
              <div className="text-xs text-slate-500">Academic Clearance</div>
              <div className={`font-bold ${audit.academic_clearance ? 'text-emerald-700' : 'text-red-700'}`}>
                {audit.academic_clearance ? 'CLEARED' : 'INCOMPLETE'} ({audit.accumulated_credits}/{audit.required_credits} CU)
              </div>
            </div>
            <div className="p-3 rounded-lg bg-white/80 border border-slate-200">
              <div className="text-xs text-slate-500">Financial Clearance (Independent)</div>
              <div className={`font-bold ${audit.financial_clearance ? 'text-emerald-700' : 'text-red-700'}`}>
                {audit.financial_clearance ? 'CLEARED' : `HOLD (KES ${Number(audit.outstanding_balance).toLocaleString()})`}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-white/80 border border-slate-200">
              <div className="text-xs text-slate-500">Administrative Holds</div>
              <div className={`font-bold ${audit.administrative_holds.length === 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                {audit.administrative_holds.length === 0 ? 'NONE' : audit.administrative_holds.join(', ')}
              </div>
            </div>
          </div>

          <p className="text-sm text-slate-800">{audit.audit_notes}</p>
        </div>
      )}

      {/* Institutional Analytics Reports */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-2">
          <h3 className="font-bold text-slate-800">Academic Performance Report</h3>
          <div className="grid grid-cols-3 gap-2 text-center pt-2">
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-xs text-slate-500">Students</div>
              <div className="text-xl font-bold">{reports.academic?.total_students ?? 0}</div>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50">
              <div className="text-xs text-emerald-700">Pass Rate</div>
              <div className="text-xl font-bold text-emerald-800">{reports.academic?.overall_pass_rate_percent ?? 0}%</div>
            </div>
            <div className="p-3 rounded-lg bg-red-50">
              <div className="text-xs text-red-700">Failed Units</div>
              <div className="text-xl font-bold text-red-800">{reports.academic?.total_failed_units ?? 0}</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-2">
          <h3 className="font-bold text-slate-800">Cohort Graduation Summary</h3>
          <div className="grid grid-cols-3 gap-2 text-center pt-2">
            <div className="p-3 rounded-lg bg-emerald-50">
              <div className="text-xs text-emerald-700">Eligible</div>
              <div className="text-xl font-bold text-emerald-800">{reports.graduation?.eligible_count ?? 0}</div>
            </div>
            <div className="p-3 rounded-lg bg-amber-50">
              <div className="text-xs text-amber-700">Conditional</div>
              <div className="text-xl font-bold text-amber-800">{reports.graduation?.conditional_count ?? 0}</div>
            </div>
            <div className="p-3 rounded-lg bg-red-50">
              <div className="text-xs text-red-700">Ineligible</div>
              <div className="text-xl font-bold text-red-800">{reports.graduation?.ineligible_count ?? 0}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
