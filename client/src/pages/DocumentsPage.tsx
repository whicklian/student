import React, { useEffect, useState } from 'react'
import { CreditCard, FileText, IdCard, Printer } from 'lucide-react'
import { api } from '../api/client'
import { ExamCardDocument } from '../components/documents/ExamCardDocument'
import { StudentIdCardDocument } from '../components/documents/StudentIdCardDocument'
import { TranscriptDocument } from '../components/documents/TranscriptDocument'

type DocTab = 'transcript' | 'exam_card' | 'student_id'

interface Props {
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const DocumentsPage: React.FC<Props> = ({ notify, refreshKey }) => {
  const [docTab, setDocTab] = useState<DocTab>('transcript')
  const [students, setStudents] = useState<any[]>([])
  const [programmes, setProgrammes] = useState<any[]>([])
  const [departments, setDepartments] = useState<any[]>([])
  const [schools, setSchools] = useState<any[]>([])
  const [courses, setCourses] = useState<any[]>([])
  const [years, setYears] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])

  const [studentId, setStudentId] = useState('')
  const [transcript, setTranscript] = useState<any>(null)
  const [regs, setRegs] = useState<any[]>([])
  const [clearance, setClearance] = useState<any>(null)

  const loadBase = async () => {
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
      setStudents(stds)
      setProgrammes(progs)
      setDepartments(depts)
      setSchools(schs)
      setCourses(cus)
      setYears(ays)
      setSemesters(sems)
      if (stds[0] && !studentId) setStudentId(stds[0].id)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  const loadStudentDocs = async (sid: string) => {
    if (!sid) return
    try {
      const [tr, r, clr] = await Promise.all([
        api.getTranscript(sid),
        api.getStudentRegistrations(sid, false),
        api.getFinancialClearance(sid),
      ])
      setTranscript(tr)
      setRegs(r)
      setClearance(clr)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    loadBase()
  }, [refreshKey])

  useEffect(() => {
    if (studentId) loadStudentDocs(studentId)
  }, [studentId, refreshKey])

  const student = students.find((s) => s.id === studentId)
  const programme = programmes.find((p) => p.id === student?.programme_id)
  const dept = departments.find((d) => d.id === programme?.department_id)
  const school = schools.find((s) => s.id === dept?.faculty_id)
  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]))

  const tabs: { id: DocTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'transcript', label: 'Official Transcript', icon: FileText },
    { id: 'exam_card', label: 'Examination Card', icon: CreditCard },
    { id: 'student_id', label: 'Student ID Card', icon: IdCard },
  ]

  return (
    <div className="space-y-6">
      {/* Controls Bar (Hidden automatically on print!) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((t) => {
            const Icon = t.icon
            const active = docTab === t.id
            return (
              <button
                key={t.id}
                onClick={() => setDocTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#003366] text-[#F7DC6F] shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium min-w-60"
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.registration_number} — {s.first_name} {s.last_name}
              </option>
            ))}
          </select>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-sm font-bold shadow-xs cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print {tabs.find((t) => t.id === docTab)?.label}
          </button>
        </div>
      </div>

      {/* Helpful print notice (hidden on print) */}
      <div className="no-print text-xs text-slate-500 px-1">
        Print Isolation Active: Clicking <strong>Print</strong> hides all menus, sidebars, and buttons — only the official MMUST document, badge, and respective signatures will be printed.
      </div>

      {/* Active Printable Document */}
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
      {docTab === 'student_id' && (
        <StudentIdCardDocument student={student} programme={programme} school={school} />
      )}
    </div>
  )
}
