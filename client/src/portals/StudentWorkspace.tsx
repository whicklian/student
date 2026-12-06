import React, { useEffect, useState } from 'react'
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  FileWarning,
  HelpCircle,
  ListChecks,
  Printer,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react'
import { api } from '../api/client'
import type { NavTab } from '../components/Layout'
import { hasPermission } from '../config/rbac'
import { ExamCardDocument } from '../components/documents/ExamCardDocument'
import { StudentIdCardDocument } from '../components/documents/StudentIdCardDocument'
import { TranscriptDocument } from '../components/documents/TranscriptDocument'

interface Props {
  activeTab: string
  studentRegNo: string
  onNavigate: (tab: NavTab) => void
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

interface ChecklistDoc {
  id: string
  name: string
  required: boolean
  received: boolean
  fileName?: string
}

interface SupportTicket {
  id: string
  category: string
  subject: string
  status: string
  createdAt: string
}

export const StudentWorkspace: React.FC<Props> = ({ activeTab, studentRegNo, onNavigate, notify, refreshKey }) => {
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
  const [docTab, setDocTab] = useState<'checklist' | 'transcript' | 'exam_card' | 'student_id'>('checklist')
  const [specialForm, setSpecialForm] = useState({ course_registration_id: '', reason: '', supporting_document_ref: '' })

  // Document Checklist state
  const [checklist, setChecklist] = useState<ChecklistDoc[]>([
    { id: 'kcse', name: 'KCSE Result Slip / Certificate', required: true, received: true, fileName: 'kcse_verified.pdf' },
    { id: 'natid', name: 'National ID / Birth Certificate', required: true, received: true, fileName: 'national_id.pdf' },
    { id: 'medical', name: 'Medical & Immunization Record', required: true, received: false },
    { id: 'offer', name: 'Signed Admission Acceptance Letter', required: true, received: false },
  ])

  // Support Request state
  const [ticketForm, setTicketForm] = useState({ category: 'IT Helpdesk', subject: '', message: '' })
  const [tickets, setTickets] = useState<SupportTicket[]>([])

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
        api.getStudentResults(me.id, true),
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
  const activeRegs = regs.filter((r) => r.status !== 'CANCELLED')
  const missingDocs = checklist.filter((d) => !d.received)

  // Dynamic prioritized To-Do items based on real student status
  const todos: { id: string; title: string; detail: string; actionLabel: string; onAction: () => void; urgent: boolean }[] = []
  if (activeRegs.length === 0) {
    todos.push({
      id: 'reg',
      title: 'Complete Semester Course Registration',
      detail: `You have 0 units registered for ${years[0]?.name || '2025/2026'}. Register your Year ${student.current_study_year} units now.`,
      actionLabel: 'Register Units',
      onAction: () => onNavigate('registration'),
      urgent: true,
    })
  }
  if (clearance && !clearance.is_financially_cleared) {
    todos.push({
      id: 'fee',
      title: `Pay Outstanding Tuition (KES ${Number(clearance.outstanding_balance).toLocaleString()})`,
      detail: 'Clear your fee balance to unlock Examination Card & Graduation Clearance.',
      actionLabel: 'Pay Now',
      onAction: () => onNavigate('finance'),
      urgent: true,
    })
  }
  if (suppEligible.length > 0) {
    todos.push({
      id: 'supp',
      title: `Register ${suppEligible.length} Supplementary Examination(s)`,
      detail: 'You have failed course unit(s) blocking progression to the next academic year.',
      actionLabel: 'Register Supp',
      onAction: () => onNavigate('exams'),
      urgent: true,
    })
  }
  if (missingDocs.length > 0) {
    todos.push({
      id: 'docs',
      title: `Upload ${missingDocs.length} Missing Document(s)`,
      detail: `Pending: ${missingDocs.map((d) => d.name).join(', ')}`,
      actionLabel: 'Upload Now',
      onAction: () => {
        setDocTab('checklist')
        onNavigate('documents')
      },
      urgent: false,
    })
  }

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

  const handlePayNowMpesa = async () => {
    const unpaid = statement?.invoices?.find((inv: any) => Number(inv.outstanding_amount) > 0)
    if (!unpaid) {
      notify('info', 'No unpaid invoice found.')
      return
    }
    try {
      const ref = `MPESA-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
      await api.recordPayment({
        student_id: student.id,
        invoice_id: unpaid.id,
        transaction_reference: ref,
        amount_paid: String(unpaid.outstanding_amount),
        payment_method: 'MOBILE_MONEY',
        auto_verify: true,
      })
      notify('success', `M-Pesa payment ${ref} (KES ${Number(unpaid.outstanding_amount).toLocaleString()}) verified! You are now financially cleared.`)
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleUploadDoc = (docId: string, file?: File) => {
    setChecklist((prev) =>
      prev.map((d) =>
        d.id === docId ? { ...d, received: true, fileName: file?.name || `${docId}_uploaded.pdf` } : d,
      ),
    )
    notify('success', 'Document uploaded and marked as RECEIVED in your Student Document Center.')
  }

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticketForm.subject.trim()) return
    const newTicket: SupportTicket = {
      id: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      category: ticketForm.category,
      subject: ticketForm.subject.trim(),
      status: 'OPEN',
      createdAt: new Date().toLocaleTimeString(),
    }
    setTickets((prev) => [newTicket, ...prev])
    setTicketForm({ category: 'IT Helpdesk', subject: '', message: '' })
    notify('success', `Support ticket ${newTicket.id} submitted to ${newTicket.category}.`)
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

  // ---- TAB: MY HOME (All 6 Student Portal Sections Visible & Interactive!) ----
  if (activeTab === 'dashboard') {
    const canTodo = hasPermission('STUDENT', 'student.todo')
    const canReg = hasPermission('STUDENT', 'student.register_units')
    const canFin = hasPermission('STUDENT', 'student.pay_fees')
    const canDocs = hasPermission('STUDENT', 'student.documents')
    const canGrades = hasPermission('STUDENT', 'student.view_own_grades')
    const canSupport = hasPermission('STUDENT', 'student.support_ticket')

    return (
      <div className="space-y-6">
        {/* Student Hero Banner */}
        <div className="rounded-2xl bg-gradient-to-r from-[#003366] via-[#00558C] to-[#007BB6] text-white p-6 shadow-lg flex flex-wrap items-center justify-between gap-5 border-b-4 border-[#D4AF37]">
          <div className="flex items-center gap-4">
            <img src="/static/mmust-logo.png" alt="MMUST Official Logo" className="w-16 h-16 object-contain bg-white rounded-full p-1 shadow-md" />
            <div>
              <div className="text-xs font-bold uppercase tracking-widest text-[#F7DC6F]">
                MMUST Student Self-Service Hub · Technology for Development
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
            <div>Current Year: <strong className="text-[#F7DC6F]">Year {student.current_study_year}</strong></div>
            <div>Academic Standing: <strong className="text-emerald-300">{student.student_status}</strong></div>
          </div>
        </div>

        {/* 1. To-Do & Urgent Tasks + 2. Academics & Registration */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {canTodo && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <ListChecks className="w-5 h-5 text-[#003366]" />
                  <span>1. To-Do &amp; Urgent Tasks</span>
                </div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                  {todos.length} pending
                </span>
              </div>
              {todos.length === 0 ? (
                <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-sm text-emerald-800 font-medium">
                  <CheckCircle2 className="w-5 h-5 mx-auto mb-1 text-emerald-600" />
                  All urgent tasks completed!
                </div>
              ) : (
                <div className="space-y-2.5">
                  {todos.map((t) => (
                    <div
                      key={t.id}
                      className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                        t.urgent ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${t.urgent ? 'text-amber-700' : 'text-slate-500'}`} />
                        <div>
                          <div className="font-bold text-xs text-slate-900">{t.title}</div>
                          <div className="text-[11px] text-slate-600">{t.detail}</div>
                        </div>
                      </div>
                      <button
                        onClick={t.onAction}
                        className="px-3 py-1.5 rounded-lg bg-[#003366] hover:bg-[#002248] text-[#F7DC6F] text-xs font-bold cursor-pointer shrink-0"
                      >
                        {t.actionLabel}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {canReg && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <BookOpen className="w-5 h-5 text-[#007BB6]" />
                  <span>2. Academics &amp; Registration</span>
                </div>
                <button
                  onClick={() => onNavigate('registration')}
                  className="text-xs font-bold text-[#007BB6] hover:underline cursor-pointer"
                >
                  Manage Registration &rarr;
                </button>
              </div>
              {activeRegs.length === 0 ? (
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-3">
                  <div className="text-xs text-blue-900">
                    <strong>Course selection incomplete:</strong> You have not registered for any units in {years[0]?.name || '2025/2026'}.
                  </div>
                  <button
                    onClick={() => onNavigate('registration')}
                    className="px-3 py-1.5 rounded-lg bg-[#007BB6] text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    Register Now
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {activeRegs.slice(0, 5).map((r) => (
                    <div key={r.id} className="py-2 flex justify-between items-center">
                      <span>
                        <strong className="font-mono text-[#003366] mr-1.5">{courseMap[r.course_unit_id]?.course_code}</strong>
                        {courseMap[r.course_unit_id]?.course_name}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">{r.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3. Finances + 4. Document Center Checklist */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {canFin && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <CreditCard className="w-5 h-5 text-[#1B7A3E]" />
                  <span>3. Finances &amp; Fee Balance</span>
                </div>
                <button onClick={() => onNavigate('finance')} className="text-xs font-bold text-[#007BB6] hover:underline cursor-pointer">
                  Invoices &amp; History &rarr;
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="text-[10px] uppercase text-slate-500">Billed</div>
                  <div className="font-bold text-sm">KES {Number(clearance?.total_billed || 0).toLocaleString()}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-100">
                  <div className="text-[10px] uppercase text-emerald-700">Paid</div>
                  <div className="font-bold text-sm text-emerald-800">KES {Number(clearance?.total_paid || 0).toLocaleString()}</div>
                </div>
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-100">
                  <div className="text-[10px] uppercase text-red-700">Balance</div>
                  <div className="font-bold text-sm text-red-800">KES {Number(clearance?.outstanding_balance || 0).toLocaleString()}</div>
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className={`text-xs font-bold ${clearance?.is_financially_cleared ? 'text-emerald-700' : 'text-red-700'}`}>
                  {clearance?.is_financially_cleared ? 'Financially Cleared for Exams & Graduation' : 'Payment required for clearance'}
                </span>
                {!clearance?.is_financially_cleared && (
                  <button
                    onClick={handlePayNowMpesa}
                    className="px-3.5 py-1.5 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-xs font-bold cursor-pointer"
                  >
                    Pay Now (M-Pesa)
                  </button>
                )}
              </div>
            </div>
          )}

          {canDocs && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <FileText className="w-5 h-5 text-[#003366]" />
                  <span>4. Document Center Checklist</span>
                </div>
                <button onClick={() => onNavigate('documents')} className="text-xs font-bold text-[#007BB6] hover:underline cursor-pointer">
                  Print ID / Exam Card &rarr;
                </button>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {checklist.map((doc) => (
                  <div key={doc.id} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800">{doc.name}</span>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${doc.received ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                        {doc.received ? 'RECEIVED' : 'MISSING'}
                      </span>
                      {!doc.received && (
                        <label className="px-2 py-0.5 rounded bg-[#007BB6] text-white font-semibold cursor-pointer">
                          Upload
                          <input type="file" className="hidden" onChange={(e) => handleUploadDoc(doc.id, e.target.files?.[0])} />
                        </label>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 5. Grades & Records + 6. Helpful Links & Support */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {canGrades && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <Award className="w-5 h-5 text-amber-600" />
                  <span>5. Grades &amp; Academic Records</span>
                </div>
                <button
                  onClick={() => {
                    setDocTab('transcript')
                    onNavigate('documents')
                  }}
                  className="text-xs font-bold text-[#007BB6] hover:underline cursor-pointer"
                >
                  View Transcript &rarr;
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50"><span className="text-slate-500 block">CWA</span><strong className="text-base text-[#003366]">{cum?.cwa ?? 0}%</strong></div>
                <div className="p-2.5 rounded-lg bg-slate-50"><span className="text-slate-500 block">CGPA</span><strong className="text-base text-[#003366]">{cum?.cgpa ?? 0}</strong></div>
                <div className="p-2.5 rounded-lg bg-slate-50"><span className="text-slate-500 block">Credits</span><strong className="text-base text-emerald-700">{cum?.completed_credit_units ?? 0}/{cum?.required_credit_units ?? 0}</strong></div>
              </div>
              {results.length === 0 ? (
                <p className="text-xs text-slate-400">No published semester grades yet.</p>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {results.slice(0, 4).map((res) => {
                    const reg = regs.find((r) => r.id === res.course_registration_id)
                    const cu = reg ? courseMap[reg.course_unit_id] : null
                    return (
                      <div key={res.id} className="py-1.5 flex justify-between">
                        <span><strong className="font-mono text-[#003366] mr-1.5">{cu?.course_code}</strong>{cu?.course_name}</span>
                        <span className={`font-bold ${res.is_pass ? 'text-emerald-700' : 'text-red-600'}`}>{res.total_marks}% ({res.grade})</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {canSupport && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 font-bold text-slate-800">
                <HelpCircle className="w-5 h-5 text-[#007BB6]" />
                <span>6. Helpful Links &amp; Support</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <a href="https://elearning.mmust.ac.ke" target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#007BB6] flex items-center justify-between font-semibold text-[#003366]">
                  LMS <ExternalLink className="w-3 h-3" />
                </a>
                <a href="https://library.mmust.ac.ke" target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#007BB6] flex items-center justify-between font-semibold text-[#003366]">
                  Library <ExternalLink className="w-3 h-3" />
                </a>
                <a href="https://www.mmust.ac.ke" target="_blank" rel="noreferrer" className="p-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#007BB6] flex items-center justify-between font-semibold text-[#003366]">
                  Calendar <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <form onSubmit={handleSubmitTicket} className="flex gap-2">
                <select
                  value={ticketForm.category}
                  onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}
                  className="px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
                >
                  <option>IT Helpdesk</option>
                  <option>Registrar</option>
                  <option>Finance</option>
                </select>
                <input
                  required
                  placeholder="Describe your support request..."
                  value={ticketForm.subject}
                  onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                  className="flex-1 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
                />
                <button className="px-3 py-1.5 rounded-lg bg-[#007BB6] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                  <Send className="w-3 h-3" /> Send
                </button>
              </form>
              {tickets.length > 0 && (
                <div className="space-y-1">
                  {tickets.map((t) => (
                    <div key={t.id} className="text-[11px] p-1.5 rounded bg-blue-50 flex justify-between">
                      <span><strong>{t.id}</strong> ({t.category}): {t.subject}</span>
                      <span className="font-bold text-blue-800">{t.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  // ---- TAB: REGISTER MY UNITS ----
  if (activeTab === 'registration') {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-6 h-6 text-[#003366]" />
          <h2 className="text-xl font-bold text-slate-900">Academics &amp; Semester Unit Registration</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleRegisterMyUnit} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4 h-fit">
            <div className="text-xs font-bold uppercase text-[#003366]">
              {student.registration_number} · Approved Year {student.current_study_year}
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Course Unit</label>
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
              <strong>Study-Year Guard:</strong> Only units up to Year {student.current_study_year} are permitted until Senate Progression advances your year.
            </div>
            <button className="w-full py-2.5 rounded-lg bg-[#007BB6] hover:bg-[#005F8E] text-white text-sm font-bold cursor-pointer">
              Register Course Unit
            </button>
          </form>

          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-800">My Course Schedule &amp; Enrollment ({activeRegs.length})</h3>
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
              {regs.length === 0 && <p className="text-sm text-slate-400 py-8 text-center">No course units registered yet.</p>}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ---- TAB: GRADES, RECORDS, SUPP & SPECIAL EXAMS ----
  if (activeTab === 'exams') {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <Award className="w-6 h-6 text-[#003366]" />
          <h2 className="text-xl font-bold text-slate-900">Grades &amp; Records, Supplementary &amp; Special Exams</h2>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-slate-800">Published Grades ({results.length})</h3>
            <span className="text-xs font-bold text-[#003366]">CWA: {cum?.cwa ?? 0}% · CGPA: {cum?.cgpa ?? 0}</span>
          </div>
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
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-amber-600" /> Supplementary Exam Registration
            </h3>
            {suppEligible.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">No failed units requiring supplementary exams.</p>
            ) : (
              suppEligible.map((item) => (
                <div key={item.course_unit_id} className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm">{item.course_code} — {item.course_name}</div>
                    <div className="text-xs text-amber-900">Last Mark: {item.last_marks}% ({item.last_grade})</div>
                  </div>
                  <button onClick={() => handleRegisterSupp(item.course_unit_id)} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold cursor-pointer">
                    Register Supp
                  </button>
                </div>
              ))
            )}
          </div>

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
                placeholder="Reason (Medical / Compassionate / Official Duty)"
                value={specialForm.reason}
                onChange={(e) => setSpecialForm({ ...specialForm, reason: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
              <input
                placeholder="Supporting Document Ref"
                value={specialForm.supporting_document_ref}
                onChange={(e) => setSpecialForm({ ...specialForm, supporting_document_ref: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
              <button className="w-full py-2 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold cursor-pointer">
                Submit to Dean of School
              </button>
            </form>
            {specialApps.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                {specialApps.map((a) => (
                  <div key={a.id} className="text-xs p-2 rounded bg-purple-50 flex justify-between">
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

  // ---- TAB: FINANCES (Balance + Pay Now + History) ----
  if (activeTab === 'finance') {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <CreditCard className="w-6 h-6 text-[#003366]" />
          <h2 className="text-xl font-bold text-slate-900">My Finances, Balance &amp; Payment History</h2>
        </div>

        {clearance && (
          <div className={`p-5 rounded-xl border flex flex-wrap justify-between items-center gap-4 ${clearance.is_financially_cleared ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center gap-3">
              {clearance.is_financially_cleared ? <CheckCircle2 className="w-7 h-7 text-emerald-700" /> : <ShieldAlert className="w-7 h-7 text-red-700" />}
              <div>
                <div className="font-bold">{clearance.is_financially_cleared ? 'FINANCIALLY CLEARED' : 'TUITION BALANCE DUE'}</div>
                <div className="text-xs text-slate-700">{clearance.reason}</div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right text-xs">
                <div>Billed: <strong>KES {Number(clearance.total_billed).toLocaleString()}</strong></div>
                <div>Paid: <strong className="text-emerald-700">KES {Number(clearance.total_paid).toLocaleString()}</strong></div>
                <div>Balance: <strong className="text-red-700">KES {Number(clearance.outstanding_balance).toLocaleString()}</strong></div>
              </div>
              {!clearance.is_financially_cleared && (
                <button
                  onClick={handlePayNowMpesa}
                  className="px-4 py-2.5 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-xs font-bold shadow-sm cursor-pointer"
                >
                  Pay Now (M-Pesa)
                </button>
              )}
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
            <h3 className="font-bold text-slate-800 mb-3">Payment History</h3>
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

  // ---- TAB: DOCUMENT CENTER (Upload Checklist + Print Transcript / Exam Card / Student ID) ----
  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'checklist', label: 'Document Upload Checklist' },
              { id: 'transcript', label: 'Official Transcript' },
              { id: 'exam_card', label: 'Examination Card' },
              { id: 'student_id', label: 'Student ID Card' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setDocTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                docTab === t.id ? 'bg-[#003366] text-[#F7DC6F]' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5 inline mr-1.5" />
              {t.label}
            </button>
          ))}
        </div>
        {docTab !== 'checklist' && (
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print Official Document
          </button>
        )}
      </div>

      {docTab === 'checklist' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900">Student Document Center &amp; Compliance Checklist</h3>
              <p className="text-xs text-slate-500">Upload required admission and clearance documents. Status updates immediately.</p>
            </div>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">
              {checklist.filter((d) => d.received).length} / {checklist.length} Received
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {checklist.map((doc) => (
              <div key={doc.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sm text-slate-900">{doc.name}</div>
                  <div className="text-xs text-slate-500">
                    {doc.received ? `Uploaded: ${doc.fileName}` : 'Required document — missing'}
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      doc.received ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {doc.received ? 'RECEIVED' : 'MISSING'}
                  </span>
                  {!doc.received && (
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#007BB6] hover:bg-[#005F8E] text-white text-xs font-semibold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Upload File
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) => handleUploadDoc(doc.id, e.target.files?.[0])}
                      />
                    </label>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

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
