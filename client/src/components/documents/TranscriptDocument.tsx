import React from 'react'

interface TranscriptDocumentProps {
  transcript: any
}

export const TranscriptDocument: React.FC<TranscriptDocumentProps> = ({ transcript }) => {
  if (!transcript) return null

  const issueDate = new Date().toLocaleDateString('en-KE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
  const serialNo = `MMUST-TR-${transcript.student.registration_number.replace(/[^A-Z0-9]/gi, '').slice(-8)}-${new Date().getFullYear()}`

  return (
    <div className="print-document relative bg-white rounded-xl border-2 border-[#003366]/25 p-8 shadow-sm text-slate-900 overflow-hidden">
      {/* Subtle Watermark */}
      <img
        src="/static/mmust-badge.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 opacity-[0.045]"
      />

      <div className="relative z-10 space-y-5">
        {/* Official Institutional Header */}
        <div className="text-center border-b-2 border-[#003366] pb-4 space-y-1.5">
          <img
            src="/static/mmust-badge.svg"
            alt="MMUST Official Crest"
            className="w-20 h-20 mx-auto object-contain"
          />
          <h1 className="font-serif-institutional text-xl font-bold tracking-wide text-[#003366] uppercase">
            Masinde Muliro University of Science and Technology
          </h1>
          <p className="text-[11px] text-slate-600">
            P.O. Box 190-50100, Kakamega, Kenya · Tel: +254 (057) 2505222/3 · Email: registrar@mmust.ac.ke · www.mmust.ac.ke
          </p>
          <div className="pt-1">
            <span className="inline-block px-4 py-1 rounded bg-[#003366] text-[#F7DC6F] text-xs font-bold tracking-widest uppercase">
              Official Academic Transcript
            </span>
          </div>
        </div>

        {/* Student Particulars Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2 text-xs bg-slate-50 border border-slate-200 rounded-lg p-3.5">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-500 block">Student Full Name</span>
            <strong className="text-slate-900">{transcript.student.full_name}</strong>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-500 block">Registration Number</span>
            <strong className="font-mono text-[#003366]">{transcript.student.registration_number}</strong>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-500 block">School / Faculty</span>
            <strong>{transcript.institution_hierarchy.school_or_faculty || '—'}</strong>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-500 block">Department</span>
            <strong>{transcript.institution_hierarchy.department || '—'}</strong>
          </div>
          <div className="sm:col-span-2">
            <span className="text-[10px] uppercase tracking-wider text-slate-500 block">Degree Programme</span>
            <strong>{transcript.institution_hierarchy.programme || '—'}</strong>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-500 block">Current Study Year</span>
            <strong>Year {transcript.student.current_study_year} ({transcript.student.status})</strong>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-slate-500 block">Date of Issue / Serial</span>
            <strong>{issueDate}</strong>
            <span className="block font-mono text-[10px] text-slate-500">{serialNo}</span>
          </div>
        </div>

        {/* Academic Periods & Results Tables */}
        {transcript.academic_periods.length === 0 ? (
          <div className="text-center py-8 text-sm text-slate-400 border border-dashed border-slate-300 rounded-lg">
            No published examination results recorded for this student yet.
          </div>
        ) : (
          <div className="space-y-4">
            {transcript.academic_periods.map((period: any, idx: number) => (
              <div key={idx} className="border border-slate-300 rounded-lg overflow-hidden">
                <div className="bg-[#003366]/10 px-3.5 py-2 flex flex-wrap justify-between items-center text-xs font-bold text-[#003366] border-b border-slate-300">
                  <span>
                    ACADEMIC YEAR {period.academic_year} — SEMESTER {period.semester}
                  </span>
                  <span>
                    SWA: {period.swa}% · GPA: {period.gpa} · Credits Passed: {period.passed_credits}/{period.attempted_credits}
                  </span>
                </div>
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3">Unit Code</th>
                      <th className="py-2 px-3">Course Unit Title</th>
                      <th className="py-2 px-2 text-center">CU</th>
                      <th className="py-2 px-2 text-center">Sitting</th>
                      <th className="py-2 px-2 text-right">Mark %</th>
                      <th className="py-2 px-2 text-center">Grade</th>
                      <th className="py-2 px-3">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {period.courses.map((c: any, i: number) => (
                      <tr key={i}>
                        <td className="py-2 px-3 font-mono font-bold text-[#003366]">{c.course_code}</td>
                        <td className="py-2 px-3">{c.course_name}</td>
                        <td className="py-2 px-2 text-center">{c.credit_units}</td>
                        <td className="py-2 px-2 text-center text-[10px] font-semibold">{c.sitting_type}</td>
                        <td className="py-2 px-2 text-right font-semibold">
                          {c.marks}%{c.is_capped ? '*' : ''}
                        </td>
                        <td className={`py-2 px-2 text-center font-bold ${c.is_pass ? 'text-emerald-800' : 'text-red-700'}`}>
                          {c.grade}
                        </td>
                        <td className="py-2 px-3 text-[11px] text-slate-600">
                          {c.remarks || (c.is_pass ? 'PASS' : 'FAIL')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}

        {/* Cumulative Performance & Degree Classification */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-2 border-[#003366]/20 rounded-lg p-3.5 bg-[#003366]/[0.03]">
          <div>
            <span className="text-[10px] uppercase text-slate-500 block">Cumulative Average (CWA)</span>
            <strong className="text-base text-[#003366]">{transcript.cumulative_summary.cwa}%</strong>
          </div>
          <div>
            <span className="text-[10px] uppercase text-slate-500 block">Cumulative GPA (CGPA)</span>
            <strong className="text-base text-[#003366]">{transcript.cumulative_summary.cgpa} / 5.00</strong>
          </div>
          <div>
            <span className="text-[10px] uppercase text-slate-500 block">Credit Units Earned</span>
            <strong className="text-base text-emerald-800">
              {transcript.cumulative_summary.completed_credit_units} / {transcript.cumulative_summary.required_credit_units}
            </strong>
          </div>
          <div>
            <span className="text-[10px] uppercase text-slate-500 block">Degree Classification</span>
            <strong className="text-sm text-[#003366]">{transcript.cumulative_summary.degree_classification}</strong>
          </div>
        </div>

        {/* Grading Key */}
        <div className="text-[10px] text-slate-600 border-t border-slate-200 pt-2.5 flex flex-wrap justify-between gap-2">
          <span>
            <strong>KEY TO GRADES:</strong> A (70–100% First Class) · B (60–69% Second Upper) · C (50–59% Second Lower) · D (40–49% Pass) · E (0–39% Fail)
          </span>
          <span>* Denotes Supplementary Examination capped at pass mark</span>
        </div>

        {/* Official Respective Signatures & University Seal */}
        <div className="pt-8 grid grid-cols-3 gap-6 text-xs items-end">
          <div className="text-center space-y-1">
            <div className="h-10 border-b border-slate-700 mx-2" />
            <div className="font-bold text-slate-900">DEAN OF SCHOOL</div>
            <div className="text-[10px] text-slate-500">
              {transcript.institution_hierarchy.school_or_faculty || 'Academic School'}
            </div>
            <div className="text-[10px] text-slate-500">Signature &amp; Date</div>
          </div>

          <div className="text-center flex flex-col items-center justify-center">
            <div className="w-24 h-24 rounded-full border-2 border-dashed border-[#003366]/50 flex flex-col items-center justify-center p-2 text-center">
              <img src="/static/mmust-badge.svg" alt="MMUST Seal" className="w-10 h-10 opacity-40" />
              <span className="text-[8px] font-bold uppercase text-[#003366]/70 mt-0.5 leading-tight">
                Official Registrar Stamp
              </span>
            </div>
          </div>

          <div className="text-center space-y-1">
            <div className="h-10 border-b border-slate-700 mx-2" />
            <div className="font-bold text-slate-900">REGISTRAR (ACADEMIC AFFAIRS)</div>
            <div className="text-[10px] text-slate-500">Masinde Muliro University (MMUST)</div>
            <div className="text-[10px] text-slate-500">Signature &amp; Date</div>
          </div>
        </div>

        <div className="text-center text-[10px] text-slate-500 pt-2 border-t border-slate-200 italic">
          This transcript is an official record of Masinde Muliro University of Science and Technology and is not valid without the Registrar&apos;s signature and official university stamp.
        </div>
      </div>
    </div>
  )
}
