import React, { useEffect, useState } from 'react'
import { ShieldAlert, UserPlus, Users } from 'lucide-react'
import { api } from '../api/client'

interface Props {
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const StudentsPage: React.FC<Props> = ({ notify, refreshKey }) => {
  const [students, setStudents] = useState<any[]>([])
  const [programmes, setProgrammes] = useState<any[]>([])
  const [holdInputs, setHoldInputs] = useState<Record<string, string>>({})

  const [form, setForm] = useState({
    registration_number: '',
    first_name: '',
    last_name: '',
    gender: 'FEMALE',
    date_of_birth: '2004-05-15',
    email: '',
    admission_date: '2025-09-01',
    admission_year: 2025,
    programme_id: '',
    current_study_year: 1,
  })

  const load = async () => {
    try {
      const [stds, progs] = await Promise.all([api.listStudents(), api.listProgrammes()])
      setStudents(stds)
      setProgrammes(progs)
      if (progs[0] && !form.programme_id) setForm((f) => ({ ...f, programme_id: progs[0].id }))
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    load()
  }, [refreshKey])

  const handleAdmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const created = await api.createStudent({
        ...form,
        admission_year: Number(form.admission_year),
        current_study_year: Number(form.current_study_year),
      })
      notify('success', `Admitted ${created.first_name} ${created.last_name} (${created.registration_number})`)
      setForm((f) => ({ ...f, registration_number: '', first_name: '', last_name: '', email: '' }))
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleAddHold = async (studentId: string) => {
    const reason = (holdInputs[studentId] || '').trim()
    if (!reason) return
    try {
      await api.addHold(studentId, reason)
      notify('info', `Added administrative hold: ${reason}`)
      setHoldInputs((prev) => ({ ...prev, [studentId]: '' }))
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleRemoveHold = async (studentId: string, reason: string) => {
    try {
      await api.removeHold(studentId, reason)
      notify('success', `Cleared hold: ${reason}`)
      load()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const progMap = Object.fromEntries(programmes.map((p) => [p.id, p]))

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <Users className="w-6 h-6 text-[#002B5B]" />
        <h2 className="text-xl font-bold text-slate-900">Student Admissions &amp; Enrolment Directory</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student List */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-800">Enrolled Students ({students.length})</h3>
          {students.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No students enrolled yet.</p>
          ) : (
            <div className="space-y-3">
              {students.map((s) => (
                <div key={s.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#002B5B] text-[#F5D061] mr-2">
                        {s.registration_number}
                      </span>
                      <span className="font-bold text-slate-900">
                        {s.first_name} {s.middle_name ? `${s.middle_name} ` : ''}{s.last_name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800">
                        Year {s.current_study_year}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                          s.student_status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-800'
                            : s.student_status === 'COMPLETED'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {s.student_status}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap gap-4">
                    <span>Email: {s.email}</span>
                    <span>Programme: {progMap[s.programme_id]?.programme_code || s.programme_id}</span>
                    <span>Admitted: {s.admission_year}</span>
                  </div>

                  {/* Administrative Holds */}
                  <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
                    {s.administrative_holds?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mr-2">
                        {s.administrative_holds.map((h: string) => (
                          <span
                            key={h}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded bg-red-100 text-red-800"
                          >
                            <ShieldAlert className="w-3 h-3" />
                            {h}
                            <button
                              onClick={() => handleRemoveHold(s.id, h)}
                              className="ml-1 underline cursor-pointer"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex items-center gap-1.5 ml-auto">
                      <input
                        placeholder="Add hold (e.g. Library Book)"
                        value={holdInputs[s.id] || ''}
                        onChange={(e) => setHoldInputs((p) => ({ ...p, [s.id]: e.target.value }))}
                        className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                      />
                      <button
                        onClick={() => handleAddHold(s.id)}
                        className="px-2.5 py-1 text-xs font-semibold rounded bg-slate-700 hover:bg-slate-900 text-white cursor-pointer"
                      >
                        Add Hold
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Admit Student Form */}
        <form onSubmit={handleAdmit} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 h-fit">
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-[#1B7A3E]" /> Admit New Student
          </h3>
          <input
            required
            placeholder="Reg No (e.g. SIT/B/01-00456/2025)"
            value={form.registration_number}
            onChange={(e) => setForm({ ...form, registration_number: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="First Name"
              value={form.first_name}
              onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
            <input
              required
              placeholder="Last Name"
              value={form.last_name}
              onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <input
            required
            type="email"
            placeholder="student@student.mmust.ac.ke"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="FEMALE">Female</option>
              <option value="MALE">Male</option>
              <option value="OTHER">Other</option>
            </select>
            <input
              type="date"
              value={form.date_of_birth}
              onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <select
            required
            value={form.programme_id}
            onChange={(e) => setForm({ ...form, programme_id: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Select Programme...</option>
            {programmes.map((p) => (
              <option key={p.id} value={p.id}>{p.programme_code} - {p.programme_name}</option>
            ))}
          </select>
          <button className="w-full py-2.5 rounded-lg bg-[#002B5B] hover:bg-[#001F42] text-white text-sm font-semibold cursor-pointer">
            Admit Student
          </button>
        </form>
      </div>
    </div>
  )
}
