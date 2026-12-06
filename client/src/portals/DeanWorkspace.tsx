import React, { useEffect, useState } from 'react'
import {
  CheckCircle2,
  FileText,
  FileWarning,
  Megaphone,
  Search,
  Users,
  XCircle,
} from 'lucide-react'
import { api } from '../api/client'
import { InstitutionalPage } from '../pages/InstitutionalPage'

interface Props {
  activeTab: string
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

const FACULTY_DIRECTORY = [
  { name: 'Dr. Kelvin Omieno', title: 'Dean, School of Computing & Informatics', dept: 'Computer Science', office: 'SPD 301', email: 'dean.sci@mmust.ac.ke' },
  { name: 'Dr. Samuel Ochieng', title: 'Senior Lecturer & Exam Coordinator', dept: 'Computer Science', office: 'SPD 204', email: 's.ochieng@mmust.ac.ke' },
  { name: 'Dr. Beatrice Wanjala', title: 'Chair of Department (CoD)', dept: 'Information Technology', office: 'SPD 210', email: 'cod.it@mmust.ac.ke' },
  { name: 'Mr. Peter Mutua', title: 'Lecturer — Software Engineering', dept: 'Computer Science', office: 'SPD 118', email: 'p.mutua@mmust.ac.ke' },
]

export const DeanWorkspace: React.FC<Props> = ({ activeTab, notify, refreshKey }) => {
  const [apps, setApps] = useState<any[]>([])
  const [students, setStudents] = useState<any[]>([])
  const [courses, setCourses] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])
  const [acadReport, setAcadReport] = useState<any>(null)
  const [dirSearch, setDirSearch] = useState('')
  const [newsQueue, setNewsQueue] = useState([
    { id: 'n1', dept: 'Dept. of Computer Science', title: 'MMUST Hackathon 2025 Winners Announced', status: 'PENDING' },
    { id: 'n2', dept: 'Dept. of Information Technology', title: 'New Cybersecurity Lab Opening in SPD Block', status: 'APPROVED' },
  ])
  const [curriculumQueue, setCurriculumQueue] = useState([
    { id: 'c1', code: 'BCS-2025-REV', title: 'BSc Computer Science — AI & Data Science Track Revision', status: 'PENDING', accreditation: 'CUE Accredited (2024–2029)' },
    { id: 'c2', code: 'BIT-2025', title: 'BSc Information Technology — Cloud Security Elective', status: 'APPROVED', accreditation: 'CUE Accredited (2023–2028)' },
  ])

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
        review_notes: approve ? 'Verified documentation; approved for uncapped Special Exam.' : 'Application declined by Dean.',
        target_semester_id: semesters[1]?.id || semesters[0]?.id,
      })
      notify(approve ? 'success' : 'info', `Special exam application ${approve ? 'APPROVED' : 'REJECTED'}.`)
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleNewsDecision = (id: string, status: 'APPROVED' | 'REJECTED') => {
    setNewsQueue((prev) => prev.map((n) => (n.id === id ? { ...n, status } : n)))
    notify('success', `School announcement marked ${status}.`)
  }

  if (activeTab === 'institutional') {
    return <InstitutionalPage notify={notify} refreshKey={refreshKey} />
  }

  const studentMap = Object.fromEntries(students.map((s) => [s.id, s]))
  const courseMap = Object.fromEntries(courses.map((c) => [c.id, c]))
  const filteredDir = FACULTY_DIRECTORY.filter(
    (f) =>
      f.name.toLowerCase().includes(dirSearch.toLowerCase()) ||
      f.dept.toLowerCase().includes(dirSearch.toLowerCase()) ||
      f.title.toLowerCase().includes(dirSearch.toLowerCase()),
  )

  return (
    <div className="space-y-6">
      {/* Dean's Profile & Leadership Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#2E1065] via-[#4C1D95] to-[#003366] text-white p-6 shadow-lg flex flex-wrap items-center justify-between gap-4 border-b-4 border-[#D4AF37]">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-white text-[#2E1065] flex items-center justify-center font-bold text-xl shadow-md shrink-0">
            KO
          </div>
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#F7DC6F]">
              Office of the Dean · School of Computing &amp; Informatics (SCI)
            </div>
            <h2 className="font-serif-institutional text-2xl font-bold mt-0.5">Dr. Kelvin Omieno, PhD</h2>
            <p className="text-xs text-purple-100 mt-1 max-w-2xl">
              &ldquo;Advancing excellence in computing research, curriculum innovation, and timely student academic progression.&rdquo;
            </p>
          </div>
        </div>
        <div className="text-xs bg-white/10 rounded-xl p-3 border border-white/15 space-y-1">
          <div>Office: <strong>SPD Building, Rm 301</strong></div>
          <div>Email: <strong>dean.sci@mmust.ac.ke</strong></div>
        </div>
      </div>

      {/* College / School High-Level KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs uppercase text-slate-500 font-semibold">School Enrolment</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{acadReport?.total_students ?? 0}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs uppercase text-slate-500 font-semibold">Faculty &amp; Staff</div>
          <div className="text-2xl font-bold text-[#003366] mt-1">{FACULTY_DIRECTORY.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs uppercase text-slate-500 font-semibold">School Pass Rate</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">{acadReport?.overall_pass_rate_percent ?? 0}%</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs uppercase text-slate-500 font-semibold">Pending Special Exams</div>
          <div className="text-2xl font-bold text-purple-800 mt-1">
            {apps.filter((a) => a.status === 'APPLIED').length}
          </div>
        </div>
      </div>

      {/* Special Exam Approval Queue */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
        <h3 className="font-bold text-slate-800 flex items-center gap-2">
          <FileWarning className="w-5 h-5 text-purple-800" />
          Special Examination Approval Queue ({apps.length})
        </h3>
        {apps.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">No special examination applications pending.</p>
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
                      <span className="font-bold text-sm">{std ? `${std.first_name} ${std.last_name}` : 'Student'}</span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-purple-200 text-purple-900">{cu?.course_code}</span>
                    </div>
                    <p className="text-xs text-slate-700 mt-1">
                      <strong>Reason:</strong> {a.reason} {a.supporting_document_ref ? `· Ref: ${a.supporting_document_ref}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {a.status === 'APPLIED' ? (
                      <>
                        <button onClick={() => handleReview(a.id, true)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button onClick={() => handleReview(a.id, false)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer">
                          <XCircle className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    ) : (
                      <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800">{a.status}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Faculty Directory + News Approval & Committee Policy Docs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#003366]" /> Faculty &amp; Staff Directory
            </h3>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
              <input
                placeholder="Search staff..."
                value={dirSearch}
                onChange={(e) => setDirSearch(e.target.value)}
                className="pl-8 pr-2.5 py-1 border border-slate-300 rounded-lg text-xs"
              />
            </div>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {filteredDir.map((f) => (
              <div key={f.email} className="py-2.5 flex justify-between items-center">
                <div>
                  <div className="font-bold text-slate-900">{f.name}</div>
                  <div className="text-slate-500">{f.title} · {f.dept}</div>
                </div>
                <div className="text-right text-slate-500">
                  <div>{f.office}</div>
                  <div className="text-[#007BB6]">{f.email}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#007BB6]" /> School News &amp; Announcements Approval
            </h3>
            {newsQueue.map((n) => (
              <div key={n.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-slate-900">{n.title}</div>
                  <div className="text-slate-500">{n.dept}</div>
                </div>
                {n.status === 'PENDING' ? (
                  <div className="flex gap-1.5">
                    <button onClick={() => handleNewsDecision(n.id, 'APPROVED')} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer">Approve</button>
                    <button onClick={() => handleNewsDecision(n.id, 'REJECTED')} className="px-2.5 py-1 rounded bg-red-600 text-white font-bold cursor-pointer">Reject</button>
                  </div>
                ) : (
                  <span className="font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">{n.status}</span>
                )}
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-2.5">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#003366]" /> Curriculum &amp; Program Oversight
            </h3>
            {curriculumQueue.map((c) => (
              <div key={c.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-slate-900">{c.code}: {c.title}</div>
                  <div className="text-slate-500">{c.accreditation}</div>
                </div>
                {c.status === 'PENDING' ? (
                  <button
                    onClick={() => {
                      setCurriculumQueue((q) => q.map((x) => (x.id === c.id ? { ...x, status: 'APPROVED' } : x)))
                      notify('success', `Curriculum ${c.code} approved for Senate submission.`)
                    }}
                    className="px-2.5 py-1 rounded bg-[#003366] text-[#F7DC6F] font-bold cursor-pointer shrink-0"
                  >
                    Approve
                  </button>
                ) : (
                  <span className="font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">{c.status}</span>
                )}
              </div>
            ))}
            <div className="pt-2 border-t border-slate-100 text-xs space-y-1 text-slate-600">
              <div className="font-bold text-slate-800">Committee Rosters &amp; Policy Handbooks</div>
              <div className="flex justify-between"><span>MMUST Examination &amp; Progression Policy (2025)</span><strong className="text-[#007BB6]">PDF</strong></div>
              <div className="flex justify-between"><span>School Academic Board Committee Minutes — Q4</span><strong className="text-[#007BB6]">PDF</strong></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
