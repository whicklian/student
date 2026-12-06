import React, { useEffect, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  CalendarCheck,
  CheckCheck,
  CheckCircle2,
  ClipboardEdit,
  Clock,
  Download,
  FileText,
  Mail,
  Megaphone,
  Radio,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
  Users,
} from 'lucide-react'
import { api } from '../api/client'
import type { NavTab } from '../components/Layout'
import type { RealtimeEvent } from '../hooks/useRealtimeEvents'

interface Props {
  activeTab: string
  events: RealtimeEvent[]
  onNavigate: (tab: NavTab) => void
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

type AttendanceState = 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED'

interface CourseMaterial {
  id: string
  courseId: string
  title: string
  category: 'Syllabus' | 'Lecture Notes' | 'Lab Manual' | 'Past Paper' | 'Supplementary'
  fileName: string
  published: boolean
  date: string
  downloads: number
}

interface AttendanceSession {
  id: string
  courseId: string
  date: string
  topic: string
  records: Record<string, AttendanceState>
}

export const LecturerWorkspace: React.FC<Props> = ({ activeTab, events, onNavigate, notify, refreshKey }) => {
  const [courses, setCourses] = useState<any[]>([])
  const [allRowsByCourse, setAllRowsByCourse] = useState<Record<string, { student: any; reg: any; result: any | null }[]>>({})
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [metrics, setMetrics] = useState<any>(null)

  // Instructor Profile live status
  const [availability, setAvailability] = useState<'IN_OFFICE' | 'IN_LECTURE' | 'AWAY'>('IN_OFFICE')
  const [officeHours, setOfficeHours] = useState('Tue & Thu 10:00–12:00 · SPD Rm 204')
  const [editingHours, setEditingHours] = useState(false)

  // Gradebook filters & weighted CAT(30) + Exam(70) inputs
  const [searchTerm, setSearchTerm] = useState('')
  const [gradeFilter, setGradeFilter] = useState<'ALL' | 'PENDING' | 'GRADED' | 'AT_RISK' | 'SPECIAL_SUPP'>('ALL')
  const [catInputs, setCatInputs] = useState<Record<string, string>>({})
  const [examInputs, setExamInputs] = useState<Record<string, string>>({})
  const [savingBulk, setSavingBulk] = useState(false)

  // Attendance sessions & live roster
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [sessionTopic, setSessionTopic] = useState('Week 6: Trees, Graphs & Complexity')
  const [currentAttendance, setCurrentAttendance] = useState<Record<string, AttendanceState>>({})
  const [attendanceHistory, setAttendanceHistory] = useState<AttendanceSession[]>([])

  // Course Materials
  const [materials, setMaterials] = useState<CourseMaterial[]>([
    { id: 'm1', courseId: 'ALL', title: 'Course Outline & Assessment Rubric (2025/2026)', category: 'Syllabus', fileName: 'syllabus_2025.pdf', published: true, date: '2025-09-02', downloads: 42 },
    { id: 'm2', courseId: 'ALL', title: 'Week 1–5 Lecture Slides & Problem Sets', category: 'Lecture Notes', fileName: 'lectures_w1_w5.pdf', published: true, date: '2025-09-20', downloads: 38 },
    { id: 'm3', courseId: 'ALL', title: '2024 Main Examination Past Paper + Marking Guide', category: 'Past Paper', fileName: 'past_paper_2024.pdf', published: true, date: '2025-10-10', downloads: 64 },
  ])
  const [matForm, setMatForm] = useState<{ title: string; category: CourseMaterial['category']; fileName: string }>({
    title: '',
    category: 'Lecture Notes',
    fileName: '',
  })

  // Communications & Exam Scheduling
  const [msgTarget, setMsgTarget] = useState('WHOLE_CLASS')
  const [msgPriority, setMsgPriority] = useState<'GENERAL' | 'EXAM' | 'URGENT' | 'ASSIGNMENT'>('GENERAL')
  const [msgText, setMsgText] = useState('')
  const [messages, setMessages] = useState<{ id: string; target: string; priority: string; text: string; time: string }[]>([
    { id: 'a1', target: 'Whole Class', priority: 'EXAM', text: 'CAT 1 will be held Thursday 10:00 AM in SPD Hall 2. Bring your Student ID.', time: '2 hrs ago' },
  ])

  const [examSchedules, setExamSchedules] = useState([
    { id: 'e1', code: 'CSC110', type: 'Main Exam', venue: 'SPD Hall 1', slot: '12 Dec 2025 · 09:00 AM', role: 'Chief Invigilator' },
    { id: 'e2', code: 'CSC111', type: 'Practical Exam', venue: 'Computing Lab 3', slot: '15 Dec 2025 · 02:00 PM', role: 'Internal Examiner' },
    { id: 'e3', code: 'MAT110', type: 'CAT 2', venue: 'LTB 4', slot: '09 Dec 2025 · 11:00 AM', role: 'Course Lecturer' },
  ])
  const [newExam, setNewExam] = useState({ code: 'CSC110', type: 'Main Exam', venue: '', slot: '', role: 'Course Lecturer' })

  const load = async () => {
    try {
      const [cus, stds, m] = await Promise.all([
        api.listCourseUnits(),
        api.listStudents(),
        api.getMetrics().catch(() => null),
      ])
      setCourses(cus)
      setMetrics(m)
      const activeCid = selectedCourseId || cus[0]?.id || ''
      if (activeCid && !selectedCourseId) setSelectedCourseId(activeCid)

      // Fetch registrations & results for all students in parallel
      const perStudent = await Promise.all(
        stds.map(async (s) => {
          const [regs, resList] = await Promise.all([
            api.getStudentRegistrations(s.id, false),
            api.getStudentResults(s.id, false),
          ])
          return { student: s, regs, resList }
        }),
      )

      const grouped: Record<string, { student: any; reg: any; result: any | null }[]> = {}
      for (const { student, regs, resList } of perStudent) {
        const resMap = Object.fromEntries(resList.map((r: any) => [r.course_registration_id, r]))
        for (const reg of regs) {
          grouped[reg.course_unit_id] = grouped[reg.course_unit_id] || []
          grouped[reg.course_unit_id].push({ student, reg, result: resMap[reg.id] || null })
        }
      }
      setAllRowsByCourse(grouped)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    load()
  }, [refreshKey])

  const activeCourse = courses.find((c) => c.id === selectedCourseId)
  const rows = allRowsByCourse[selectedCourseId] || []
  const allRowsFlat = Object.values(allRowsByCourse).flat()
  const totalEnrolled = allRowsFlat.length
  const totalPendingMarks = allRowsFlat.filter((r) => !r.result).length
  const totalGradedAll = allRowsFlat.filter((r) => r.result)
  const overallPassRate = totalGradedAll.length
    ? Math.round((totalGradedAll.filter((r) => r.result.is_pass).length / totalGradedAll.length) * 100)
    : 0

  // Helper: compute preview total from CAT(30) + Exam(70)
  const getPreviewTotal = (regId: string): number | null => {
    const cStr = catInputs[regId]
    const eStr = examInputs[regId]
    if ((cStr === undefined || cStr === '') && (eStr === undefined || eStr === '')) return null
    const c = Number(cStr || 0)
    const e = Number(eStr || 0)
    if (Number.isNaN(c) || Number.isNaN(e)) return null
    return Math.min(100, Math.max(0, Math.round((c + e) * 100) / 100))
  }

  const previewGrade = (mark: number) => {
    if (mark >= 70) return { g: 'A', pass: true }
    if (mark >= 60) return { g: 'B', pass: true }
    if (mark >= 50) return { g: 'C', pass: true }
    if (mark >= 40) return { g: 'D', pass: true }
    return { g: 'E', pass: false }
  }

  // Submit weighted CAT (30%) + Examination (70%) via real backend Assessment & Result APIs!
  const submitSingleRow = async (regId: string) => {
    const c = Number(catInputs[regId] || 0)
    const e = Number(examInputs[regId] || 0)
    if (Number.isNaN(c) || Number.isNaN(e) || c < 0 || c > 30 || e < 0 || e > 70) {
      notify('error', 'CAT must be 0–30 and Exam must be 0–70.')
      return false
    }
    try {
      await api.recordAssessment({
        course_registration_id: regId,
        assessment_type: 'CAT',
        maximum_marks: 30,
        weight: 30,
        obtained_marks: c,
      })
      await api.recordAssessment({
        course_registration_id: regId,
        assessment_type: 'EXAMINATION',
        maximum_marks: 70,
        weight: 70,
        obtained_marks: e,
      })
      const res = await api.compileResult({ course_registration_id: regId })
      notify(
        'success',
        `Saved weighted DRAFT result: ${res.total_marks}% (${res.grade})${res.is_capped ? ' [Supp Capped]' : ''}. Ready for Registrar publication.`,
      )
      return true
    } catch (err: any) {
      notify('error', err.message)
      return false
    }
  }

  const handleBulkSave = async () => {
    const targets = rows.filter((r) => !r.result && getPreviewTotal(r.reg.id) !== null)
    if (targets.length === 0) {
      notify('info', 'Enter CAT (0–30) and/or Exam (0–70) marks for at least one pending student first.')
      return
    }
    setSavingBulk(true)
    let savedCount = 0
    for (const row of targets) {
      const ok = await submitSingleRow(row.reg.id)
      if (ok) savedCount++
    }
    setSavingBulk(false)
    if (savedCount > 0) {
      notify('success', `Bulk submitted ${savedCount} weighted DRAFT result(s) to the Senate publication queue.`)
      load()
    }
  }

  const handleExportCsv = () => {
    const header = 'RegNumber,StudentName,Sitting,Marks,Grade,Status\n'
    const body = rows
      .map(({ student, reg, result }) =>
        `${student.registration_number},"${student.first_name} ${student.last_name}",${reg.status},${result?.total_marks ?? ''},${result?.grade ?? ''},${result?.result_status ?? 'PENDING'}`,
      )
      .join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `MMUST_Gradebook_${activeCourse?.course_code || 'course'}.csv`
    a.click()
    URL.revokeObjectURL(url)
    notify('success', 'Gradebook CSV exported.')
  }

  const handleImportCsv = async (file?: File) => {
    if (!file) return
    const text = await file.text()
    const lines = text.split(/\r?\n/).slice(1).filter(Boolean)
    let imported = 0
    for (const line of lines) {
      const [regNo, , , markStr] = line.split(',')
      const match = rows.find((r) => r.student.registration_number.toUpperCase() === (regNo || '').trim().toUpperCase())
      const mark = Number(markStr)
      if (match && !match.result && !Number.isNaN(mark)) {
        try {
          await api.compileResult({ course_registration_id: match.reg.id, total_marks: mark })
          imported++
        } catch {
          // ignore row error
        }
      }
    }
    notify('success', `Imported ${imported} mark(s) from ${file.name}.`)
    load()
  }

  // Attendance helpers
  const courseSessions = attendanceHistory.filter((s) => s.courseId === selectedCourseId)
  const getStudentAttendancePct = (regId: string) => {
    const allStatuses: AttendanceState[] = [
      ...courseSessions.map((s) => s.records[regId] || 'PRESENT'),
      currentAttendance[regId] || 'PRESENT',
    ]
    const attended = allStatuses.filter((st) => st === 'PRESENT' || st === 'LATE' || st === 'EXCUSED').length
    return Math.round((attended / allStatuses.length) * 100)
  }

  const handleMarkAllPresent = () => {
    const next: Record<string, AttendanceState> = {}
    rows.forEach((r) => {
      next[r.reg.id] = 'PRESENT'
    })
    setCurrentAttendance(next)
    notify('info', `Marked all ${rows.length} student(s) Present.`)
  }

  const handleSaveAttendanceSession = () => {
    if (rows.length === 0) {
      notify('info', 'No enrolled students to save attendance for.')
      return
    }
    const snapshot: Record<string, AttendanceState> = {}
    rows.forEach((r) => {
      snapshot[r.reg.id] = currentAttendance[r.reg.id] || 'PRESENT'
    })
    setAttendanceHistory((prev) => [
      { id: String(Date.now()), courseId: selectedCourseId, date: sessionDate, topic: sessionTopic || 'Lecture Session', records: snapshot },
      ...prev,
    ])
    notify('success', `Saved attendance session (${sessionDate}) for ${activeCourse?.course_code}.`)
  }

  const handleExportAttendanceCsv = () => {
    const header = 'RegNumber,StudentName,AttendancePct,ExamEligible(>=75%)\n'
    const body = rows
      .map(({ student, reg }) => {
        const pct = getStudentAttendancePct(reg.id)
        return `${student.registration_number},"${student.first_name} ${student.last_name}",${pct}%,${pct >= 75 ? 'ELIGIBLE' : 'BARRED(<75%)'}`
      })
      .join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `MMUST_Attendance_${activeCourse?.course_code || 'course'}.csv`
    a.click()
    URL.revokeObjectURL(url)
    notify('success', 'Term Attendance & 75% Eligibility Report exported.')
  }

  // Materials helpers
  const visibleMaterials = materials.filter((m) => m.courseId === 'ALL' || m.courseId === selectedCourseId)
  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault()
    if (!matForm.title.trim()) return
    setMaterials((prev) => [
      {
        id: String(Date.now()),
        courseId: selectedCourseId,
        title: matForm.title.trim(),
        category: matForm.category,
        fileName: matForm.fileName || `${matForm.title.toLowerCase().replace(/\s+/g, '_')}.pdf`,
        published: true,
        date: new Date().toISOString().slice(0, 10),
        downloads: 0,
      },
      ...prev,
    ])
    setMatForm({ title: '', category: 'Lecture Notes', fileName: '' })
    notify('success', `Published "${matForm.title}" to ${activeCourse?.course_code} students.`)
  }

  // Comms helpers
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault()
    if (!msgText.trim()) return
    const targetLabel = msgTarget === 'WHOLE_CLASS' ? `Whole Class (${activeCourse?.course_code || 'All'})` : `Direct: ${msgTarget}`
    setMessages((prev) => [
      { id: String(Date.now()), target: targetLabel, priority: msgPriority, text: msgText.trim(), time: 'Just now' },
      ...prev,
    ])
    setMsgText('')
    notify('success', `Dispatched ${msgPriority} message to ${targetLabel}.`)
  }

  const handleScheduleExam = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newExam.venue.trim() || !newExam.slot.trim()) return
    setExamSchedules((prev) => [{ id: String(Date.now()), ...newExam }, ...prev])
    setNewExam({ ...newExam, venue: '', slot: '' })
    notify('success', `Scheduled ${newExam.type} for ${newExam.code}.`)
  }

  // =========================================================================
  // TAB 1: FACULTY DASHBOARD (lecturer_home)
  // =========================================================================
  if (activeTab === 'lecturer_home') {
    const classEvents = events.filter((ev) =>
      ['COURSE_REGISTERED', 'ASSESSMENT_RECORDED', 'RESULT_CREATED', 'RESULT_PUBLISHED', 'SPECIAL_EXAM_APPROVED', 'SUPPLEMENTARY_EXAM_REGISTERED'].includes(ev.event_type),
    )

    return (
      <div className="space-y-6">
        {/* Executive Instructor Profile Header */}
        <div className="rounded-2xl bg-gradient-to-r from-[#0B2D48] via-[#0F4C75] to-[#007BB6] text-white p-6 shadow-lg border-b-4 border-[#D4AF37] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-16 h-16 rounded-2xl bg-white text-[#0B2D48] flex items-center justify-center font-serif-institutional font-bold text-2xl shadow-md">
                SO
              </div>
              <span
                className={`w-4 h-4 rounded-full border-2 border-white absolute -bottom-1 -right-1 ${
                  availability === 'IN_OFFICE' ? 'bg-emerald-400' : availability === 'IN_LECTURE' ? 'bg-amber-400' : 'bg-slate-400'
                }`}
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#F7DC6F]">
                  Faculty Command Center · SCI
                </span>
                <select
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as any)}
                  className="text-[11px] font-bold bg-white/15 border border-white/25 rounded-full px-2.5 py-0.5 text-white cursor-pointer"
                >
                  <option value="IN_OFFICE" className="text-slate-900">● In Office (Available)</option>
                  <option value="IN_LECTURE" className="text-slate-900">● In Lecture Hall</option>
                  <option value="AWAY" className="text-slate-900">● Out of Office</option>
                </select>
              </div>
              <h2 className="font-serif-institutional text-2xl font-bold mt-1">Dr. Samuel Ochieng, PhD</h2>
              <div className="text-xs text-cyan-100 mt-0.5">
                Senior Lecturer · Department of Computer Science · PF: LEC/SCI/0142
              </div>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-xs rounded-xl p-3.5 border border-white/15 text-xs space-y-1.5 min-w-72">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[#F7DC6F] font-semibold">
                <Clock className="w-3.5 h-3.5" /> Office Hours
              </span>
              <button
                onClick={() => setEditingHours(!editingHours)}
                className="text-[10px] underline text-cyan-100 cursor-pointer"
              >
                {editingHours ? 'Done' : 'Edit'}
              </button>
            </div>
            {editingHours ? (
              <input
                value={officeHours}
                onChange={(e) => setOfficeHours(e.target.value)}
                className="w-full px-2 py-1 rounded bg-white text-slate-900 text-xs"
              />
            ) : (
              <div className="font-semibold text-white">{officeHours}</div>
            )}
            <div className="flex items-center justify-between text-cyan-100 pt-1 border-t border-white/10">
              <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> s.ochieng@mmust.ac.ke</span>
              <span>SLA &le; 24h</span>
            </div>
          </div>
        </div>

        {/* Real-Time Faculty KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-[11px] uppercase font-bold text-slate-500">Assigned Units</div>
            <div className="text-2xl font-bold text-[#003366] mt-1">{courses.length}</div>
            <div className="text-[11px] text-slate-400">2025/2026 Term</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-[11px] uppercase font-bold text-slate-500">Enrolled Students</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{totalEnrolled}</div>
            <div className="text-[11px] text-slate-400">Across all classes</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-[11px] uppercase font-bold text-amber-700">Pending Marks</div>
            <div className="text-2xl font-bold text-amber-600 mt-1">{totalPendingMarks}</div>
            <div className="text-[11px] text-slate-400">Awaiting entry</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-[11px] uppercase font-bold text-emerald-700">Class Pass Rate</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{overallPassRate}%</div>
            <div className="text-[11px] text-slate-400">{totalGradedAll.length} graded</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-[11px] uppercase font-bold text-[#007BB6] flex items-center gap-1">
              <Radio className="w-3 h-3 animate-pulse text-emerald-500" /> Redis Real-Time
            </div>
            <div className="text-xl font-bold text-emerald-700 mt-1">
              {metrics?.redis?.connected ? `${metrics.redis.ping_ms}ms` : 'Live'}
            </div>
            <div className="text-[11px] text-slate-400">P99: {metrics?.latency?.p99_ms ?? 0}ms</div>
          </div>
        </div>

        {/* Assigned Courses Quick-Launch + Live Class Event Stream */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#003366]" /> My Teaching Units (Click to Open Gradebook)
              </h3>
              <button onClick={() => onNavigate('courses')} className="text-xs font-bold text-[#007BB6] hover:underline cursor-pointer">
                Manage Materials &rarr;
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {courses.map((c) => {
                const cRows = allRowsByCourse[c.id] || []
                const cGraded = cRows.filter((r) => r.result).length
                const cPending = cRows.length - cGraded
                return (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl border border-slate-200 hover:border-[#007BB6] hover:shadow-sm transition bg-slate-50/60 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded bg-[#003366] text-[#F7DC6F]">
                          {c.course_code}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-500">Y{c.study_year} · {c.credit_units} CU</span>
                      </div>
                      <div className="font-bold text-sm text-slate-900 mt-2">{c.course_name}</div>
                      <div className="text-xs text-slate-500 mt-1">
                        {cRows.length} enrolled · <span className={cPending > 0 ? 'text-amber-700 font-semibold' : 'text-emerald-700'}>{cPending} pending marks</span>
                      </div>
                    </div>
                    <div className="flex gap-2 pt-2 border-t border-slate-200/70">
                      <button
                        onClick={() => {
                          setSelectedCourseId(c.id)
                          onNavigate('grading')
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-[#003366] hover:bg-[#002248] text-white text-xs font-bold cursor-pointer"
                      >
                        Gradebook
                      </button>
                      <button
                        onClick={() => {
                          setSelectedCourseId(c.id)
                          onNavigate('attendance')
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold cursor-pointer"
                      >
                        Attendance
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Live Real-Time Class Activity Feed */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600" /> Live Academic Stream
              </h3>
              <span className="text-[11px] text-emerald-700 font-semibold">Real-Time SSE</span>
            </div>
            <div className="flex-1 max-h-72 overflow-y-auto space-y-2 pr-1">
              {(classEvents.length > 0 ? classEvents : events).slice(0, 12).map((ev, i) => (
                <div key={`${ev.entity_id}-${i}`} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs">
                  <div className="flex justify-between items-center mb-0.5">
                    <span className="text-[10px] font-bold uppercase text-[#007BB6]">{ev.event_type}</span>
                    <span className="text-[10px] text-slate-400">{new Date(ev.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-slate-700">{ev.summary}</div>
                </div>
              ))}
              {events.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-8">Waiting for live student registrations or exam events...</p>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // TAB 2: ADVANCED GRADEBOOK & WEIGHTED ASSESSMENT ENGINE (grading)
  // =========================================================================
  if (activeTab === 'grading') {
    const graded = rows.filter((r) => r.result)
    const passing = graded.filter((r) => r.result.is_pass)
    const atRisk = graded.filter((r) => !r.result.is_pass)
    const marksArr = graded.map((r) => Number(r.result.total_marks))
    const meanMark = marksArr.length ? (marksArr.reduce((a, b) => a + b, 0) / marksArr.length).toFixed(1) : '—'
    const highestMark = marksArr.length ? Math.max(...marksArr).toFixed(1) : '—'
    const lowestMark = marksArr.length ? Math.min(...marksArr).toFixed(1) : '—'

    const gradeCounts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 }
    graded.forEach((r) => {
      const letter = String(r.result.grade || 'E')[0]
      if (letter in gradeCounts) gradeCounts[letter]++
      else gradeCounts.E++
    })

    const filteredRows = rows.filter(({ student, reg, result }) => {
      const q = searchTerm.toLowerCase()
      const matchesQuery =
        !q ||
        student.registration_number.toLowerCase().includes(q) ||
        `${student.first_name} ${student.last_name}`.toLowerCase().includes(q)
      if (!matchesQuery) return false
      if (gradeFilter === 'PENDING') return !result
      if (gradeFilter === 'GRADED') return !!result
      if (gradeFilter === 'AT_RISK') return !!result && !result.is_pass
      if (gradeFilter === 'SPECIAL_SUPP') return reg.status === 'SUPPLEMENTARY' || reg.status === 'SPECIAL_EXAM'
      return true
    })

    return (
      <div className="space-y-5">
        {/* Top Action Bar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <ClipboardEdit className="w-5 h-5 text-[#003366]" />
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-bold text-[#003366]"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.course_code} — {c.course_name} (Y{c.study_year} · {c.credit_units} CU)
                </option>
              ))}
            </select>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-[#003366] border border-blue-200">
              Weighted Scheme: CAT 30% + Exam 70% = 100%
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Import CSV
              <input type="file" accept=".csv" className="hidden" onChange={(e) => handleImportCsv(e.target.files?.[0])} />
            </label>
            <button onClick={handleExportCsv} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold cursor-pointer">
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button
              onClick={handleBulkSave}
              disabled={savingBulk}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" /> {savingBulk ? 'Saving...' : 'Bulk Submit All Drafts'}
            </button>
          </div>
        </div>

        {/* Analytics & Grade Distribution Histogram */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-slate-50">
              <div className="text-[10px] uppercase font-bold text-slate-500">Class Mean</div>
              <div className="text-xl font-bold text-[#003366] mt-0.5">{meanMark}{meanMark !== '—' ? '%' : ''}</div>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50">
              <div className="text-[10px] uppercase font-bold text-emerald-700">Pass Rate</div>
              <div className="text-xl font-bold text-emerald-800 mt-0.5">
                {graded.length ? `${Math.round((passing.length / graded.length) * 100)}%` : '—'}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-blue-50">
              <div className="text-[10px] uppercase font-bold text-blue-700">Highest / Lowest</div>
              <div className="text-sm font-bold text-[#003366] mt-1">{highestMark}% / {lowestMark}%</div>
            </div>
            <div className={`p-3 rounded-lg ${atRisk.length > 0 ? 'bg-red-50' : 'bg-slate-50'}`}>
              <div className={`text-[10px] uppercase font-bold ${atRisk.length > 0 ? 'text-red-700' : 'text-slate-500'}`}>At-Risk (&lt;40%)</div>
              <div className={`text-xl font-bold mt-0.5 ${atRisk.length > 0 ? 'text-red-700' : 'text-slate-800'}`}>{atRisk.length}</div>
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#007BB6]" /> Live Grade Distribution ({graded.length} of {rows.length} graded)
              </span>
              {atRisk.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-full">
                  <AlertTriangle className="w-3 h-3" /> {atRisk.length} failing student(s) flagged
                </span>
              )}
            </div>
            <div className="grid grid-cols-5 gap-4 items-end h-24 pt-2">
              {(['A', 'B', 'C', 'D', 'E'] as const).map((g) => {
                const cnt = gradeCounts[g]
                const pct = graded.length ? Math.round((cnt / graded.length) * 100) : 0
                return (
                  <div key={g} className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-semibold text-slate-500">{pct}%</span>
                    <div className="w-full bg-slate-100 rounded-t-lg h-14 flex items-end overflow-hidden border border-slate-200/70">
                      <div
                        className={`w-full transition-all duration-300 ${
                          g === 'A' ? 'bg-emerald-600' : g === 'E' ? 'bg-red-500' : 'bg-[#007BB6]'
                        }`}
                        style={{ height: `${Math.max(pct, cnt > 0 ? 18 : 0)}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-slate-800">Grade {g} ({cnt})</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Search & Filter Bar + Interactive Weighted Gradebook Table */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-56 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                placeholder="Search student name or Reg No..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
              {(
                [
                  { id: 'ALL', label: `All (${rows.length})` },
                  { id: 'PENDING', label: `Pending (${rows.filter((r) => !r.result).length})` },
                  { id: 'GRADED', label: `Graded (${graded.length})` },
                  { id: 'AT_RISK', label: `Failing (${atRisk.length})` },
                  { id: 'SPECIAL_SUPP', label: 'Supp / Special' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setGradeFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg cursor-pointer transition ${
                    gradeFilter === f.id ? 'bg-[#003366] text-[#F7DC6F]' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredRows.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No candidates match this filter for <strong>{activeCourse?.course_code}</strong>.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-[11px] uppercase text-slate-500 border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="py-2.5 px-3">Student &amp; Reg No</th>
                    <th className="py-2.5 px-2">Sitting</th>
                    <th className="py-2.5 px-2 text-center">CAT (/30)</th>
                    <th className="py-2.5 px-2 text-center">Exam (/70)</th>
                    <th className="py-2.5 px-2 text-center">Total / Grade</th>
                    <th className="py-2.5 px-2">Status</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map(({ student, reg, result }) => {
                    const prev = getPreviewTotal(reg.id)
                    const prevG = prev !== null ? previewGrade(prev) : null
                    return (
                      <tr key={reg.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">{student.first_name} {student.last_name}</div>
                          <div className="font-mono text-xs text-[#003366]">{student.registration_number}</div>
                        </td>
                        <td className="py-3 px-2">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            reg.status === 'SUPPLEMENTARY' ? 'bg-amber-100 text-amber-800'
                              : reg.status === 'SPECIAL_EXAM' ? 'bg-purple-100 text-purple-800'
                                : 'bg-slate-100 text-slate-700'
                          }`}>
                            {reg.status} #{reg.attempt_number}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-center">
                          {result ? (
                            <span className="text-xs text-slate-400">Compiled</span>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              max={30}
                              step="0.5"
                              placeholder="0–30"
                              value={catInputs[reg.id] ?? ''}
                              onChange={(e) => setCatInputs((p) => ({ ...p, [reg.id]: e.target.value }))}
                              className="w-16 px-2 py-1 border border-slate-300 rounded text-xs text-center font-mono"
                            />
                          )}
                        </td>
                        <td className="py-3 px-2 text-center">
                          {result ? (
                            <span className="text-xs text-slate-400">Compiled</span>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              max={70}
                              step="0.5"
                              placeholder="0–70"
                              value={examInputs[reg.id] ?? ''}
                              onChange={(e) => setExamInputs((p) => ({ ...p, [reg.id]: e.target.value }))}
                              className="w-16 px-2 py-1 border border-slate-300 rounded text-xs text-center font-mono"
                            />
                          )}
                        </td>
                        <td className="py-3 px-2 text-center">
                          {result ? (
                            <div>
                              <span className={`font-bold ${result.is_pass ? 'text-emerald-700' : 'text-red-600'}`}>
                                {result.total_marks}% ({result.grade})
                              </span>
                              {result.is_capped && (
                                <div className="text-[10px] text-amber-700">Raw {result.raw_marks}% capped</div>
                              )}
                            </div>
                          ) : prev !== null && prevG ? (
                            <span className={`font-bold text-xs px-2 py-0.5 rounded ${prevG.pass ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                              {prev}% ({prevG.g})
                            </span>
                          ) : (
                            <span className="text-xs text-slate-300">—</span>
                          )}
                        </td>
                        <td className="py-3 px-2">
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                            result?.result_status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800'
                              : result ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-500'
                          }`}>
                            {result?.result_status || 'PENDING'}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          {!result ? (
                            <button
                              onClick={async () => {
                                const ok = await submitSingleRow(reg.id)
                                if (ok) load()
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#003366] hover:bg-[#002248] text-white text-xs font-bold cursor-pointer"
                            >
                              Save Draft
                            </button>
                          ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" />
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
      </div>
    )
  }

  // =========================================================================
  // TAB 3: SMART ATTENDANCE & 75% EXAM ELIGIBILITY ROSTER (attendance)
  // =========================================================================
  if (activeTab === 'attendance') {
    const barredCount = rows.filter((r) => getStudentAttendancePct(r.reg.id) < 75).length

    return (
      <div className="space-y-5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-sm font-bold text-[#003366]"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.course_code} — {c.course_name}</option>
              ))}
            </select>
            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs"
            />
            <input
              value={sessionTopic}
              onChange={(e) => setSessionTopic(e.target.value)}
              placeholder="Lecture Topic"
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs min-w-56"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={handleMarkAllPresent} className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold cursor-pointer">
              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" /> Mark All Present
            </button>
            <button onClick={handleSaveAttendanceSession} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#003366] text-[#F7DC6F] text-xs font-bold cursor-pointer">
              <Save className="w-3.5 h-3.5" /> Save Session
            </button>
            <button onClick={handleExportAttendanceCsv} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[#1B7A3E] text-white text-xs font-bold cursor-pointer">
              <Download className="w-3.5 h-3.5" /> Term Report CSV
            </button>
          </div>
        </div>

        {barredCount > 0 && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2 font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span><strong>MMUST 75% Attendance Rule Alert:</strong> {barredCount} student(s) currently below the 75% minimum attendance required to sit final examinations.</span>
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-slate-800">Digital Attendance Roster — {activeCourse?.course_code}</h3>
            <span className="text-xs text-slate-500">{courseSessions.length} saved session(s) this term</span>
          </div>
          {rows.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">No students enrolled in this course unit yet.</p>
          ) : (
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Today&apos;s Roll Call</th>
                  <th className="py-2 pr-3">Term Attendance %</th>
                  <th className="py-2">Exam Eligibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(({ student, reg }) => {
                  const st = currentAttendance[reg.id] || 'PRESENT'
                  const pct = getStudentAttendancePct(reg.id)
                  return (
                    <tr key={reg.id}>
                      <td className="py-3 pr-3">
                        <div className="font-bold text-slate-900">{student.first_name} {student.last_name}</div>
                        <div className="font-mono text-xs text-[#003366]">{student.registration_number}</div>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-xs font-bold">
                          {(['PRESENT', 'LATE', 'ABSENT', 'EXCUSED'] as AttendanceState[]).map((opt) => (
                            <button
                              key={opt}
                              onClick={() => setCurrentAttendance((prev) => ({ ...prev, [reg.id]: opt }))}
                              className={`px-2.5 py-1 cursor-pointer ${
                                st === opt
                                  ? opt === 'PRESENT' ? 'bg-emerald-600 text-white'
                                    : opt === 'LATE' ? 'bg-amber-500 text-white'
                                      : opt === 'EXCUSED' ? 'bg-blue-600 text-white'
                                        : 'bg-red-600 text-white'
                                  : 'bg-white text-slate-500 hover:bg-slate-50'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 pr-3 w-48">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${pct >= 75 ? 'bg-emerald-600' : 'bg-red-600'}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-xs font-bold w-10">{pct}%</span>
                        </div>
                      </td>
                      <td className="py-3">
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${pct >= 75 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}`}>
                          {pct >= 75 ? 'ELIGIBLE' : 'AT RISK (<75%)'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    )
  }

  // =========================================================================
  // TAB 4: COURSES & LEARNING MATERIALS REPOSITORY (courses)
  // =========================================================================
  if (activeTab === 'courses') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 h-fit">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#003366]" /> Select Teaching Unit
            </h3>
            <div className="space-y-2">
              {courses.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCourseId(c.id)}
                  className={`w-full p-3 rounded-xl border text-left transition cursor-pointer ${
                    c.id === selectedCourseId ? 'border-[#007BB6] bg-blue-50/70' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#003366] text-[#F7DC6F]">{c.course_code}</span>
                    <span className="text-[11px] text-slate-500">Y{c.study_year} · {c.credit_units} CU</span>
                  </div>
                  <div className="font-bold text-xs text-slate-900 mt-1.5">{c.course_name}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#1B7A3E]" /> Syllabus, Notes &amp; Past Papers — {activeCourse?.course_code}
              </h3>
              <span className="text-xs text-slate-500">{visibleMaterials.length} resource(s)</span>
            </div>

            <form onSubmit={handleAddMaterial} className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <select
                value={matForm.category}
                onChange={(e) => setMatForm({ ...matForm, category: e.target.value as any })}
                className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
              >
                <option>Syllabus</option>
                <option>Lecture Notes</option>
                <option>Lab Manual</option>
                <option>Past Paper</option>
                <option>Supplementary</option>
              </select>
              <input
                required
                placeholder="Resource Title (e.g. Week 6 Slides)"
                value={matForm.title}
                onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
                className="sm:col-span-2 px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
              />
              <button className="px-4 py-2 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Publish
              </button>
            </form>

            <div className="divide-y divide-slate-100">
              {visibleMaterials.map((m) => (
                <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-100 text-[#003366] mr-2">
                      {m.category}
                    </span>
                    <span className="font-bold text-sm text-slate-900">{m.title}</span>
                    <div className="text-slate-400 mt-0.5">{m.fileName} · Uploaded {m.date} · {m.downloads} student downloads</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setMaterials((prev) => prev.map((x) => (x.id === m.id ? { ...x, published: !x.published } : x)))}
                      className={`px-2.5 py-1 rounded-full font-bold cursor-pointer ${m.published ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}
                    >
                      {m.published ? 'Visible to Class' : 'Hidden Draft'}
                    </button>
                    <button
                      onClick={() => setMaterials((prev) => prev.filter((x) => x.id !== m.id))}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // TAB 5: COMMUNICATION HUB & EXAM INVIGILATION DESK (comms)
  // =========================================================================
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Direct Student Messaging & Class Announcements */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#007BB6]" /> Class Announcements &amp; Direct Student Messaging
        </h3>
        <form onSubmit={handleSendMessage} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={msgTarget}
              onChange={(e) => setMsgTarget(e.target.value)}
              className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs"
            >
              <option value="WHOLE_CLASS">Broadcast: Whole Class ({activeCourse?.course_code || 'All'})</option>
              {rows.map(({ student }) => (
                <option key={student.id} value={student.registration_number}>
                  Direct: {student.first_name} {student.last_name} ({student.registration_number})
                </option>
              ))}
            </select>
            <select
              value={msgPriority}
              onChange={(e) => setMsgPriority(e.target.value as any)}
              className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs"
            >
              <option value="GENERAL">General Notice</option>
              <option value="EXAM">Examination Notice</option>
              <option value="ASSIGNMENT">Assignment / CAT</option>
              <option value="URGENT">Urgent Alert</option>
            </select>
          </div>
          <textarea
            required
            rows={3}
            placeholder="Write announcement or direct message to student..."
            value={msgText}
            onChange={(e) => setMsgText(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
          />
          <button className="w-full py-2.5 rounded-lg bg-[#007BB6] hover:bg-[#005F8E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
            <Send className="w-3.5 h-3.5" /> Send Message
          </button>
        </form>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          {messages.map((m) => (
            <div key={m.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between items-center">
                <span className="font-bold text-[#003366]">{m.target}</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${m.priority === 'URGENT' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-800'}`}>
                  {m.priority} · {m.time}
                </span>
              </div>
              <p className="text-slate-700">{m.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Exam Scheduling & Invigilation Assignments */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <CalendarCheck className="w-5 h-5 text-[#1B7A3E]" /> Exam Scheduling &amp; Invigilation Roster
        </h3>
        <form onSubmit={handleScheduleExam} className="space-y-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newExam.code}
              onChange={(e) => setNewExam({ ...newExam, code: e.target.value })}
              className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white font-mono"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.course_code}>{c.course_code}</option>
              ))}
            </select>
            <select
              value={newExam.type}
              onChange={(e) => setNewExam({ ...newExam, type: e.target.value })}
              className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            >
              <option>Main Exam</option>
              <option>CAT</option>
              <option>Practical Exam</option>
              <option>Supplementary Exam</option>
              <option>Special Exam</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Venue (e.g. SPD Hall 1)"
              value={newExam.venue}
              onChange={(e) => setNewExam({ ...newExam, venue: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            />
            <input
              required
              placeholder="Date & Time (e.g. 18 Dec · 9AM)"
              value={newExam.slot}
              onChange={(e) => setNewExam({ ...newExam, slot: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
            />
          </div>
          <button className="w-full py-2 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-xs font-bold cursor-pointer">
            Add to Exam Schedule
          </button>
        </form>

        <div className="space-y-2">
          {examSchedules.map((ex) => (
            <div key={ex.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between items-center text-xs">
              <div>
                <span className="font-mono font-bold text-[#003366] mr-2">{ex.code}</span>
                <span className="font-semibold">{ex.type}</span> · {ex.venue}
                <div className="text-[11px] text-slate-500 mt-0.5">Role: {ex.role}</div>
              </div>
              <span className="font-bold text-[#003366] shrink-0">{ex.slot}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
