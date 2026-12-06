import React, { useEffect, useState } from 'react'
import {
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

  // Attendance state keyed by reg.id
  const [attendance, setAttendance] = useState<Record<string, AttendanceState>>({})

  // Course materials & announcements state
  const [materials, setMaterials] = useState<{ id: string; courseId: string; title: string; type: string; date: string }[]>([
    { id: 'm1', courseId: 'ALL', title: 'Course Outline & Grading Rubric (2025/2026)', type: 'Syllabus PDF', date: '2025-09-02' },
    { id: 'm2', courseId: 'ALL', title: 'Week 1–4 Lecture Slides & Lab Exercises', type: 'Lecture Notes', date: '2025-09-18' },
  ])
  const [materialTitle, setMaterialTitle] = useState('')
  const [announcements, setAnnouncements] = useState<{ id: string; text: string; time: string }[]>([
    { id: 'a1', text: 'CAT 1 will be held next Thursday at 10:00 AM in SPD Hall 2.', time: 'Yesterday' },
  ])
  const [announcementText, setAnnouncementText] = useState('')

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

  const handleSubmitMark = async (regId: string) => {
    const val = Number(markInputs[regId])
    if (Number.isNaN(val) || markInputs[regId] === undefined || markInputs[regId] === '') {
      notify('error', 'Enter a valid mark (0 - 100).')
      return
    }
    try {
      const res = await api.compileResult({ course_registration_id: regId, total_marks: val })
      notify('success', `Submitted DRAFT mark (${res.sitting_type}): ${res.total_marks}% (${res.grade}). Ready for Registrar publication.`)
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

  const handleAddMaterial = (e: React.FormEvent) => {
    e.preventDefault()
    if (!materialTitle.trim()) return
    setMaterials((prev) => [
      { id: String(Date.now()), courseId: selectedCourseId, title: materialTitle.trim(), type: 'Uploaded Material', date: new Date().toISOString().slice(0, 10) },
      ...prev,
    ])
    setMaterialTitle('')
    notify('success', 'Course material uploaded for enrolled students.')
  }

  const handlePostAnnouncement = (e: React.FormEvent) => {
    e.preventDefault()
    if (!announcementText.trim()) return
    setAnnouncements((prev) => [{ id: String(Date.now()), text: announcementText.trim(), time: 'Just now' }, ...prev])
    setAnnouncementText('')
    notify('success', 'Announcement sent to class roster.')
  }

  const activeCourse = courses.find((c) => c.id === selectedCourseId)
  const graded = rows.filter((r) => r.result)
  const passedCount = graded.filter((r) => r.result.is_pass).length
  const avgMark = graded.length ? (graded.reduce((s, r) => s + r.result.total_marks, 0) / graded.length).toFixed(1) : '—'

  // ---- TAB: MY COURSES & MATERIALS + INSTRUCTOR PROFILE ----
  if (activeTab === 'courses') {
    return (
      <div className="space-y-6">
        {/* Instructor Profile Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-[#0F3D5E] text-[#F7DC6F] flex items-center justify-center font-bold text-xl">
              SO
            </div>
            <div>
              <div className="text-xs font-bold uppercase text-[#007BB6]">Faculty Instructor Profile</div>
              <h3 className="text-lg font-bold text-slate-900">Dr. Samuel Ochieng, PhD</h3>
              <div className="text-xs text-slate-500">Senior Lecturer · Department of Computer Science (SCI)</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-5 text-xs text-slate-600">
            <div className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-[#007BB6]" /> Office Hours: <strong>Tue &amp; Thu 10:00–12:00 (SPD 204)</strong></div>
            <div className="flex items-center gap-1.5"><Mail className="w-4 h-4 text-[#007BB6]" /> <strong>s.ochieng@mmust.ac.ke</strong> (Reply &le; 24h)</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Assigned Courses */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#0F3D5E]" /> Assigned Courses ({courses.length})
            </h3>
            {courses.map((c) => (
              <div
                key={c.id}
                onClick={() => setSelectedCourseId(c.id)}
                className={`p-3.5 rounded-xl border cursor-pointer transition ${
                  c.id === selectedCourseId ? 'border-[#007BB6] bg-blue-50/50' : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex justify-between items-center">
                  <div>
                    <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#0F3D5E] text-[#F7DC6F] mr-2">{c.course_code}</span>
                    <span className="font-bold text-sm">{c.course_name}</span>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">Y{c.study_year} · {c.credit_units} CU</span>
                </div>
              </div>
            ))}
          </div>

          {/* Syllabus & Lecture Materials Upload */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Upload className="w-5 h-5 text-[#1B7A3E]" /> Course Materials ({activeCourse?.course_code || 'All'})
            </h3>
            <form onSubmit={handleAddMaterial} className="flex gap-2">
              <input
                required
                placeholder="Material title (e.g. Week 5 Algorithms Notes)"
                value={materialTitle}
                onChange={(e) => setMaterialTitle(e.target.value)}
                className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs"
              />
              <button className="px-4 py-2 rounded-lg bg-[#1B7A3E] text-white text-xs font-bold cursor-pointer">
                Upload
              </button>
            </form>
            <div className="divide-y divide-slate-100 text-xs">
              {materials.map((m) => (
                <div key={m.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <div className="font-semibold text-slate-800">{m.title}</div>
                    <div className="text-slate-400">{m.type} · {m.date}</div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">Published</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ---- TAB: GRADEBOOK, ATTENDANCE & CLASS COMMUNICATION ----
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ClipboardEdit className="w-6 h-6 text-[#0F3D5E]" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">Gradebook, Attendance &amp; Exam Management</h2>
            <p className="text-xs text-slate-500">
              Submit DRAFT marks for Registrar Senate publication, record attendance, and broadcast class notices.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold min-w-64"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.course_code} — {c.course_name} (Year {c.study_year})
              </option>
            ))}
          </select>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Visual Class Analytics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs uppercase font-semibold text-slate-500">Class Mean Mark</div>
          <div className="text-2xl font-bold text-[#003366] mt-1">{avgMark}{avgMark !== '—' ? '%' : ''}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs uppercase font-semibold text-slate-500">Graded / Passing</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{passedCount} / {graded.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs uppercase font-semibold text-slate-500">Attendance Present</div>
          <div className="text-2xl font-bold text-[#007BB6] mt-1">
            {rows.filter((r) => (attendance[r.reg.id] || 'PRESENT') === 'PRESENT').length} / {rows.length}
          </div>
        </div>
      </div>

      {/* Gradebook + Digital Attendance Roster */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <Users className="w-4 h-4 text-[#0F3D5E]" />
            <span>Class Roster: {activeCourse ? `${activeCourse.course_code} — ${activeCourse.course_name}` : ''}</span>
          </div>
          <span className="text-xs text-slate-500">{rows.length} candidate(s)</span>
        </div>

        {rows.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">No students registered in this course unit yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-2 pr-3">Reg Number</th>
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Sitting</th>
                  <th className="py-2 pr-3">Attendance</th>
                  <th className="py-2 pr-3">Marks Entry</th>
                  <th className="py-2">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(({ student, reg, result }) => {
                  const att = attendance[reg.id] || 'PRESENT'
                  return (
                    <tr key={reg.id}>
                      <td className="py-3 pr-3 font-mono font-bold text-[#003366]">{student.registration_number}</td>
                      <td className="py-3 pr-3 font-medium">{student.first_name} {student.last_name}</td>
                      <td className="py-3 pr-3 text-xs">{reg.status} (#{reg.attempt_number})</td>
                      <td className="py-3 pr-3">
                        <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-[11px] font-bold">
                          {(['PRESENT', 'LATE', 'ABSENT'] as AttendanceState[]).map((st) => (
                            <button
                              key={st}
                              onClick={() => setAttendance((a) => ({ ...a, [reg.id]: st }))}
                              className={`px-2 py-1 cursor-pointer ${
                                att === st
                                  ? st === 'PRESENT'
                                    ? 'bg-emerald-600 text-white'
                                    : st === 'LATE'
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-red-600 text-white'
                                  : 'bg-white text-slate-500 hover:bg-slate-50'
                              }`}
                            >
                              {st[0]}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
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
                            <button
                              onClick={() => handleSubmitMark(reg.id)}
                              className="px-2.5 py-1 rounded bg-[#0F3D5E] text-white text-xs font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="py-3">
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

      {/* Class Announcements & Invigilation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-[#007BB6]" /> Class Announcements
          </h3>
          <form onSubmit={handlePostAnnouncement} className="flex gap-2">
            <input
              required
              placeholder="Send announcement to enrolled students..."
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs"
            />
            <button className="px-4 py-2 rounded-lg bg-[#007BB6] text-white text-xs font-bold cursor-pointer">
              Send
            </button>
          </form>
          <div className="space-y-2">
            {announcements.map((a) => (
              <div key={a.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs flex justify-between gap-2">
                <span>{a.text}</span>
                <span className="text-slate-400 shrink-0">{a.time}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-2.5">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <CalendarCheck className="w-4 h-4 text-[#1B7A3E]" /> Exam Invigilation Schedule
          </h3>
          <div className="text-xs space-y-2">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex justify-between">
              <span><strong>CSC110</strong> · Main Exam (SPD Hall 1)</span>
              <span className="font-semibold text-[#003366]">12 Dec · 09:00 AM</span>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 flex justify-between">
              <span><strong>CSC111</strong> · Practical Exam (Lab 3)</span>
              <span className="font-semibold text-[#003366]">15 Dec · 02:00 PM</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
