import React from 'react'

interface ExamCardDocumentProps {
  student: any
  programme: any
  school: any
  academicYear: any
  semester: any
  registrations: any[]
  courseMap: Record<string, any>
  clearance: any
}

export const ExamCardDocument: React.FC<ExamCardDocumentProps> = ({
  student,
  programme,
  school,
  academicYear,
  semester,
  registrations,
  courseMap,
  clearance,
}) => {
  if (!student) return null

  const activeRegs = registrations.filter((r) => r.status !== 'CANCELLED')
  const isCleared = clearance?.is_financially_cleared ?? false
  const cardNo = `EXM-${new Date().getFullYear()}-${student.registration_number.replace(/[^A-Z0-9]/gi, '').slice(-6)}`
  const initials = `${student.first_name?.[0] || ''}${student.last_name?.[0] || ''}`.toUpperCase()

  return (
    <div className="print-document relative bg-white rounded-xl border-2 border-[#003366] p-7 shadow-sm text-slate-900 overflow-hidden">
      {/* Subtle Watermark */}
      <img
        src="/static/mmust-badge.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-72 h-72 opacity-[0.04]"
      />

      <div className="relative z-10 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#003366] pb-4 gap-4">
          <div className="flex items-center gap-3.5">
            <img src="/static/mmust-badge.svg" alt="MMUST Crest" className="w-16 h-16 object-contain shrink-0" />
            <div>
              <h1 className="font-serif-institutional text-lg font-bold text-[#003366] uppercase leading-tight">
                Masinde Muliro University of Science and Technology
              </h1>
              <p className="text-[11px] text-slate-600">
                OFFICE OF THE REGISTRAR (ACADEMIC AFFAIRS) · EXAMINATION CARD
              </p>
              <div className="text-xs font-bold text-[#1B7A3E] mt-0.5">
                {academicYear?.name || '2025/2026'} ACADEMIC YEAR · SEMESTER {semester?.semester_number || 1}
              </div>
            </div>
          </div>

          {/* Passport Photo Box */}
          <div className="w-20 h-24 rounded-lg border-2 border-[#003366]/40 bg-slate-100 flex flex-col items-center justify-center shrink-0">
            <span className="text-xl font-bold text-[#003366]">{initials}</span>
            <span className="text-[9px] text-slate-500 uppercase mt-0.5">Student Photo</span>
          </div>
        </div>

        {/* Student Details + Financial Clearance Stamp */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 flex-1">
            <div>
              <span className="text-[10px] uppercase text-slate-500 block">Student Name</span>
              <strong className="text-slate-900">
                {student.first_name} {student.middle_name ? `${student.middle_name} ` : ''}{student.last_name}
              </strong>
            </div>
            <div>
              <span className="text-[10px] uppercase text-slate-500 block">Registration No.</span>
              <strong className="font-mono text-[#003366]">{student.registration_number}</strong>
            </div>
            <div>
              <span className="text-[10px] uppercase text-slate-500 block">Exam Card No.</span>
              <strong className="font-mono">{cardNo}</strong>
            </div>
            <div>
              <span className="text-[10px] uppercase text-slate-500 block">Programme</span>
              <strong>{programme?.programme_name || '—'}</strong>
            </div>
            <div>
              <span className="text-[10px] uppercase text-slate-500 block">School / Faculty</span>
              <strong>{school?.faculty_name || 'School of Computing & Informatics'}</strong>
            </div>
            <div>
              <span className="text-[10px] uppercase text-slate-500 block">Study Year</span>
              <strong>Year {student.current_study_year}</strong>
            </div>
          </div>

          <div
            className={`px-3.5 py-2 rounded-lg border-2 text-center shrink-0 ${
              isCleared
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                : 'border-red-600 bg-red-50 text-red-800'
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider">Fee Clearance</div>
            <div className="text-xs font-extrabold mt-0.5">
              {isCleared ? 'CLEARED FOR EXAMS' : 'FEE BALANCE PENDING'}
            </div>
          </div>
        </div>

        {/* Registered Units Table with Invigilator Sign-Off Column */}
        <div className="border border-slate-300 rounded-lg overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#003366] text-white text-[11px] uppercase">
              <tr>
                <th className="py-2 px-3">#</th>
                <th className="py-2 px-3">Unit Code</th>
                <th className="py-2 px-3">Course Unit Title</th>
                <th className="py-2 px-2 text-center">Sitting</th>
                <th className="py-2 px-3">Exam Date &amp; Venue</th>
                <th className="py-2 px-3 text-center">Invigilator Sign</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {activeRegs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-400">
                    No active registered units for this examination period.
                  </td>
                </tr>
              ) : (
                activeRegs.map((r, i) => {
                  const cu = courseMap[r.course_unit_id]
                  return (
                    <tr key={r.id}>
                      <td className="py-2.5 px-3 font-semibold">{i + 1}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#003366]">{cu?.course_code || '—'}</td>
                      <td className="py-2.5 px-3">{cu?.course_name || '—'}</td>
                      <td className="py-2.5 px-2 text-center">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                          {r.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-400">___________________</td>
                      <td className="py-2.5 px-3 text-center text-slate-400">_____________</td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Exam Regulations */}
        <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3 text-[10px] text-slate-700 space-y-1">
          <div className="font-bold text-amber-900 uppercase">Important Examination Rules:</div>
          <ol className="list-decimal list-inside space-y-0.5">
            <li>Candidates MUST present both this Examination Card and a valid MMUST Student ID Card to enter the examination room.</li>
            <li>Candidates must be seated at least 15 minutes before the scheduled start of each paper.</li>
            <li>No mobile phones, smartwatches, or unauthorized written materials are permitted inside the examination hall.</li>
          </ol>
        </div>

        {/* Official Signatures */}
        <div className="pt-6 grid grid-cols-3 gap-6 text-xs text-center">
          <div>
            <div className="h-9 border-b border-slate-700 mx-2" />
            <div className="font-bold mt-1">STUDENT SIGNATURE</div>
            <div className="text-[10px] text-slate-500">Date: _______________</div>
          </div>
          <div>
            <div className="h-9 border-b border-slate-700 mx-2" />
            <div className="font-bold mt-1">FINANCE OFFICER</div>
            <div className="text-[10px] text-slate-500">Stamp &amp; Sign</div>
          </div>
          <div>
            <div className="h-9 border-b border-slate-700 mx-2" />
            <div className="font-bold mt-1">DEAN OF SCHOOL / CoD</div>
            <div className="text-[10px] text-slate-500">Stamp &amp; Sign</div>
          </div>
        </div>
      </div>
    </div>
  )
}
