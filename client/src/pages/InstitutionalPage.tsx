import React, { useEffect, useState } from 'react'
import { Building2, Plus } from 'lucide-react'
import { api } from '../api/client'

interface Props {
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const InstitutionalPage: React.FC<Props> = ({ notify, refreshKey }) => {
  const [institutions, setInstitutions] = useState<any[]>([])
  const [schools, setSchools] = useState<any[]>([])
  const [departments, setDepartments] = useState<any[]>([])
  const [programmes, setProgrammes] = useState<any[]>([])
  const [courses, setCourses] = useState<any[]>([])

  const [schoolForm, setSchoolForm] = useState({ faculty_code: '', faculty_name: '', unit_type: 'SCHOOL', dean_name: '' })
  const [deptForm, setDeptForm] = useState({ department_code: '', department_name: '', faculty_id: '' })
  const [courseForm, setCourseForm] = useState({
    course_code: '',
    course_name: '',
    credit_units: 3,
    programme_id: '',
    study_year: 1,
    semester_designation: 1,
    is_core: true,
  })

  const loadAll = async () => {
    try {
      const [insts, schs, depts, progs, cus] = await Promise.all([
        api.listInstitutions(),
        api.listSchools(),
        api.listDepartments(),
        api.listProgrammes(),
        api.listCourseUnits(),
      ])
      setInstitutions(insts)
      setSchools(schs)
      setDepartments(depts)
      setProgrammes(progs)
      setCourses(cus)
      if (schs[0] && !deptForm.faculty_id) setDeptForm((f) => ({ ...f, faculty_id: schs[0].id }))
      if (progs[0] && !courseForm.programme_id) setCourseForm((f) => ({ ...f, programme_id: progs[0].id }))
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    loadAll()
  }, [refreshKey])

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.createSchool({
        ...schoolForm,
        institution_id: institutions[0]?.id || null,
      })
      notify('success', `School ${schoolForm.faculty_code} created.`)
      setSchoolForm({ faculty_code: '', faculty_name: '', unit_type: 'SCHOOL', dean_name: '' })
      loadAll()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.createDepartment(deptForm)
      notify('success', `Department ${deptForm.department_code} created.`)
      setDeptForm((f) => ({ ...f, department_code: '', department_name: '' }))
      loadAll()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.createCourseUnit({
        ...courseForm,
        credit_units: Number(courseForm.credit_units),
        study_year: Number(courseForm.study_year),
        semester_designation: Number(courseForm.semester_designation),
      })
      notify('success', `Course unit ${courseForm.course_code} added.`)
      setCourseForm((f) => ({ ...f, course_code: '', course_name: '' }))
      loadAll()
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <Building2 className="w-6 h-6 text-[#002B5B]" />
        <h2 className="text-xl font-bold text-slate-900">Schools, Departments, Programmes &amp; Course Units</h2>
      </div>

      {/* Schools + Create School */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="font-bold text-slate-800 mb-3">Schools &amp; Faculties ({schools.length})</h3>
          <div className="divide-y divide-slate-100">
            {schools.map((s) => (
              <div key={s.id} className="py-3 flex items-center justify-between">
                <div>
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#002B5B] text-[#F5D061] mr-2">
                    {s.faculty_code}
                  </span>
                  <span className="font-semibold text-slate-900">{s.faculty_name}</span>
                  {s.dean_name && <div className="text-xs text-slate-500 mt-0.5">Dean: {s.dean_name}</div>}
                </div>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {s.unit_type}
                </span>
              </div>
            ))}
            {schools.length === 0 && <p className="text-sm text-slate-400 py-4">No schools registered yet.</p>}
          </div>
        </div>

        <form onSubmit={handleCreateSchool} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#1B7A3E]" /> Add School / Faculty
          </h3>
          <input
            required
            placeholder="Code (e.g. SONAS)"
            value={schoolForm.faculty_code}
            onChange={(e) => setSchoolForm({ ...schoolForm, faculty_code: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            required
            placeholder="Full Name (e.g. School of Natural Sciences)"
            value={schoolForm.faculty_name}
            onChange={(e) => setSchoolForm({ ...schoolForm, faculty_name: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            placeholder="Dean Name (Optional)"
            value={schoolForm.dean_name}
            onChange={(e) => setSchoolForm({ ...schoolForm, dean_name: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <button className="w-full py-2 rounded-lg bg-[#002B5B] hover:bg-[#001F42] text-white text-sm font-semibold cursor-pointer">
            Create School
          </button>
        </form>
      </div>

      {/* Departments & Programmes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="font-bold text-slate-800 mb-3">Departments ({departments.length})</h3>
          <ul className="space-y-2 text-sm">
            {departments.map((d) => (
              <li key={d.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                <span className="font-mono font-bold text-[#002B5B] mr-2">{d.department_code}</span>
                {d.department_name}
              </li>
            ))}
          </ul>
          <form onSubmit={handleCreateDept} className="mt-4 pt-4 border-t border-slate-100 space-y-2">
            <select
              required
              value={deptForm.faculty_id}
              onChange={(e) => setDeptForm({ ...deptForm, faculty_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Select School...</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>{s.faculty_code} - {s.faculty_name}</option>
              ))}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                placeholder="Code"
                value={deptForm.department_code}
                onChange={(e) => setDeptForm({ ...deptForm, department_code: e.target.value })}
                className="px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                required
                placeholder="Department Name"
                value={deptForm.department_name}
                onChange={(e) => setDeptForm({ ...deptForm, department_name: e.target.value })}
                className="col-span-2 px-2.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <button className="w-full py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold cursor-pointer">
              Add Department
            </button>
          </form>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="font-bold text-slate-800 mb-3">Degree Programmes ({programmes.length})</h3>
          <div className="space-y-3">
            {programmes.map((p) => (
              <div key={p.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {p.programme_code}
                  </span>
                  <span className="text-xs text-slate-500">{p.study_duration} Years · {p.required_credit_units} CU</span>
                </div>
                <div className="font-semibold text-sm text-slate-900 mt-1">{p.programme_name}</div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Pass Mark: {p.programme_regulations?.pass_mark ?? 50}% · Supp Cap: {p.programme_regulations?.supplementary_cap_mark ?? 50}%
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Course Units */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="font-bold text-slate-800 mb-3">Course Units ({courses.length})</h3>
          <div className="max-h-52 overflow-y-auto space-y-2 mb-4">
            {courses.map((c) => (
              <div key={c.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex justify-between items-center text-sm">
                <div>
                  <span className="font-mono font-bold text-[#002B5B] mr-1.5">{c.course_code}</span>
                  <span>{c.course_name}</span>
                </div>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-800 shrink-0">
                  Y{c.study_year}S{c.semester_designation} · {c.credit_units}CU
                </span>
              </div>
            ))}
          </div>
          <form onSubmit={handleCreateCourse} className="pt-3 border-t border-slate-100 space-y-2">
            <select
              required
              value={courseForm.programme_id}
              onChange={(e) => setCourseForm({ ...courseForm, programme_id: e.target.value })}
              className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-xs"
            >
              <option value="">Select Programme...</option>
              {programmes.map((p) => (
                <option key={p.id} value={p.id}>{p.programme_code} - {p.programme_name}</option>
              ))}
            </select>
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                placeholder="Code"
                value={courseForm.course_code}
                onChange={(e) => setCourseForm({ ...courseForm, course_code: e.target.value })}
                className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
              <input
                required
                placeholder="Course Title"
                value={courseForm.course_name}
                onChange={(e) => setCourseForm({ ...courseForm, course_name: e.target.value })}
                className="col-span-2 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={1}
                max={7}
                value={courseForm.study_year}
                onChange={(e) => setCourseForm({ ...courseForm, study_year: Number(e.target.value) })}
                placeholder="Year"
                title="Study Year"
                className="px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
              <input
                type="number"
                min={1}
                max={3}
                value={courseForm.semester_designation}
                onChange={(e) => setCourseForm({ ...courseForm, semester_designation: Number(e.target.value) })}
                placeholder="Sem"
                title="Semester"
                className="px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
              <input
                type="number"
                min={1}
                max={12}
                value={courseForm.credit_units}
                onChange={(e) => setCourseForm({ ...courseForm, credit_units: Number(e.target.value) })}
                placeholder="CU"
                title="Credit Units"
                className="px-2 py-1.5 border border-slate-300 rounded-lg text-xs"
              />
            </div>
            <button className="w-full py-2 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-xs font-semibold cursor-pointer">
              Add Course Unit
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
