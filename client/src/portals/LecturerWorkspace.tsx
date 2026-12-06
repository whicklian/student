import React, { useEffect, useState } from 'react'
import { BookOpen, ClipboardEdit, Users } from 'lucide-react'
import { api } from '../api/client'

interface Props {
  activeTab: string
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const LecturerWorkspace: React.FC<Props> = ({ activeTab, notify, refreshKey }) => {
  const [courses, setCourses] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [rows, setRows] = useState<{ student: any; reg: any; result: any | null }[]>([])
  const [markInputs, setMarkInputs] = useState<Record<string, string>>({})

  const load = async () => {
    try {
      const [cus, stds] = await Promise.all([api.listCourseUnits(), api.listStudents()])
      setCourses(cus)
      setStudents(stds)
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
      notify(
        'success',
        `Submitted DRAFT mark (${res.sitting_type}): ${res.total_marks}% (${res.grade}). Ready for Registrar publication.`,
      )
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const activeCourse = courses.find((c) => c.id === selectedCourseId)

  if (activeTab === 'courses') {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-2.5">
          <BookOpen className="w-6 h-6 text-[#0F3D5E]" />
          <h2 className="text-xl font-bold text-slate-900">Assigned Teaching Units ({courses.length})</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((c) => (
            <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex justify-between items-center">
              <div>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#0F3D5E] text-[#F7DC6F] mr-2">{c.course_code}</span>
                <span className="font-bold text-slate-900">{c.course_name}</span>
                <div className="text-xs text-slate-500 mt-1">Year {c.study_year} · Semester {c.semester_designation} · {c.credit_units} CU</div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-700">
                {c.is_core ? 'Core Unit' : 'Elective'}
              </span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <ClipboardEdit className="w-6 h-6 text-[#0F3D5E]" />
          <div>
            <h2 className="text-xl font-bold text-slate-900">Lecturer Marks Entry &amp; Class Grading Desk</h2>
            <p className="text-xs text-slate-500">
              Enter marks for registered students. Submitted marks enter DRAFT status until officially published by the Academic Registrar.
            </p>
          </div>
        </div>

        <select
          value={selectedCourseId}
          onChange={(e) => setSelectedCourseId(e.target.value)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-semibold min-w-72"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.course_code} — {c.course_name} (Year {c.study_year})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <Users className="w-4 h-4 text-[#0F3D5E]" />
            <span>Class List: {activeCourse ? `${activeCourse.course_code} — ${activeCourse.course_name}` : 'Select Unit'}</span>
          </div>
          <span className="text-xs font-semibold text-slate-500">{rows.length} candidate(s) enrolled</span>
        </div>

        {rows.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">
            No students have registered for this course unit yet.
          </p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2 pr-4">Reg Number</th>
                <th className="py-2 pr-4">Student Name</th>
                <th className="py-2 pr-4">Sitting</th>
                <th className="py-2 pr-4">Enter / Recorded Mark</th>
                <th className="py-2">Publication State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map(({ student, reg, result }) => (
                <tr key={reg.id}>
                  <td className="py-3 pr-4 font-mono font-bold text-[#003366]">{student.registration_number}</td>
                  <td className="py-3 pr-4 font-medium">{student.first_name} {student.last_name}</td>
                  <td className="py-3 pr-4">
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {reg.status} (#{reg.attempt_number})
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    {result ? (
                      <span className={`font-bold ${result.is_pass ? 'text-emerald-700' : 'text-red-600'}`}>
                        {result.total_marks}% ({result.grade})
                        {result.is_capped && <span className="ml-1.5 text-[11px] text-amber-700">[Capped]</span>}
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.5"
                          placeholder="0 - 100"
                          value={markInputs[reg.id] ?? ''}
                          onChange={(e) => setMarkInputs((m) => ({ ...m, [reg.id]: e.target.value }))}
                          className="w-24 px-2 py-1 border border-slate-300 rounded text-xs"
                        />
                        <button
                          onClick={() => handleSubmitMark(reg.id)}
                          className="px-3 py-1 rounded bg-[#0F3D5E] hover:bg-[#0B2C44] text-white text-xs font-semibold cursor-pointer"
                        >
                          Submit Draft
                        </button>
                      </div>
                    )}
                  </td>
                  <td className="py-3">
                    {result ? (
                      <span className={`text-xs font-bold px-2 py-0.5 rounded ${result.result_status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {result.result_status}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Pending Entry</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
