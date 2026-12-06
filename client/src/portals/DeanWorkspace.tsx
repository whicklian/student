import React, { useEffect, useState } from 'react'
import { CheckCircle2, FileWarning, XCircle } from 'lucide-react'
import { api } from '../api/client'
import { InstitutionalPage } from '../pages/InstitutionalPage'

interface Props {
  activeTab: string
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const DeanWorkspace: React.FC<Props> = ({ activeTab, notify, refreshKey }) => {
  const [apps, setApps] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [courses, setCourses] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])
  const [acadReport, setAcadReport] = useState<any>(null)

  const load = async () => {
    try {
      const [sp, stds, cus, sems, rep] = await Promise.all([
        api.listSpecialExams(),
        api.listStudents(),
        api.listCourseUnits(),
        api.listSemesters(),
        api.getAcademicReport(),
      ])
      setApps(sp)
      setStudents(stds)
      setCourses(cus)
      setSemesters(sems)
      setAcadReport(rep)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    load()
  }, [refreshKey])

  const handleReview = async (appId: string, approve: boolean) => {
    try {
      await api.reviewSpecialExam(appId, {
        approve,
        reviewed_by: 'DEAN_OF_SCHOOL',
        review_notes: approve ? 'Verified medical/official documentation; approved for uncapped Special Exam.' : 'Application declined by Dean.',
        target_semester_id: semesters[1]?.id || semesters[0]?.id,
      })
      notify(approve ? 'success' : 'info', `Special exam application ${approve ? 'APPROVED' : 'REJECTED'}.`)
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  if (activeTab === 'institutional') {
    return <InstitutionalPage notify={notify} refreshKey={refreshKey} />
  }

  const studentMap = Object.fromEntries(students.map((s) => [s.id, s]))
  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]))

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <FileWarning className="w-6 h-6 text-purple-800" />
        <div>
          <h2 className="text-xl font-bold text-slate-900">Dean&apos;s Special Exam Approval &amp; School Oversight</h2>
          <p className="text-xs text-slate-500">
            Review student Special Examination requests and monitor School academic performance.
          </p>
        </div>
      </div>

      {/* School Performance Strip */}
      {acadReport && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-xs uppercase text-slate-500 font-semibold">Students in School</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{acadReport.total_students}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-xs uppercase text-slate-500 font-semibold">School Pass Rate</div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{acadReport.overall_pass_rate_percent}%</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
            <div className="text-xs uppercase text-slate-500 font-semibold">Pending Special Exams</div>
            <div className="text-2xl font-bold text-purple-800 mt-1">
              {apps.filter((a) => a.status === 'APPLIED').length}
            </div>
          </div>
        </div>
      )}

      {/* Special Exam Applications Queue */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
        <h3 className="font-bold text-slate-800">Special Examination Applications Queue ({apps.length})</h3>
        {apps.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">No special examination applications submitted yet.</p>
        ) : (
          <div className="space-y-3">
            {apps.map((a) => {
              const std = studentMap[a.student_id]
              const cu = courseMap[a.course_unit_id]
              return (
                <div key={a.id} className="p-4 rounded-xl border border-purple-200 bg-purple-50/50 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#003366] text-[#F7DC6F]">
                        {std?.registration_number || a.student_id}
                      </span>
                      <span className="font-bold text-sm text-slate-900">
                        {std ? `${std.first_name} ${std.last_name}` : 'Student'}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-purple-200 text-purple-900">
                        {cu?.course_code || a.course_unit_id}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 mt-1.5">
                      <strong>Reason:</strong> {a.reason} {a.supporting_document_ref ? `· Doc Ref: ${a.supporting_document_ref}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {a.status === 'APPLIED' ? (
                      <>
                        <button
                          onClick={() => handleReview(a.id, true)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve Special Sitting
                        </button>
                        <button
                          onClick={() => handleReview(a.id, false)}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    ) : (
                      <span className={`text-xs font-bold px-3 py-1 rounded-full ${a.status === 'APPROVED' || a.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                        {a.status}
                      </span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
