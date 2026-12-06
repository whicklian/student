import React, { useEffect, useState } from 'react'
import { CheckCircle, ClipboardCheck, FileWarning, RefreshCw } from 'lucide-react'
import { api } from '../api/client'

interface Props {
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const ExamsPage: React.FC<Props> = ({ notify, refreshKey }) => {
  const [students, setStudents] = useState<any[]>([])
  const [courses, setCourses] = useState<any[]>([])
  const [years, setYears] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])

  const [studentId, setStudentId] = useState('')
  const [regs, setRegs] = useState<any[]>([])
  const [results, setResults] = useState<any[]>([])
  const [suppEligible, setSuppEligible] = useState<any[]>([])
  const [specialApps, setSpecialApps] = useState<any[]>([])

  const [markInputs, setMarkInputs] = useState<Record<string, string>>({})
  const [specialForm, setSpecialForm] = useState({ course_registration_id: '', reason: '', supporting_document_ref: '' })

  const loadMeta = async () => {
    try {
      const [stds, cus, ays, sems] = await Promise.all([
        api.listStudents(),
        api.listCourseUnits(),
        api.listAcademicYears(),
        api.listSemesters(),
      ])
      setStudents(stds)
      setCourses(cus)
      setYears(ays)
      setSemesters(sems)
      if (stds[0] && !studentId) setStudentId(stds[0].id)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  const loadStudentExamData = async (sid: string) => {
    if (!sid) return
    try {
      const [r, res, supp, spec] = await Promise.all([
        api.getStudentRegistrations(sid, false),
        api.getStudentResults(sid, false),
        api.getSupplementaryEligible(sid),
        api.listSpecialExams(sid),
      ])
      setRegs(r)
      setResults(res)
      setSuppEligible(supp)
      setSpecialApps(spec)
      if (r[0] && !specialForm.course_registration_id) {
        setSpecialForm((f) => ({ ...f, course_registration_id: r[0].id }))
      }
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    loadMeta()
  }, [refreshKey])

  useEffect(() => {
    if (studentId) loadStudentExamData(studentId)
  }, [studentId, refreshKey])

  const handleCompileResult = async (regId: string) => {
    const val = Number(markInputs[regId])
    if (Number.isNaN(val) || markInputs[regId] === undefined || markInputs[regId] === '') {
      notify('error', 'Enter a mark between 0 and 100.')
      return
    }
    try {
      const res = await api.compileResult({ course_registration_id: regId, total_marks: val })
      notify(
        'success',
        `Result compiled (${res.sitting_type}): ${res.total_marks}% (${res.grade})${res.is_capped ? ' [CAPPED AT PASS MARK]' : ''}`,
      )
      loadStudentExamData(studentId)
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handlePublish = async (resultId: string) => {
    try {
      await api.publishResult(resultId)
      notify('success', 'Result officially PUBLISHED and active in SWA/CWA/Progression.')
      loadStudentExamData(studentId)
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleRegisterSupp = async (courseUnitId: string) => {
    try {
      const targetSem = semesters[1]?.id || semesters[0]?.id
      await api.registerSupplementary({
        student_id: studentId,
        course_unit_id: courseUnitId,
        academic_year_id: years[0]?.id,
        semester_id: targetSem,
      })
      notify('success', 'Registered for Supplementary Examination.')
      loadStudentExamData(studentId)
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleApplySpecial = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.applySpecialExam({
        student_id: studentId,
        ...specialForm,
      })
      notify('success', 'Special Examination application submitted for Dean review.')
      setSpecialForm((f) => ({ ...f, reason: '', supporting_document_ref: '' }))
      loadStudentExamData(studentId)
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleReviewSpecial = async (appId: string, approve: boolean) => {
    try {
      await api.reviewSpecialExam(appId, {
        approve,
        reviewed_by: 'DEAN_SCI',
        review_notes: approve ? 'Verified documentation; approved for uncapped special sitting.' : 'Insufficient evidence.',
        target_semester_id: semesters[1]?.id || semesters[0]?.id,
      })
      notify(approve ? 'success' : 'info', `Special exam application ${approve ? 'APPROVED' : 'REJECTED'}.`)
      loadStudentExamData(studentId)
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]))
  const resultByReg = Object.fromEntries(results.map((r) => [r.course_registration_id, r]))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ClipboardCheck className="w-6 h-6 text-[#002B5B]" />
          <h2 className="text-xl font-bold text-slate-900">Examinations, Supplementary &amp; Special Exams</h2>
        </div>
        <select
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium min-w-64"
        >
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.registration_number} — {s.first_name} {s.last_name} (Year {s.current_study_year})
            </option>
          ))}
        </select>
      </div>

      {/* Main Grading & Publication Table */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <h3 className="font-bold text-slate-800 mb-3">Registered Sittings &amp; Results Publication</h3>
        {regs.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">No active course registrations for this student.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 pr-4">Course</th>
                  <th className="py-2 pr-4">Sitting Type</th>
                  <th className="py-2 pr-4">Marks / Grade</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {regs.map((r) => {
                  const cu = courseMap[r.course_unit_id]
                  const res = resultByReg[r.id]
                  return (
                    <tr key={r.id}>
                      <td className="py-3 pr-4">
                        <span className="font-mono font-bold text-[#002B5B] mr-1.5">{cu?.course_code}</span>
                        {cu?.course_name}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            r.status === 'SUPPLEMENTARY'
                              ? 'bg-amber-100 text-amber-800'
                              : r.status === 'SPECIAL_EXAM'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {r.status} (#{r.attempt_number})
                        </span>
                      </td>
                      <td className="py-3 pr-4">
                        {res ? (
                          <div>
                            <span className={`font-bold ${res.is_pass ? 'text-emerald-700' : 'text-red-600'}`}>
                              {res.total_marks}% ({res.grade})
                            </span>
                            {res.is_capped && (
                              <span className="ml-2 text-[11px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                                Raw {res.raw_marks}% capped
                              </span>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              step="0.5"
                              placeholder="0 - 100"
                              value={markInputs[r.id] ?? ''}
                              onChange={(e) => setMarkInputs((m) => ({ ...m, [r.id]: e.target.value }))}
                              className="w-24 px-2 py-1 border border-slate-300 rounded text-xs"
                            />
                            <button
                              onClick={() => handleCompileResult(r.id)}
                              className="px-2.5 py-1 rounded bg-[#002B5B] text-white text-xs font-semibold cursor-pointer"
                            >
                              Save Mark
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {res ? (
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded ${
                              res.result_status === 'PUBLISHED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {res.result_status}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Awaiting marks</span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {res && res.result_status !== 'PUBLISHED' && (
                          <button
                            onClick={() => handlePublish(res.id)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#1B7A3E] hover:bg-[#166634] text-white text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle className="w-3.5 h-3.5" /> Publish
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom Grid: Supplementary Exams + Special Exams */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Supplementary Exams */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <RefreshCw className="w-4 h-4 text-amber-600" />
            <span>Supplementary Exam Eligibility (Capped at Pass Mark)</span>
          </div>
          {suppEligible.length === 0 ? (
            <p className="text-sm text-slate-400 py-4">No failed units requiring supplementary exams.</p>
          ) : (
            <div className="space-y-2.5">
              {suppEligible.map((item) => (
                <div key={item.course_unit_id} className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-slate-900">
                      {item.course_code} — {item.course_name}
                    </div>
                    <div className="text-xs text-amber-900">
                      Last Mark: {item.last_marks}% ({item.last_grade}) · Attempts: {item.attempts_used}
                    </div>
                  </div>
                  <button
                    onClick={() => handleRegisterSupp(item.course_unit_id)}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Register Supp
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Special Exams */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <FileWarning className="w-4 h-4 text-purple-700" />
            <span>Special Examinations (Uncapped First Sitting)</span>
          </div>
          <form onSubmit={handleApplySpecial} className="space-y-2.5">
            <select
              required
              value={specialForm.course_registration_id}
              onChange={(e) => setSpecialForm({ ...specialForm, course_registration_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
            >
              <option value="">Select Missed Course Registration...</option>
              {regs.map((r) => (
                <option key={r.id} value={r.id}>
                  {courseMap[r.course_unit_id]?.course_code} — {courseMap[r.course_unit_id]?.course_name} ({r.status})
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Documented reason (e.g. Medical emergency / bereavement)"
              value={specialForm.reason}
              onChange={(e) => setSpecialForm({ ...specialForm, reason: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
            <input
              placeholder="Supporting Doc Ref (e.g. MED-2025-091)"
              value={specialForm.supporting_document_ref}
              onChange={(e) => setSpecialForm({ ...specialForm, supporting_document_ref: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
            <button className="w-full py-2 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-semibold cursor-pointer">
              Submit Special Exam Application
            </button>
          </form>

          {specialApps.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              {specialApps.map((a) => (
                <div key={a.id} className="p-3 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <div className="font-bold text-purple-900">
                      {courseMap[a.course_unit_id]?.course_code || a.course_unit_id} · {a.status}
                    </div>
                    <div className="text-purple-800">{a.reason}</div>
                  </div>
                  {a.status === 'APPLIED' && (
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        onClick={() => handleReviewSpecial(a.id, true)}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleReviewSpecial(a.id, false)}
                        className="px-2.5 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
