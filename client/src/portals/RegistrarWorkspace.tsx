import React, { useEffect, useState } from 'react'
import { CheckCircle, ShieldCheck } from 'lucide-react'
import { api } from '../api/client'
import { DashboardPage } from '../pages/DashboardPage'
import { DocumentsPage } from '../pages/DocumentsPage'
import { GraduationPage } from '../pages/GraduationPage'
import { InstitutionalPage } from '../pages/InstitutionalPage'
import { ProgressionPage } from '../pages/ProgressionPage'
import { StudentsPage } from '../pages/StudentsPage'
import type { RealtimeEvent } from '../hooks/useRealtimeEvents'
import type { NavTab } from '../components/Layout'

interface Props {
  activeTab: string
  events: RealtimeEvent[]
  onNavigate: (tab: NavTab) => void
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const RegistrarWorkspace: React.FC<Props> = ({ activeTab, events, onNavigate, notify, refreshKey }) => {
  const [draftQueue, setDraftQueue] = useState<{ student: any; course: any; reg: any; result: any }[]>([])

  const loadPublicationQueue = async () => {
    try {
      const [stds, cus] = await Promise.all([api.listStudents(), api.listCourseUnits()])
      const courseMap = Object.fromEntries(cus.map((c) => [c.id, c]))
      const rows: { student: any; course: any; reg: any; result: any }[] = []

      for (const s of stds) {
        const [regs, results] = await Promise.all([
          api.getStudentRegistrations(s.id, false),
          api.getStudentResults(s.id, false),
        ])
        const regMap = Object.fromEntries(regs.map((r: any) => [r.id, r]))
        for (const res of results) {
          const reg = regMap[res.course_registration_id]
          if (reg) {
            rows.push({
              student: s,
              course: courseMap[reg.course_unit_id],
              reg,
              result: res,
            })
          }
        }
      }
      // Show DRAFT results at the top for immediate Senate publication
      rows.sort((a, b) => (a.result.result_status === 'DRAFT' ? -1 : 1) - (b.result.result_status === 'DRAFT' ? -1 : 1))
      setDraftQueue(rows)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    if (activeTab === 'publish') loadPublicationQueue()
  }, [activeTab, refreshKey])

  const handlePublish = async (resultId: string) => {
    try {
      await api.publishResult(resultId)
      notify('success', 'Result officially PUBLISHED by Senate. SWA, CWA & Progression updated in real time.')
      loadPublicationQueue()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  if (activeTab === 'dashboard') return <DashboardPage events={events} onNavigate={onNavigate} refreshKey={refreshKey} />
  if (activeTab === 'institutional') return <InstitutionalPage notify={notify} refreshKey={refreshKey} />
  if (activeTab === 'students') return <StudentsPage notify={notify} refreshKey={refreshKey} />
  if (activeTab === 'progression') return <ProgressionPage notify={notify} refreshKey={refreshKey} />
  if (activeTab === 'documents') return <DocumentsPage notify={notify} refreshKey={refreshKey} />
  if (activeTab === 'graduation') return <GraduationPage notify={notify} refreshKey={refreshKey} />

  // Dedicated Senate Result Publication Desk (Registrar publishes DRAFT marks submitted by Lecturers!)
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <ShieldCheck className="w-6 h-6 text-[#003366]" />
        <div>
          <h2 className="text-xl font-bold text-slate-900">Senate Official Result Publication Desk</h2>
          <p className="text-xs text-slate-500">
            Review DRAFT marks submitted by Lecturers and publish them officially to activate SWA, CWA, Progression &amp; Transcripts.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        {draftQueue.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">
            No results submitted by Lecturers yet. Lecturers enter marks on <code>/lecturer</code>.
          </p>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2 pr-4">Student</th>
                <th className="py-2 pr-4">Course</th>
                <th className="py-2 pr-4">Sitting</th>
                <th className="py-2 pr-4">Marks / Grade</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Senate Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {draftQueue.map(({ student, course, result }) => (
                <tr key={result.id}>
                  <td className="py-3 pr-4">
                    <span className="font-mono text-xs font-bold text-[#003366] mr-1.5">{student.registration_number}</span>
                    {student.first_name} {student.last_name}
                  </td>
                  <td className="py-3 pr-4 font-medium">{course?.course_code} — {course?.course_name}</td>
                  <td className="py-3 pr-4 text-xs">{result.sitting_type}</td>
                  <td className="py-3 pr-4 font-bold">
                    {result.total_marks}% ({result.grade})
                    {result.is_capped && <span className="ml-1 text-[11px] text-amber-700">[Capped]</span>}
                  </td>
                  <td className="py-3 pr-4">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${result.result_status === 'PUBLISHED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                      {result.result_status}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    {result.result_status !== 'PUBLISHED' ? (
                      <button
                        onClick={() => handlePublish(result.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-xs font-bold cursor-pointer"
                      >
                        <CheckCircle className="w-3.5 h-3.5" /> Publish Result
                      </button>
                    ) : (
                      <span className="text-xs text-emerald-700 font-semibold">Published</span>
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
