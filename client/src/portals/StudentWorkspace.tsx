import React, { useEffect, useState } from 'react'
import {
  Award,
  BookOpen,
  CheckCircle2,
  CreditCard,
  FileText,
  FileWarning,
  Printer,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { api } from '../api/client'
import { ExamCardDocument } from '../components/documents/ExamCardDocument'
import { StudentIdCardDocument } from '../components/documents/StudentIdCardDocument'
import { TranscriptDocument } from '../components/documents/TranscriptDocument'

interface Props {
  activeTab: string
  studentRegNo: string
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const StudentWorkspace: React.FC<Props> = ({ activeTab, studentRegNo, notify, refreshKey }) => {
  const [student, setStudent] = useState<any>(null)
  const [programme, setProgramme] = useState<any>(null)
  const [school, setSchool] = useState<any>(null)
  const [courses, setCourses] = useState<any[]>([])
  const [years, setYears] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])

  const [regs, setRegs] = useState<any[]>([])
  const [results, setResults] = useState<any[]>([])
  const [cum, setCum] = useState<any>(null)
  const [classification, setClassification] = useState<any>(null)
  const [suppEligible, setSuppEligible] = useState<any[]>([])
  const [specialApps, setSpecialApps] = useState<any[]>([])
  const [statement, setStatement] = useState<any>(null)
  const [clearance, setClearance] = useState<any>(null)
  const [transcript, setTranscript] = useState<any>(null)

  const [selectedCourse, setSelectedCourse] = useState('')
  const [selectedSem, setSelectedSem] = useState('')
  const [docTab, setDocTab] = useState<'transcript' | 'exam_card' | 'student_id'>('transcript')
  const [specialForm, setSpecialForm] = useState({ course_registration_id: '', reason: '', supporting_document_ref: '' })

  const load = async () => {
    try {
      const [stds, progs, depts, schs, cus, ays, sems] = await Promise.all([
        api.listStudents(),
        api.listProgrammes(),
        api.listDepartments(),
        api.listSchools(),
        api.listCourseUnits(),
        api.listAcademicYears(),
        api.listSemesters(),
      ])

      const me =
        stds.find((s) => s.registration_number.toUpperCase() === studentRegNo.trim().toUpperCase()) ||
        stds[0]
      if (!me) return

      const prog = progs.find((p) => p.id === me.programme_id)
      const dept = depts.find((d) => d.id === prog?.department_id)
      const sch = schs.find((s) => s.id === dept?.faculty_id)

      setStudent(me)
      setProgramme(prog)
      setSchool(sch)
      setCourses(cus)
      setYears(ays)
      setSemesters(sems)
      if (cus[0] && !selectedCourse) setSelectedCourse(cus[0].id)
      if (sems[0] && !selectedSem) setSelectedSem(sems[0].id)

      const [r, res, c, cls, supp, spec, stmt, clr, tr] = await Promise.all([
        api.getStudentRegistrations(me.id, true),
        api.getStudentResults(me.id, true), // Students ONLY see PUBLISHED results!
        api.getCumulativeAverage(me.id),
        api.getClassification(me.id),
        api.getSupplementaryEligible(me.id),
        api.listSpecialExams(me.id),
        api.getFeeStatement(me.id),
        api.getFinancialClearance(me.id),
        api.getTranscript(me.id),
      ])
      setRegs(r)
      setResults(res)
      setCum(c)
      setClassification(cls)
      setSuppEligible(supp)
      setSpecialApps(spec)
      setStatement(stmt)
      setClearance(clr)
      setTranscript(tr)
      const activeRegs = r.filter((x: any) => x.status !== 'CANCELLED')
      if (activeRegs[0] && !specialForm.course_registration_id) {
        setSpecialForm((f) => ({ ...f, course_registration_id: activeRegs[0].id }))
      }
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    load()
  }, [studentRegNo, refreshKey])

  if (!student) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
        Loading your MMUST Student Portal profile...
      </div>
    )
  }

  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]))

  const handleRegisterMyUnit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const reg = await api.registerCourse({
        student_id: student.id,
        course_unit_id: selectedCourse,
        academic_year_id: years[0]?.id,
        semester_id: selectedSem,
      })
      notify('success', `Registered for unit (${reg.status}, Attempt #${reg.attempt_number}).`)
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleDropUnit = async (regId: string) => {
    try {
      await api.cancelRegistration(regId)
      notify('info', 'Course registration dropped.')
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleApplySpecial = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.applySpecialExam({ student_id: student.id, ...specialForm })
      notify('success', 'Special Examination application submitted to the Dean of School.')
      setSpecialForm((f) => ({ ...f, reason: '', supporting_document_ref: '' }))
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleRegisterSupp = async (courseUnitId: string) => {
    try {
      await api.registerSupplementary({
        student_id: student.id,
        course_unit_id: courseUnitId,
        academic_year_id: years[0]?.id,
        semester_id: semesters[1]?.id || semesters[0]?.id,
      })
      notify('success', 'Registered for Supplementary Examination.')
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  // ---- TAB: MY HOME ----
  if (activeTab === 'dashboard') {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl bg-gradient-to-r from-[#003366] via-[#00558C] to-[#007BB6] text-white p-6 shadow-lg flex flex-wrap items-center justify-between gap-5 border-b-4 border-[#D4AF37]">
          <div className="flex items-center gap-4">
            <img src="/static/mmust-badge.svg" alt="MMUST" className="w-16 h-16 object-contain" />
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#F7DC6F]">
                Student Self-Service Dashboard
              </div>
              <h2 className="font-serif-institutional text-2xl font-bold mt-0.5">
                Welcome, {student.first_name} {student.last_name}
              </h2>
              <div className="text-xs text-blue-100 mt-1 font-mono">
                {student.registration_number} · {programme?.programme_name} · {school?.faculty_name}
              </div>
            </div>
          </div>
          <div className="bg-white/10 rounded-xl px-4 py-3 text-xs space-y-1 border border-white/15">
            <div>Study Year: <strong className="text-[#F7DC6F]">Year {student.current_study_year}</strong></div>
            <div>Status: <strong className="text-emerald-300">{student.student_status}</strong></div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs uppercase font-semibold text-slate-500">Cumulative Average (CWA)</div>
            <div className="text-2xl font-bold text-[#003366] mt-1">{cum?.cwa ?? 0}%</div>
            <div className="text-xs text-slate-500 mt-0.5">CGPA: {cum?.cgpa ?? 0} / 5.0</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs uppercase font-semibold text-slate-500">Credits Completed</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">
              {cum?.completed_credit_units ?? 0} / {cum?.required_credit_units ?? 0}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Failed Units: {cum?.failed_course_unit_ids?.length ?? 0}</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs uppercase font-semibold text-slate-500">Degree Classification</div>
            <div className="text-base font-bold text-[#003366] mt-1">{classification?.classification || '—'}</div>
            <div className="text-xs text-slate-500 mt-0.5">{classification?.is_final ? 'Final' : 'Provisional'}</div>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="text-xs uppercase font-semibold text-slate-500">Fee Clearance</div>
            <div className={`text-lg font-bold mt-1 ${clearance?.is_financially_cleared ? 'text-emerald-700' : 'text-red-600'}`}>
              {clearance?.is_financially_cleared ? 'CLEARED' : `KES ${Number(clearance?.outstanding_balance || 0).toLocaleString()} Due`}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">Paid: KES {Number(clearance?.total_paid || 0).toLocaleString()}</div>
          </div>
        </div>

        {student.administrative_holds?.length > 0 && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span><strong>Active Administrative Holds:</strong> {student.administrative_holds.join(', ')}</span>
          </div>
        )}
      </div>
    )
  }

  // ---- TAB: REGISTER MY UNITS ----
  if (activeTab === 'registration') {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-6 h-6 text-[#003366]" />
          <h2 className="text-xl font-bold text-slate-900">My Semester Unit Registration</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleRegisterMyUnit} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4 h-fit">
            <div className="text-xs font-bold uppercase text-[#003366]">
              Registering as {student.registration_number} (Year {student.current_study_year})
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Select Course Unit</label>
              <select
                required
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.course_code} — {c.course_name} (Year {c.study_year}, {c.credit_units} CU)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Semester</label>
              <select
                required
                value={selectedSem}
                onChange={(e) => setSelectedSem(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              >
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>Semester {s.semester_number}</option>
                ))}
              </select>
            </div>
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <strong>Progression Guard:</strong> You can only register for units up to Year {student.current_study_year}. Higher-year units unlock after passing progression.
            </div>
            <button className="w-full py-2.5 rounded-lg bg-[#007BB6] hover:bg-[#005F8E] text-white text-sm font-bold cursor-pointer">
              Register Course Unit
            </button>
          </form>

          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-800">My Registered Units</h3>
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                <ShieldCheck className="w-3.5 h-3.5" /> Year {student.current_study_year}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {regs.map((r) => {
                const cu = courseMap[r.course_unit_id]
                return (
                  <div key={r.id} className="py-3 flex items-center justify-between">
                    <div>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-[#003366] mr-2">
                        {cu?.course_code}
                      </span>
                      <span className="font-semibold text-sm">{cu?.course_name}</span>
                      <div className="text-xs text-slate-500 mt-0.5">Attempt #{r.attempt_number} · {r.registration_date}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {r.status}
                      </span>
                      {r.status !== 'CANCELLED' && (
                        <button onClick={() => handleDropUnit(r.id)} className="text-slate-400 hover:text-red-600 cursor-pointer" title="Drop Unit">
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
              {regs.length === 0 && <p className="text-sm text-slate-400 py-8 text-center">You have not registered any units yet.</p>}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ---- TAB: MY RESULTS & SPECIAL/SUPP REQUESTS ----
  if (activeTab === 'exams') {
    const activeRegs = regs.filter((r) => r.status !== 'CANCELLED')
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <Award className="w-6 h-6 text-[#003366]" />
          <h2 className="text-xl font-bold text-slate-900">My Published Results, Supplementary &amp; Special Exams</h2>
        </div>

        {/* Read-only published results */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="font-bold text-slate-800 mb-3">Official Published Results ({results.length})</h3>
          {results.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No official results published by the Senate yet.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2">Course</th>
                  <th className="py-2">Sitting</th>
                  <th className="py-2">Marks</th>
                  <th className="py-2">Grade</th>
                  <th className="py-2">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((res) => {
                  const reg = regs.find((r) => r.id === res.course_registration_id)
                  const cu = reg ? courseMap[reg.course_unit_id] : null
                  return (
                    <tr key={res.id}>
                      <td className="py-2.5 font-semibold"><span className="font-mono text-[#003366] mr-2">{cu?.course_code}</span>{cu?.course_name}</td>
                      <td className="py-2.5 text-xs">{res.sitting_type}</td>
                      <td className="py-2.5 font-bold">{res.total_marks}%{res.is_capped ? ' *' : ''}</td>
                      <td className={`py-2.5 font-bold ${res.is_pass ? 'text-emerald-700' : 'text-red-600'}`}>{res.grade}</td>
                      <td className="py-2.5 text-xs text-slate-600">{res.remarks || (res.is_pass ? 'PASS' : 'FAIL')}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Supplementary Exam Registration */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-amber-600" /> My Supplementary Exam Units
            </h3>
            {suppEligible.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">You have no failed units requiring a supplementary exam.</p>
            ) : (
              suppEligible.map((item) => (
                <div key={item.course_unit_id} className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm">{item.course_code} — {item.course_name}</div>
                    <div className="text-xs text-amber-900">Last Mark: {item.last_marks}% ({item.last_grade})</div>
                  </div>
                  <button
                    onClick={() => handleRegisterSupp(item.course_unit_id)}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Register Supp
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Special Exam Application */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <FileWarning className="w-4 h-4 text-purple-700" /> Apply for Special Examination
            </h3>
            <form onSubmit={handleApplySpecial} className="space-y-2.5">
              <select
                required
                value={specialForm.course_registration_id}
                onChange={(e) => setSpecialForm({ ...specialForm, course_registration_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              >
                <option value="">Select Missed Unit...</option>
                {activeRegs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {courseMap[r.course_unit_id]?.course_code} — {courseMap[r.course_unit_id]?.course_name}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Reason (e.g. Hospitalized / Bereavement)"
                value={specialForm.reason}
                onChange={(e) => setSpecialForm({ ...specialForm, reason: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
              <input
                placeholder="Medical / Supporting Document Ref"
                value={specialForm.supporting_document_ref}
                onChange={(e) => setSpecialForm({ ...specialForm, supporting_document_ref: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
              <button className="w-full py-2 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold cursor-pointer">
                Submit Application to Dean
              </button>
            </form>
            {specialApps.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                {specialApps.map((a) => (
                  <div key={a.id} className="text-xs p-2.5 rounded bg-purple-50 flex justify-between">
                    <span><strong>{courseMap[a.course_unit_id]?.course_code}</strong>: {a.reason}</span>
                    <span className="font-bold text-purple-800">{a.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ---- TAB: MY FEE STATEMENT (Read-only for Students!) ----
  if (activeTab === 'finance') {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <CreditCard className="w-6 h-6 text-[#003366]" />
          <h2 className="text-xl font-bold text-slate-900">My Fee Statement &amp; Clearance</h2>
        </div>

        {clearance && (
          <div className={`p-5 rounded-xl border flex flex-wrap justify-between items-center gap-4 ${clearance.is_financially_cleared ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center gap-3">
              {clearance.is_financially_cleared ? <CheckCircle2 className="w-7 h-7 text-emerald-700" /> : <ShieldAlert className="w-7 h-7 text-red-700" />}
              <div>
                <div className="font-bold">{clearance.is_financially_cleared ? 'FINANCIALLY CLEARED' : 'FEE BALANCE OUTSTANDING'}</div>
                <div className="text-xs text-slate-700">{clearance.reason}</div>
              </div>
            </div>
            <div className="text-right text-xs">
              <div>Billed: <strong>KES {Number(clearance.total_billed).toLocaleString()}</strong></div>
              <div>Paid: <strong className="text-emerald-700">KES {Number(clearance.total_paid).toLocaleString()}</strong></div>
              <div>Balance: <strong className="text-red-700">KES {Number(clearance.outstanding_balance).toLocaleString()}</strong></div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-bold text-slate-800 mb-3">My Invoices</h3>
            {statement?.invoices?.map((inv: any) => (
              <div key={inv.id} className="py-2.5 border-b border-slate-100 flex justify-between text-sm">
                <span className="font-mono font-bold text-[#003366]">{inv.invoice_number}</span>
                <span>KES {Number(inv.total_amount).toLocaleString()} ({inv.status})</span>
              </div>
            ))}
            {(!statement?.invoices || statement.invoices.length === 0) && <p className="text-xs text-slate-400">No invoices billed yet.</p>}
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-bold text-slate-800 mb-3">My Verified Payments</h3>
            {statement?.payments?.map((p: any) => (
              <div key={p.id} className="py-2.5 border-b border-slate-100 flex justify-between text-sm">
                <span className="font-mono text-emerald-800">{p.transaction_reference} ({p.payment_method})</span>
                <strong className="text-emerald-700">KES {Number(p.amount_paid).toLocaleString()}</strong>
              </div>
            ))}
            {(!statement?.payments || statement.payments.length === 0) && <p className="text-xs text-slate-400">No payments recorded yet.</p>}
          </div>
        </div>
      </div>
    )
  }

  // ---- TAB: MY DOCUMENTS (Print-Isolated Transcript, Exam Card, Student ID) ----
  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2">
          {(
            [
              { id: 'transcript', label: 'My Transcript' },
              { id: 'exam_card', label: 'My Exam Card' },
              { id: 'student_id', label: 'My Student ID' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setDocTab(t.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer ${
                docTab === t.id ? 'bg-[#003366] text-[#F7DC6F]' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FileText className="w-4 h-4 inline mr-1.5" />
              {t.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-sm font-bold cursor-pointer"
        >
          <Printer className="w-4 h-4" /> Print Document
        </button>
      </div>

      {docTab === 'transcript' && <TranscriptDocument transcript={transcript} />}
      {docTab === 'exam_card' && (
        <ExamCardDocument
          student={student}
          programme={programme}
          school={school}
          academicYear={years[0]}
          semester={semesters[0]}
          registrations={regs}
          courseMap={courseMap}
          clearance={clearance}
        />
      )}
      {docTab === 'student_id' && <StudentIdCardDocument student={student} programme={programme} school={school} />}
    </div>
  )
}
