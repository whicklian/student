import React, { useEffect, useState } from 'react'
import {
  BarChart3,
  BookOpen,
  CalendarCheck,
  ClipboardEdit,
  Clock,
  Download,
  Mail,
  Megaphone,
  Upload,
  Users,
} from 'lucide-react'
import { api } from '../api/client'
import { hasPermission } from '../config/rbac'

interface Props {
  activeTab: string
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

type AttendanceState = 'PRESENT' | 'ABSENT' | 'LATE'

export const LecturerWorkspace: React.FC<Props> = ({ activeTab, notify, refreshKey }) => {
  const [courses, setCourses] = useState<any[]>([])
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [rows, setRows] = useState<{ student: any; reg: any; result: any | null }[]>([])
  const [markInputs, setMarkInputs] = useState<Record<string, string>>({})
  const [attendance, setAttendance] = useState<Record<string, AttendanceState>>({})

  const [materials, setMaterials] = useState<{ id: string; courseId: string; title: string; type: string; date: string }[]>([
    { id: 'm1', courseId: 'ALL', title: 'Course Syllabus & Grading Rubric (2025/2026)', type: 'Syllabus PDF', date: '2025-09-02' },
    { id: 'm2', courseId: 'ALL', title: 'Week 1–4 Lecture Notes & Lab Exercises', type: 'Lecture Notes', date: '2025-09-18' },
  ])
  const [materialTitle, setMaterialTitle] = useState('')

  const [announcements, setAnnouncements] = useState<{ id: string; target: string; text: string; time: string }[]>([
    { id: 'a1', target: 'Whole Class', text: 'CAT 1 will be held next Thursday at 10:00 AM in SPD Hall 2.', time: 'Yesterday' },
  ])
  const [msgTarget, setMsgTarget] = useState('WHOLE_CLASS')
  const [announcementText, setAnnouncementText] = useState('')

  const [examSchedules, setExamSchedules] = useState([
    { code: 'CSC110', type: 'Main Exam', venue: 'SPD Hall 1', slot: '12 Dec · 09:00 AM', role: 'Chief Invigilator' },
    { code: 'CSC111', type: 'Practical Exam', venue: 'Lab 3', slot: '15 Dec · 02:00 PM', role: 'Internal Examiner' },
  ])
  const [newExam, setNewExam] = useState({ code: 'MAT110', venue: '', slot: '' })

  const load = async () => {
    try {
      const [cus, stds] = await Promise.all([api.listCourseUnits(), api.listStudents()])
      setCourses(cus)
      const cid = selectedCourseId || cus[0]?.id || ''
      if (cid && !selectedCourseId) setSelectedCourseId(cid)

      if (cid) {
        const allRows: { student: any; reg: any; result: any | null }[] = []
        for (const s of stds) {
          const [regs, resList] = await Promise.all([
            api.getStudentRegistrations(s.id, false),
            api.getStudentResults(s.id, false),
          ])
          const resMap = Object.fromEntries(resList.map((r: any) => [r.course_registration_id, r]))
          for (const reg of regs) {
            if (reg.course_unit_id === cid) {
              allRows.push({ student: s, reg, result: resMap[reg.id] || null })
            }
          }
        }
        setRows(allRows)
      }
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    load()
  }, [selectedCourseId, refreshKey])

  const activeCourse = courses.find((c) => c.id === selectedCourseId)

  const handleSubmitMark = async (regId: string) => {
    const val = Number(markInputs[regId])
    if (Number.isNaN(val) || markInputs[regId] === undefined || markInputs[regId] === '') {
      notify('error', 'Enter a valid mark (0 - 100).')
      return
    }
    try {
      const res = await api.compileResult({ course_registration_id: regId, total_marks: val })
      notify('success', `Submitted DRAFT mark (${res.sitting_type}): ${res.total_marks}% (${res.grade}).`)
      load()
    } catch (err: any) {
      notify('error', err.message)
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
    a.download = `gradebook_${activeCourse?.course_code || 'course'}.csv`
    a.click()
    URL.revokeObjectURL(url)
    notify('success', 'Gradebook exported to CSV.')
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
          // skip failed row
        }
      }
    }
    notify('success', `Imported ${imported} grade(s) from ${file.name}.`)
    load()
  }

  const handleExportAttendanceReport = () => {
    const header = 'RegNumber,StudentName,AttendanceStatus\n'
    const body = rows
      .map(({ student, reg }) => `${student.registration_number},"${student.first_name} ${student.last_name}",${attendance[reg.id] || 'PRESENT'}`)
      .join('\n')
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `attendance_report_${activeCourse?.course_code || 'course'}.csv`
    a.click()
    URL.revokeObjectURL(url)
    notify('success', 'Term Attendance Report generated & downloaded.')
  }

  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault()
    if (!materialTitle.trim()) return
    setMaterials((prev) => [
      { id: String(Date.now()), courseId: selectedCourseId, title: materialTitle.trim(), type: 'Uploaded Material', date: new Date().toISOString().slice(0, 10) },
      ...prev,
    ])
    setMaterialTitle('')
    notify('success', 'Course material uploaded.')
  }

  const handlePostAnnouncement = (e: React.FormEvent) => {
    e.preventDefault()
    if (!announcementText.trim()) return
    const targetLabel = msgTarget === 'WHOLE_CLASS' ? 'Whole Class' : `Direct: ${msgTarget}`
    setAnnouncements((prev) => [{ id: String(Date.now()), target: targetLabel, text: announcementText.trim(), time: 'Just now' }, ...prev])
    setAnnouncementText('')
    notify('success', `Message delivered to ${targetLabel}.`)
  }

  const handleScheduleExam = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newExam.venue.trim() || !newExam.slot.trim()) return
    setExamSchedules((prev) => [
      { code: newExam.code, type: 'Scheduled Exam', venue: newExam.venue, slot: newExam.slot, role: 'Invigilator' },
      ...prev,
    ])
    setNewExam({ ...newExam, venue: '', slot: '' })
    notify('success', `Exam scheduled for ${newExam.code}.`)
  }

  // Grade distribution analytics for visual bar chart
  const graded = rows.filter((r) => r.result)
  const gradeCounts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0 }
  graded.forEach((r) => {
    const letter = String(r.result.grade || 'E')[0]
    if (letter in gradeCounts) gradeCounts[letter]++
    else gradeCounts.E++
  })

  const canMaterials = hasPermission('LECTURER', 'lecturer.courses_materials')
  const canGradebook = hasPermission('LECTURER', 'lecturer.gradebook')
  const canAttendance = hasPermission('LECTURER', 'lecturer.attendance')
  const canAnnounce = hasPermission('LECTURER', 'lecturer.announcements')

  // Suppress unused activeTab warning while supporting both tabs cleanly
  void activeTab

  return (
    <div className="space-y-6">
      {/* 1. Instructor Profile Widget (Always Visible at Top!) */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0F3D5E] via-[#155E75] to-[#0E7490] text-white p-5 shadow-lg flex flex-wrap items-center justify-between gap-4 border-b-4 border-[#D4AF37]">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-white text-[#0F3D5E] flex items-center justify-center font-bold text-xl shadow-md shrink-0">
            SO
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#F7DC6F]">
              1. Instructor Profile · MMUST Faculty Portal
            </div>
            <h2 className="font-serif-institutional text-xl font-bold">Dr. Samuel Ochieng, PhD</h2>
            <div className="text-xs text-cyan-100">Senior Lecturer · Department of Computer Science (SCI)</div>
          </div>
        </div>
        <div className="text-xs bg-white/10 rounded-xl p-3 border border-white/15 space-y-1">
          <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-[#F7DC6F]" /> Office Hours: <strong>Tue &amp; Thu 10:00–12:00 (SPD 204)</strong></div>
          <div className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-[#F7DC6F]" /> <strong>s.ochieng@mmust.ac.ke</strong> · Response &le; 24 hrs</div>
        </div>
      </div>

      {/* 2. My Courses & Course Materials */}
      {canMaterials && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#0F3D5E]" /> 2. My Assigned Courses ({courses.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {courses.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCourseId(c.id)}
                  className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                    c.id === selectedCourseId ? 'border-[#007BB6] bg-blue-50/70 ring-1 ring-[#007BB6]' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#0F3D5E] text-[#F7DC6F]">{c.course_code}</span>
                  <div className="font-bold text-xs text-slate-900 mt-1.5 truncate">{c.course_name}</div>
                  <div className="text-[11px] text-slate-500">Year {c.study_year} · {c.credit_units} CU</div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Upload className="w-5 h-5 text-[#1B7A3E]" /> Syllabus &amp; Lecture Materials ({activeCourse?.course_code || 'All'})
            </h3>
            <form onSubmit={handleAddMaterial} className="flex gap-2">
              <input
                required
                placeholder="Upload syllabus, lecture notes, or lab guide..."
                value={materialTitle}
                onChange={(e) => setMaterialTitle(e.target.value)}
                className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
              <button className="px-3.5 py-1.5 rounded-lg bg-[#1B7A3E] text-white text-xs font-bold cursor-pointer">Upload</button>
            </form>
            <div className="divide-y divide-slate-100 text-xs max-h-36 overflow-y-auto">
              {materials.map((m) => (
                <div key={m.id} className="py-2 flex justify-between">
                  <span className="font-medium text-slate-800">{m.title}</span>
                  <span className="text-slate-400">{m.date}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. Gradebook & Assessment + 4. Attendance Tracking */}
      {(canGradebook || canAttendance) && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <ClipboardEdit className="w-5 h-5 text-[#0F3D5E]" />
              <span>3 &amp; 4. Gradebook &amp; Digital Attendance Roster ({activeCourse?.course_code})</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {canGradebook && (
                <>
                  <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Import CSV
                    <input type="file" accept=".csv" className="hidden" onChange={(e) => handleImportCsv(e.target.files?.[0])} />
                  </label>
                  <button onClick={handleExportCsv} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold cursor-pointer">
                    <Download className="w-3.5 h-3.5" /> Export CSV
                  </button>
                </>
              )}
              {canAttendance && (
                <button onClick={handleExportAttendanceReport} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#007BB6] text-white text-xs font-bold cursor-pointer">
                  <Users className="w-3.5 h-3.5" /> Term Attendance Report
                </button>
              )}
            </div>
          </div>

          {/* Visual Class Grade Analytics Bar Chart */}
          {canGradebook && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-2">
                <BarChart3 className="w-4 h-4 text-[#007BB6]" /> Class Grade Distribution Analytics ({graded.length} graded)
              </div>
              <div className="grid grid-cols-5 gap-3 items-end h-20 pt-2">
                {(['A', 'B', 'C', 'D', 'E'] as const).map((g) => {
                  const cnt = gradeCounts[g]
                  const pct = graded.length ? Math.round((cnt / graded.length) * 100) : 0
                  return (
                    <div key={g} className="flex flex-col items-center gap-1">
                      <div className="w-full bg-slate-200 rounded-t h-12 flex items-end overflow-hidden">
                        <div
                          className={`w-full transition-all ${g === 'E' ? 'bg-red-500' : 'bg-[#007BB6]'}`}
                          style={{ height: `${Math.max(pct, cnt > 0 ? 15 : 0)}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-700">{g} ({cnt})</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {rows.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No students registered in {activeCourse?.course_code || 'this unit'} yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="py-2 pr-3">Reg Number</th>
                    <th className="py-2 pr-3">Student</th>
                    <th className="py-2 pr-3">Sitting</th>
                    {canAttendance && <th className="py-2 pr-3">Attendance (P / L / A)</th>}
                    {canGradebook && <th className="py-2 pr-3">Marks Entry</th>}
                    <th className="py-2">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map(({ student, reg, result }) => {
                    const att = attendance[reg.id] || 'PRESENT'
                    return (
                      <tr key={reg.id}>
                        <td className="py-2.5 pr-3 font-mono font-bold text-[#003366]">{student.registration_number}</td>
                        <td className="py-2.5 pr-3 font-medium">{student.first_name} {student.last_name}</td>
                        <td className="py-2.5 pr-3 text-xs">{reg.status}</td>
                        {canAttendance && (
                          <td className="py-2.5 pr-3">
                            <div className="inline-flex rounded border border-slate-200 overflow-hidden text-[11px] font-bold">
                              {(['PRESENT', 'LATE', 'ABSENT'] as AttendanceState[]).map((st) => (
                                <button
                                  key={st}
                                  onClick={() => setAttendance((a) => ({ ...a, [reg.id]: st }))}
                                  className={`px-2 py-0.5 cursor-pointer ${
                                    att === st
                                      ? st === 'PRESENT' ? 'bg-emerald-600 text-white' : st === 'LATE' ? 'bg-amber-500 text-white' : 'bg-red-600 text-white'
                                      : 'bg-white text-slate-500'
                                  }`}
                                >
                                  {st[0]}
                                </button>
                              ))}
                            </div>
                          </td>
                        )}
                        {canGradebook && (
                          <td className="py-2.5 pr-3">
                            {result ? (
                              <span className={`font-bold ${result.is_pass ? 'text-emerald-700' : 'text-red-600'}`}>
                                {result.total_marks}% ({result.grade})
                              </span>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step="0.5"
                                  placeholder="0-100"
                                  value={markInputs[reg.id] ?? ''}
                                  onChange={(e) => setMarkInputs((m) => ({ ...m, [reg.id]: e.target.value }))}
                                  className="w-20 px-2 py-1 border border-slate-300 rounded text-xs"
                                />
                                <button onClick={() => handleSubmitMark(reg.id)} className="px-2.5 py-1 rounded bg-[#0F3D5E] text-white text-xs font-semibold cursor-pointer">
                                  Save
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                        <td className="py-2.5">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded ${result?.result_status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800' : result ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'}`}>
                            {result?.result_status || 'PENDING'}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 5. Communication Tools (Direct Student OR Whole Class) + 6. Exam Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {canAnnounce && (
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#007BB6]" /> 5. Communication (Class &amp; Direct Messaging)
            </h3>
            <form onSubmit={handlePostAnnouncement} className="space-y-2">
              <select
                value={msgTarget}
                onChange={(e) => setMsgTarget(e.target.value)}
                className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
              >
                <option value="WHOLE_CLASS">Broadcast to Whole Class ({activeCourse?.course_code})</option>
                {rows.map(({ student }) => (
                  <option key={student.id} value={student.registration_number}>
                    Direct Message: {student.first_name} {student.last_name} ({student.registration_number})
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  required
                  placeholder="Write announcement or direct student message..."
                  value={announcementText}
                  onChange={(e) => setAnnouncementText(e.target.value)}
                  className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                />
                <button className="px-4 py-1.5 rounded-lg bg-[#007BB6] text-white text-xs font-bold cursor-pointer">Send</button>
              </div>
            </form>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {announcements.map((a) => (
                <div key={a.id} className="p-2 rounded bg-slate-50 border border-slate-100 text-xs flex justify-between gap-2">
                  <span><strong className="text-[#003366]">[{a.target}]</strong> {a.text}</span>
                  <span className="text-slate-400 shrink-0">{a.time}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-[#1B7A3E]" /> 6. Exam Management &amp; Invigilation
          </h3>
          <form onSubmit={handleScheduleExam} className="grid grid-cols-4 gap-1.5">
            <input
              value={newExam.code}
              onChange={(e) => setNewExam({ ...newExam, code: e.target.value })}
              placeholder="Code"
              className="px-2 py-1.5 border border-slate-300 rounded text-xs font-mono"
            />
            <input
              required
              value={newExam.venue}
              onChange={(e) => setNewExam({ ...newExam, venue: e.target.value })}
              placeholder="Venue"
              className="px-2 py-1.5 border border-slate-300 rounded text-xs"
            />
            <input
              required
              value={newExam.slot}
              onChange={(e) => setNewExam({ ...newExam, slot: e.target.value })}
              placeholder="Date/Time"
              className="px-2 py-1.5 border border-slate-300 rounded text-xs"
            />
            <button className="px-2 py-1.5 rounded bg-[#1B7A3E] text-white text-xs font-bold cursor-pointer">Schedule</button>
          </form>
          <div className="space-y-1.5 text-xs">
            {examSchedules.map((ex, i) => (
              <div key={i} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex justify-between">
                <span><strong>{ex.code}</strong> · {ex.venue} ({ex.role})</span>
                <span className="font-semibold text-[#003366]">{ex.slot}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
