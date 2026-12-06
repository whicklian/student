import React, { useEffect, useState } from 'react'
import { Award, CheckCircle2, PlayCircle, Printer, ShieldX } from 'lucide-react'
import { api } from '../api/client'

interface Props {
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const ProgressionPage: React.FC<Props> = ({ notify, refreshKey }) => {
  const [students, setStudents] = useState<any[]>([])
  const [years, setYears] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])

  const [studentId, setStudentId] = useState('')
  const [semId, setSemId] = useState('')
  const [cum, setCum] = useState<any>(null)
  const [classification, setClassification] = useState<any>(null)
  const [history, setHistory] = useState<any[]>([])
  const [transcript, setTranscript] = useState<any>(null)

  const loadMeta = async () => {
    try {
      const [stds, ays, sems] = await Promise.all([
        api.listStudents(),
        api.listAcademicYears(),
        api.listSemesters(),
      ])
      setStudents(stds)
      setYears(ays)
      setSemesters(sems)
      if (stds[0] && !studentId) setStudentId(stds[0].id)
      if (sems[0] && !semId) setSemId(sems[0].id)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  const loadStudentMetrics = async (sid: string) => {
    if (!sid) return
    try {
      const [c, cls, hist, tr] = await Promise.all([
        api.getCumulativeAverage(sid),
        api.getClassification(sid),
        api.getProgressionHistory(sid),
        api.getTranscript(sid),
      ])
      setCum(c)
      setClassification(cls)
      setHistory(hist)
      setTranscript(tr)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    loadMeta()
  }, [refreshKey])

  useEffect(() => {
    if (studentId) loadStudentMetrics(studentId)
  }, [studentId, refreshKey])

  const handleEvaluate = async () => {
    if (!studentId || !years[0] || !semId) return
    try {
      const decision = await api.evaluateProgression(studentId, {
        academic_year_id: years[0].id,
        semester_id: semId,
        advance_study_year: true,
      })
      const blocked = !['PROGRESSED', 'COMPLETED', 'PROGRESSED_WITH_OUTSTANDING'].includes(decision.outcome)
      notify(blocked ? 'error' : 'success', `${decision.outcome}: ${decision.decision_reason}`)
      await loadMeta()
      await loadStudentMetrics(studentId)
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const currentStudent = students.find((s) => s.id === studentId)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Award className="w-6 h-6 text-[#002B5B]" />
          <h2 className="text-xl font-bold text-slate-900">Academic Progression, Classification &amp; Transcript</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.registration_number} — {s.first_name} {s.last_name} (Year {s.current_study_year})
              </option>
            ))}
          </select>
          <select
            value={semId}
            onChange={(e) => setSemId(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
          >
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>Semester {s.semester_number}</option>
            ))}
          </select>
          <button
            onClick={handleEvaluate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#002B5B] hover:bg-[#001F42] text-[#F5D061] text-sm font-bold cursor-pointer shadow-xs"
          >
            <PlayCircle className="w-4 h-4" /> Evaluate Progression
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      {cum && classification && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase text-slate-500">Current Study Year</div>
            <div className="text-2xl font-bold text-[#002B5B] mt-1">
              Year {currentStudent?.current_study_year ?? 1}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Status: {currentStudent?.student_status}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase text-slate-500">Cumulative Average (CWA)</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{cum.cwa}%</div>
            <div className="text-xs text-slate-500 mt-0.5">CGPA: {cum.cgpa} / 5.0</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-xs font-semibold uppercase text-slate-500">Credit Units Completed</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {cum.completed_credit_units} / {cum.required_credit_units}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Failed Units: {cum.failed_course_unit_ids.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-[#D4AF37] p-4 shadow-xs bg-gradient-to-br from-amber-50/50 to-white">
            <div className="text-xs font-semibold uppercase text-amber-800">Degree Classification</div>
            <div className="text-lg font-bold text-[#002B5B] mt-1">{classification.classification}</div>
            <div className="text-xs text-slate-500 mt-0.5">{classification.is_final ? 'Final Award' : 'Provisional'}</div>
          </div>
        </div>
      )}

      {/* Progression History */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
        <h3 className="font-bold text-slate-800">Progression Decisions Log</h3>
        {history.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">Click <strong>Evaluate Progression</strong> to run the Senate Progression Engine.</p>
        ) : (
          <div className="space-y-2.5">
            {history.map((h) => {
              const passed = ['PROGRESSED', 'COMPLETED', 'PROGRESSED_WITH_OUTSTANDING'].includes(h.outcome)
              return (
                <div
                  key={h.id}
                  className={`p-4 rounded-xl border flex items-start gap-3 ${
                    passed ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
                  }`}
                >
                  {passed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <ShieldX className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`font-bold text-sm ${passed ? 'text-emerald-900' : 'text-red-900'}`}>
                        {h.outcome}
                      </span>
                      <span className="text-xs text-slate-600">
                        Year {h.study_year} · SWA {h.swa}% · CWA {h.cwa}%
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 mt-1">{h.decision_reason}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Official Academic Transcript Preview */}
      {transcript && (
        <div className="bg-white rounded-xl border-2 border-[#002B5B]/20 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center gap-4">
              <img src="/static/mmust-badge.svg" alt="MMUST Crest" className="w-12 h-14 object-contain" />
              <div>
                <div className="font-serif-institutional font-bold text-lg text-[#002B5B]">
                  Masinde Muliro University of Science and Technology
                </div>
                <div className="text-xs text-slate-500">
                  OFFICIAL ACADEMIC TRANSCRIPT · {transcript.institution_hierarchy.school_or_faculty}
                </div>
              </div>
            </div>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print Transcript
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-lg">
            <div><span className="text-slate-500 block">Student</span><strong>{transcript.student.full_name}</strong></div>
            <div><span className="text-slate-500 block">Reg No</span><strong className="font-mono">{transcript.student.registration_number}</strong></div>
            <div><span className="text-slate-500 block">Programme</span><strong>{transcript.institution_hierarchy.programme}</strong></div>
            <div><span className="text-slate-500 block">Classification</span><strong className="text-[#002B5B]">{transcript.cumulative_summary.degree_classification}</strong></div>
          </div>

          {transcript.academic_periods.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">No published results on transcript yet.</p>
          ) : (
            transcript.academic_periods.map((period: any, idx: number) => (
              <div key={idx} className="space-y-2">
                <div className="text-xs font-bold uppercase text-[#002B5B] bg-slate-100 px-3 py-1.5 rounded">
                  Academic Year {period.academic_year} — Semester {period.semester} (SWA: {period.swa}% · GPA: {period.gpa})
                </div>
                <table className="w-full text-xs text-left">
                  <thead className="text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-1.5">Code</th>
                      <th className="py-1.5">Course Title</th>
                      <th className="py-1.5">CU</th>
                      <th className="py-1.5">Sitting</th>
                      <th className="py-1.5">Mark</th>
                      <th className="py-1.5">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {period.courses.map((c: any, i: number) => (
                      <tr key={i}>
                        <td className="py-1.5 font-mono font-bold">{c.course_code}</td>
                        <td className="py-1.5">{c.course_name}</td>
                        <td className="py-1.5">{c.credit_units}</td>
                        <td className="py-1.5">{c.sitting_type}</td>
                        <td className="py-1.5 font-semibold">{c.marks}%{c.is_capped ? ' *' : ''}</td>
                        <td className={`py-1.5 font-bold ${c.is_pass ? 'text-emerald-700' : 'text-red-600'}`}>{c.grade}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
