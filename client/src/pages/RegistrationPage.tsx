import React, { useEffect, useState } from 'react'
import { BookOpen, ShieldCheck, XCircle } from 'lucide-react'
import { api } from '../api/client'

interface Props {
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const RegistrationPage: React.FC<Props> = ({ notify, refreshKey }) => {
  const [students, setStudents] = useState<any[]>([])
  const [courses, setCourses] = useState<any[]>([])
  const [years, setYears] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])
  const [registrations, setRegistrations] = useState<any[]>([])

  const [selectedStudent, setSelectedStudent] = useState('')
  const [selectedCourse, setSelectedCourse] = useState('')
  const [selectedYear, setSelectedYear] = useState('')
  const [selectedSem, setSelectedSem] = useState('')

  const loadBase = async () => {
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
      if (stds[0] && !selectedStudent) setSelectedStudent(stds[0].id)
      if (cus[0] && !selectedCourse) setSelectedCourse(cus[0].id)
      if (ays[0] && !selectedYear) setSelectedYear(ays[0].id)
      if (sems[0] && !selectedSem) setSelectedSem(sems[0].id)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  const loadRegs = async (sid: string) => {
    if (!sid) return
    try {
      const regs = await api.getStudentRegistrations(sid, true)
      setRegistrations(regs)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    loadBase()
  }, [refreshKey])

  useEffect(() => {
    if (selectedStudent) loadRegs(selectedStudent)
  }, [selectedStudent, refreshKey])

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const reg = await api.registerCourse({
        student_id: selectedStudent,
        course_unit_id: selectedCourse,
        academic_year_id: selectedYear,
        semester_id: selectedSem,
      })
      notify('success', `Course registered (${reg.status}, Attempt #${reg.attempt_number})`)
      loadRegs(selectedStudent)
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleCancel = async (regId: string) => {
    try {
      await api.cancelRegistration(regId)
      notify('info', 'Course registration cancelled.')
      loadRegs(selectedStudent)
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]))
  const currentStudentObj = students.find((s) => s.id === selectedStudent)

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <BookOpen className="w-6 h-6 text-[#002B5B]" />
        <h2 className="text-xl font-bold text-slate-900">Course Registration &amp; Study-Year Guard</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form onSubmit={handleRegister} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4 h-fit">
          <h3 className="font-bold text-slate-800">Register Course Unit</h3>
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-slate-600">Student</label>
            <select
              required
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Select Student...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.registration_number} — {s.first_name} {s.last_name} (Year {s.current_study_year})
                </option>
              ))}
            </select>

            <label className="block text-xs font-semibold text-slate-600">Course Unit</label>
            <select
              required
              value={selectedCourse}
              onChange={(e) => setSelectedCourse(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Select Course...</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.course_code} — {c.course_name} (Year {c.study_year}, {c.credit_units} CU)
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Academic Year</label>
                <select
                  required
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  {years.map((y) => (
                    <option key={y.id} value={y.id}>{y.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Semester</label>
                <select
                  required
                  value={selectedSem}
                  onChange={(e) => setSelectedSem(e.target.value)}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
                >
                  {semesters.map((s) => (
                    <option key={s.id} value={s.id}>Semester {s.semester_number}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <strong>Study-Year Guard Active:</strong> Try registering a Year 1 student for a Year 2 course (e.g. <code>CSC210</code>) to verify real-time progression blocking.
          </div>

          <button className="w-full py-2.5 rounded-lg bg-[#002B5B] hover:bg-[#001F42] text-white text-sm font-semibold cursor-pointer">
            Register Course
          </button>
        </form>

        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800">
              Registration History {currentStudentObj ? `— ${currentStudentObj.registration_number}` : ''}
            </h3>
            {currentStudentObj && (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800">
                <ShieldCheck className="w-3.5 h-3.5" /> Approved Study Year: {currentStudentObj.current_study_year}
              </span>
            )}
          </div>

          {registrations.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">No course registrations for this student yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {registrations.map((r) => {
                const cu = courseMap[r.course_unit_id]
                return (
                  <div key={r.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-[#002B5B] mr-2">
                        {cu?.course_code || r.course_unit_id}
                      </span>
                      <span className="font-semibold text-sm text-slate-900">{cu?.course_name || 'Course'}</span>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Attempt #{r.attempt_number} · Registered {r.registration_date}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          r.status === 'CANCELLED'
                            ? 'bg-red-100 text-red-700'
                            : r.status === 'SUPPLEMENTARY'
                              ? 'bg-amber-100 text-amber-800'
                              : r.status === 'SPECIAL_EXAM'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {r.status}
                      </span>
                      {r.status !== 'CANCELLED' && (
                        <button
                          onClick={() => handleCancel(r.id)}
                          title="Cancel registration"
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
