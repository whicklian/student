import React from 'react'

interface StudentIdCardDocumentProps {
  student: any
  programme: any
  school: any
}

export const StudentIdCardDocument: React.FC<StudentIdCardDocumentProps> = ({
  student,
  programme,
  school,
}) => {
  if (!student) return null

  const initials = `${student.first_name?.[0] || ''}${student.last_name?.[0] || ''}`.toUpperCase()
  const validUntil = (student.admission_year || 2025) + (programme?.study_duration || 4)

  // Deterministic pseudo-barcode bars from registration number
  const barcodeSeed = student.registration_number.split('').map((ch: string) => ch.charCodeAt(0))

  return (
    <div className="print-document bg-white rounded-xl border border-slate-200 p-8 shadow-sm">
      <div className="text-center mb-6 no-print">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          CR80 Official Student Identity Card — Front &amp; Back Print Layout
        </span>
      </div>

      <div className="flex flex-col md:flex-row items-center justify-center gap-8">
        {/* ID CARD FRONT */}
        <div className="w-[340px] h-[214px] rounded-2xl overflow-hidden border-2 border-[#003366] shadow-lg bg-white flex flex-col justify-between relative shrink-0">
          {/* Top MMUST Navy/Blue Header */}
          <div className="bg-gradient-to-r from-[#003366] via-[#00558C] to-[#007BB6] text-white px-3.5 py-2 flex items-center gap-2.5 border-b-2 border-[#D4AF37]">
            <img src="/static/mmust-badge.svg" alt="MMUST Seal" className="w-10 h-10 object-contain shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="font-serif-institutional text-[10.5px] font-bold tracking-wide uppercase">
                Masinde Muliro University
              </div>
              <div className="text-[8.5px] text-[#F7DC6F] font-semibold tracking-wider uppercase">
                of Science &amp; Technology · Student ID
              </div>
            </div>
          </div>

          {/* Middle Body */}
          <div className="px-3.5 py-2 flex items-center gap-3 flex-1 bg-gradient-to-br from-white to-slate-50">
            {/* Photo Box */}
            <div className="w-[74px] h-[90px] rounded-lg border-2 border-[#003366]/40 bg-slate-100 flex flex-col items-center justify-center shrink-0">
              <div className="w-12 h-12 rounded-full bg-[#003366] text-[#F7DC6F] flex items-center justify-center font-bold text-lg">
                {initials}
              </div>
              <span className="text-[7px] uppercase text-slate-500 mt-1 font-semibold">MMUST Student</span>
            </div>

            {/* Particulars */}
            <div className="min-w-0 flex-1 space-y-1 text-[10px]">
              <div>
                <span className="text-[8px] uppercase text-slate-400 block leading-none">Full Name</span>
                <div className="font-bold text-[12px] text-[#003366] truncate">
                  {student.first_name} {student.middle_name ? `${student.middle_name} ` : ''}{student.last_name}
                </div>
              </div>
              <div>
                <span className="text-[8px] uppercase text-slate-400 block leading-none">Registration Number</span>
                <div className="font-mono font-bold text-[11px] text-slate-900">{student.registration_number}</div>
              </div>
              <div>
                <span className="text-[8px] uppercase text-slate-400 block leading-none">Programme / School</span>
                <div className="font-semibold text-slate-800 truncate">
                  {programme?.programme_code || 'BCS'} · {school?.faculty_code || 'SCI'}
                </div>
              </div>
              <div className="flex justify-between pt-0.5 text-[9px]">
                <span><strong>Year:</strong> {student.current_study_year}</span>
                <span><strong>Valid Thru:</strong> Dec {validUntil}</span>
              </div>
            </div>
          </div>

          {/* Bottom Strip */}
          <div className="bg-[#1B7A3E] text-white px-3.5 py-1 flex items-center justify-between text-[8.5px] font-semibold">
            <span>UNIVERSITY OF CHOICE</span>
            <span className="text-[#F7DC6F]">HOLDER SIGN: ____________</span>
          </div>
        </div>

        {/* ID CARD BACK */}
        <div className="w-[340px] h-[214px] rounded-2xl overflow-hidden border-2 border-[#003366] shadow-lg bg-white flex flex-col justify-between shrink-0">
          {/* Magnetic Stripe */}
          <div className="h-7 bg-slate-900 mt-3" />

          {/* Terms & Registrar Signature */}
          <div className="px-4 py-2 space-y-2 text-[8.5px] text-slate-600 flex-1 flex flex-col justify-between">
            <p className="leading-snug text-center">
              This card is the property of <strong>Masinde Muliro University of Science &amp; Technology (MMUST)</strong> and is non-transferable. If found, please return to the Office of the Registrar (Academic Affairs), P.O. Box 190-50100, Kakamega, Kenya.
            </p>

            <div className="flex items-end justify-between gap-3 pt-1">
              <div className="text-center flex-1">
                <div className="border-b border-slate-700 h-5" />
                <div className="font-bold text-[8px] text-[#003366] mt-0.5">REGISTRAR (ACADEMIC AFFAIRS)</div>
              </div>
              <img src="/static/mmust-badge.svg" alt="MMUST" className="w-8 h-8 opacity-80 shrink-0" />
            </div>

            {/* SVG Barcode */}
            <div className="flex flex-col items-center pt-0.5">
              <svg viewBox="0 0 220 26" className="w-52 h-6">
                {barcodeSeed.map((code: number, idx: number) => {
                  const x = 6 + idx * 10
                  const w1 = (code % 3) + 1.5
                  const w2 = ((code >> 2) % 2) + 1
                  return (
                    <g key={idx}>
                      <rect x={x} y={1} width={w1} height={24} fill="#0f172a" />
                      <rect x={x + w1 + 2} y={1} width={w2} height={24} fill="#0f172a" />
                    </g>
                  )
                })}
              </svg>
              <span className="font-mono text-[8px] tracking-widest text-slate-700">
                *{student.registration_number}*
              </span>
            </div>
          </div>

          <div className="h-2.5 bg-gradient-to-r from-[#003366] via-[#D4AF37] to-[#1B7A3E]" />
        </div>
      </div>
    </div>
  )
}
