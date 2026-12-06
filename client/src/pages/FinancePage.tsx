import React, { useEffect, useState } from 'react'
import { CheckCircle2, CreditCard, Receipt, ShieldAlert } from 'lucide-react'
import { api } from '../api/client'

interface Props {
  notify: (type: 'success' | 'error' | 'info', message: string) => void
  refreshKey: number
}

export const FinancePage: React.FC<Props> = ({ notify, refreshKey }) => {
  const [students, setStudents] = useState<any[]>([])
  const [years, setYears] = useState<any[]>([])
  const [semesters, setSemesters] = useState<any[]>([])

  const [studentId, setStudentId] = useState('')
  const [statement, setStatement] = useState<any>(null)
  const [clearance, setClearance] = useState<any>(null)

  const [invForm, setInvForm] = useState({ description: 'Semester Tuition Fee', category: 'TUITION', amount: '45000.00' })
  const [payForm, setPayForm] = useState({
    invoice_id: '',
    transaction_reference: '',
    amount_paid: '',
    payment_method: 'MOBILE_MONEY',
  })

  const loadMeta = async () => {
    try {
      const [stds, ays, sems] = await Promise.all([
        api.listStudents(),
        api.listAcademicYears(),
        api.listSemesters(),
      ])
      setStudents(stds)
      setYears(ays)
      setSemesters(sems)
      if (stds[0] && !studentId) setStudentId(stds[0].id)
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  const loadFinance = async (sid: string) => {
    if (!sid) return
    try {
      const [stmt, clr] = await Promise.all([
        api.getFeeStatement(sid),
        api.getFinancialClearance(sid),
      ])
      setStatement(stmt)
      setClearance(clr)
      if (stmt.invoices?.[0] && !payForm.invoice_id) {
        setPayForm((p) => ({ ...p, invoice_id: stmt.invoices[0].id }))
      }
    } catch (e: any) {
      notify('error', e.message)
    }
  }

  useEffect(() => {
    loadMeta()
  }, [refreshKey])

  useEffect(() => {
    if (studentId) loadFinance(studentId)
  }, [studentId, refreshKey])

  const handleIssueInvoice = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const inv = await api.createInvoice({
        student_id: studentId,
        academic_year_id: years[0]?.id,
        semester_id: semesters[0]?.id,
        items: [{ category: invForm.category, description: invForm.description, amount: invForm.amount }],
      })
      notify('success', `Invoice ${inv.invoice_number} issued for KES ${inv.total_amount}`)
      setPayForm((p) => ({ ...p, invoice_id: inv.id }))
      loadFinance(studentId)
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const pmt = await api.recordPayment({
        student_id: studentId,
        invoice_id: payForm.invoice_id,
        transaction_reference: payForm.transaction_reference,
        amount_paid: payForm.amount_paid,
        payment_method: payForm.payment_method,
        auto_verify: true,
      })
      notify('success', `Payment ${pmt.transaction_reference} (KES ${pmt.amount_paid}) verified & reconciled.`)
      setPayForm((p) => ({ ...p, transaction_reference: '', amount_paid: '' }))
      loadFinance(studentId)
    } catch (err: any) {
      notify('error', err.message)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <CreditCard className="w-6 h-6 text-[#002B5B]" />
          <h2 className="text-xl font-bold text-slate-900">Student Fees, Decimal Payments &amp; Financial Clearance</h2>
        </div>
        <select
          value={studentId}
          onChange={(e) => {
            setStudentId(e.target.value)
            setPayForm((p) => ({ ...p, invoice_id: '' }))
          }}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium min-w-64"
        >
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.registration_number} — {s.first_name} {s.last_name}
            </option>
          ))}
        </select>
      </div>

      {/* Clearance Banner */}
      {clearance && (
        <div
          className={`p-5 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
            clearance.is_financially_cleared
              ? 'bg-emerald-50 border-emerald-200'
              : 'bg-red-50 border-red-200'
          }`}
        >
          <div className="flex items-center gap-3">
            {clearance.is_financially_cleared ? (
              <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0" />
            ) : (
              <ShieldAlert className="w-7 h-7 text-red-700 shrink-0" />
            )}
            <div>
              <div className={`font-bold text-base ${clearance.is_financially_cleared ? 'text-emerald-900' : 'text-red-900'}`}>
                {clearance.is_financially_cleared ? 'FINANCIALLY CLEARED' : 'FINANCIAL CLEARANCE PENDING'}
              </div>
              <div className="text-xs text-slate-700">{clearance.reason}</div>
            </div>
          </div>
          <div className="flex gap-6 text-right text-xs">
            <div><span className="text-slate-500 block">Billed</span><strong className="text-sm">KES {Number(clearance.total_billed).toLocaleString()}</strong></div>
            <div><span className="text-slate-500 block">Paid</span><strong className="text-sm text-emerald-700">KES {Number(clearance.total_paid).toLocaleString()}</strong></div>
            <div><span className="text-slate-500 block">Balance</span><strong className="text-sm text-red-700">KES {Number(clearance.outstanding_balance).toLocaleString()}</strong></div>
          </div>
        </div>
      )}

      {/* Forms: Issue Invoice & Record Payment */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleIssueInvoice} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5">
            <Receipt className="w-4 h-4 text-[#002B5B]" /> Issue Fee Invoice (KES)
          </h3>
          <select
            value={invForm.category}
            onChange={(e) => setInvForm({ ...invForm, category: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="TUITION">Tuition</option>
            <option value="REGISTRATION">Registration</option>
            <option value="EXAMINATION">Examination</option>
            <option value="SUPPLEMENTARY_EXAM">Supplementary Exam Fee</option>
            <option value="GRADUATION">Graduation Fee</option>
          </select>
          <input
            required
            placeholder="Fee Description"
            value={invForm.description}
            onChange={(e) => setInvForm({ ...invForm, description: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          />
          <input
            required
            placeholder="Amount in KES (e.g. 45000.00)"
            value={invForm.amount}
            onChange={(e) => setInvForm({ ...invForm, amount: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
          />
          <button className="w-full py-2.5 rounded-lg bg-[#002B5B] hover:bg-[#001F42] text-white text-sm font-semibold cursor-pointer">
            Issue Invoice
          </button>
        </form>

        <form onSubmit={handleRecordPayment} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-800 flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-[#1B7A3E]" /> Record Fee Payment
          </h3>
          <select
            required
            value={payForm.invoice_id}
            onChange={(e) => setPayForm({ ...payForm, invoice_id: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="">Select Invoice...</option>
            {statement?.invoices?.map((inv: any) => (
              <option key={inv.id} value={inv.id}>
                {inv.invoice_number} — Balance KES {Number(inv.outstanding_amount).toLocaleString()} ({inv.status})
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="Ref (e.g. MPESA-Q89K1)"
              value={payForm.transaction_reference}
              onChange={(e) => setPayForm({ ...payForm, transaction_reference: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
            />
            <input
              required
              placeholder="Amount Paid (KES)"
              value={payForm.amount_paid}
              onChange={(e) => setPayForm({ ...payForm, amount_paid: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
            />
          </div>
          <select
            value={payForm.payment_method}
            onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
          >
            <option value="MOBILE_MONEY">M-Pesa / Mobile Money</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="CREDIT_CARD">Credit / Debit Card</option>
            <option value="CHEQUE">Cheque</option>
          </select>
          <button className="w-full py-2.5 rounded-lg bg-[#1B7A3E] hover:bg-[#166634] text-white text-sm font-semibold cursor-pointer">
            Record &amp; Verify Payment
          </button>
        </form>
      </div>

      {/* Invoices & Payments Ledger */}
      {statement && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-bold text-slate-800 mb-3">Invoices ({statement.invoices.length})</h3>
            <div className="divide-y divide-slate-100 text-sm">
              {statement.invoices.map((inv: any) => (
                <div key={inv.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <div className="font-mono font-bold text-[#002B5B]">{inv.invoice_number}</div>
                    <div className="text-xs text-slate-500">Issued {inv.invoice_date}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">KES {Number(inv.total_amount).toLocaleString()}</div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100">{inv.status}</span>
                  </div>
                </div>
              ))}
              {statement.invoices.length === 0 && <p className="text-xs text-slate-400 py-4">No invoices yet.</p>}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h3 className="font-bold text-slate-800 mb-3">Verified Payments ({statement.payments.length})</h3>
            <div className="divide-y divide-slate-100 text-sm">
              {statement.payments.map((p: any) => (
                <div key={p.id} className="py-2.5 flex justify-between items-center">
                  <div>
                    <div className="font-mono font-bold text-emerald-800">{p.transaction_reference}</div>
                    <div className="text-xs text-slate-500">{p.payment_method} · {p.payment_date}</div>
                  </div>
                  <div className="font-bold text-emerald-700">+ KES {Number(p.amount_paid).toLocaleString()}</div>
                </div>
              ))}
              {statement.payments.length === 0 && <p className="text-xs text-slate-400 py-4">No payments recorded yet.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
