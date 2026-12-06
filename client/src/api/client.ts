/**
 * Typed REST API client for the MMUST University Academic Progression Backend.
 */

const API_BASE = '/api/v1'

export interface APIEnvelope<T> {
  success: boolean
  data: T
  message?: string
  meta?: Record<string, unknown>
  timestamp: string
}

export class ApiError extends Error {
  code: string
  status: number
  details?: unknown

  constructor(message: string, code: string, status: number, details?: unknown) {
    super(message)
    this.code = code
    this.status = status
    this.details = details
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  })

  const json = await res.json().catch(() => null)

  if (!res.ok || (json && json.success === false)) {
    const err = json?.error
    throw new ApiError(
      err?.message || `Request failed with status ${res.status}`,
      err?.code || 'HTTP_ERROR',
      res.status,
      err?.details,
    )
  }

  return (json as APIEnvelope<T>).data
}

export const api = {
  // System & Seeder
  health: () => request<any>('/health'),
  seedMmust: () => request<any>('/seed/mmust', { method: 'POST' }),

  // Institutional Hierarchy
  listInstitutions: () => request<any[]>('/institutions'),
  createInstitution: (body: any) => request<any>('/institutions', { method: 'POST', body: JSON.stringify(body) }),

  listSchools: () => request<any[]>('/schools'),
  createSchool: (body: any) => request<any>('/schools', { method: 'POST', body: JSON.stringify(body) }),

  listDepartments: () => request<any[]>('/departments'),
  createDepartment: (body: any) => request<any>('/departments', { method: 'POST', body: JSON.stringify(body) }),

  listProgrammes: () => request<any[]>('/programmes'),
  createProgramme: (body: any) => request<any>('/programmes', { method: 'POST', body: JSON.stringify(body) }),

  // Academic Calendar & Courses
  listAcademicYears: () => request<any[]>('/academic-years'),
  createAcademicYear: (body: any) => request<any>('/academic-years', { method: 'POST', body: JSON.stringify(body) }),

  listSemesters: () => request<any[]>('/semesters'),
  createSemester: (body: any) => request<any>('/semesters', { method: 'POST', body: JSON.stringify(body) }),

  listCourseUnits: () => request<any[]>('/course-units'),
  createCourseUnit: (body: any) => request<any>('/course-units', { method: 'POST', body: JSON.stringify(body) }),

  // Students
  listStudents: () => request<any[]>('/students'),
  getStudent: (id: string) => request<any>(`/students/${id}`),
  createStudent: (body: any) => request<any>('/students', { method: 'POST', body: JSON.stringify(body) }),
  deleteStudent: (id: string) => request<any>(`/students/${id}`, { method: 'DELETE' }),
  addHold: (id: string, hold_reason: string) =>
    request<any>(`/students/${id}/holds`, { method: 'POST', body: JSON.stringify({ hold_reason }) }),
  removeHold: (id: string, hold_reason: string) =>
    request<any>(`/students/${id}/holds`, { method: 'DELETE', body: JSON.stringify({ hold_reason }) }),

  // Course Registrations
  registerCourse: (body: any) => request<any>('/registrations', { method: 'POST', body: JSON.stringify(body) }),
  cancelRegistration: (id: string) => request<any>(`/registrations/${id}/cancel`, { method: 'POST' }),
  getStudentRegistrations: (studentId: string, includeCancelled = false) =>
    request<any[]>(`/students/${studentId}/registrations?include_cancelled=${includeCancelled}`),

  // Assessments & Results
  recordAssessment: (body: any) => request<any>('/assessments', { method: 'POST', body: JSON.stringify(body) }),
  listAssessments: (regId: string) => request<any[]>(`/registrations/${regId}/assessments`),
  compileResult: (body: any) => request<any>('/results', { method: 'POST', body: JSON.stringify(body) }),
  publishResult: (resultId: string) => request<any>(`/results/${resultId}/publish`, { method: 'POST' }),
  getStudentResults: (studentId: string, publishedOnly = false) =>
    request<any[]>(`/students/${studentId}/results?published_only=${publishedOnly}`),
  getTranscript: (studentId: string) => request<any>(`/students/${studentId}/transcript`),

  // Special & Supplementary Exams
  applySpecialExam: (body: any) => request<any>('/exams/special/apply', { method: 'POST', body: JSON.stringify(body) }),
  reviewSpecialExam: (appId: string, body: any) =>
    request<any>(`/exams/special/${appId}/review`, { method: 'POST', body: JSON.stringify(body) }),
  listSpecialExams: (studentId?: string) =>
    request<any[]>(studentId ? `/exams/special?student_id=${studentId}` : '/exams/special'),
  getSupplementaryEligible: (studentId: string) => request<any[]>(`/exams/supplementary/eligible/${studentId}`),
  registerSupplementary: (body: any) =>
    request<any>('/exams/supplementary/register', { method: 'POST', body: JSON.stringify(body) }),

  // Calculations, Classification & Progression
  getSemesterAverage: (studentId: string, ayId: string, semId: string) =>
    request<any>(`/students/${studentId}/semester-average?academic_year_id=${ayId}&semester_id=${semId}`),
  getCumulativeAverage: (studentId: string) => request<any>(`/students/${studentId}/cumulative-average`),
  getClassification: (studentId: string) => request<any>(`/students/${studentId}/classification`),
  evaluateProgression: (studentId: string, body: any) =>
    request<any>(`/progression/evaluate/${studentId}`, { method: 'POST', body: JSON.stringify(body) }),
  getProgressionHistory: (studentId: string) => request<any[]>(`/students/${studentId}/progression-history`),

  // Finance & Clearance
  listFeeStructures: () => request<any[]>('/fees/structures'),
  createFeeStructure: (body: any) => request<any>('/fees/structures', { method: 'POST', body: JSON.stringify(body) }),
  createInvoice: (body: any) => request<any>('/fees/invoices', { method: 'POST', body: JSON.stringify(body) }),
  recordPayment: (body: any) => request<any>('/fees/payments', { method: 'POST', body: JSON.stringify(body) }),
  getFeeStatement: (studentId: string) => request<any>(`/students/${studentId}/fee-statement`),
  getFinancialClearance: (studentId: string) => request<any>(`/students/${studentId}/financial-clearance`),

  // Graduation & Reports
  checkGraduationEligibility: (studentId: string) =>
    request<any>(`/students/${studentId}/graduation-eligibility`),
  runCohortAudit: (programmeId?: string) =>
    request<any[]>('/graduation/audit', {
      method: 'POST',
      body: JSON.stringify({ programme_id: programmeId || null }),
    }),
  getAcademicReport: () => request<any>('/reports/academic-performance'),
  getFinancialReport: () => request<any>('/reports/financial'),
  getProgressionReport: () => request<any>('/reports/progression'),
  getGraduationReport: () => request<any>('/reports/graduation'),

  // Real-time Audit & Telemetry
  getRecentEvents: () => request<any[]>('/events/recent?limit=40'),
  getMetrics: () => request<any>('/metrics'),
}
