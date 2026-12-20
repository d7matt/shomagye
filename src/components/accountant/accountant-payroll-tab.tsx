"use client";

import { useState, useEffect, useTransition, useCallback } from "react";
import { getPayrollWorkspace, saveDraftPayrollRun, postAndMarkPayrollPaid } from "@/actions/payroll";
import { calculateUgandaPayroll } from "@/lib/uganda-payroll";
import { StaffPayslipPrint } from "@/components/accountant/staff-payslip-print";
import type { Wallet } from "@/types/accountant";
import type { PayrollRunRecord } from "@/types/payroll";

interface AccountantPayrollTabProps {
  initialTerm: string;
  availableTerms: string[];
  userRole: string;
}

interface StaffMember {
  id: string;
  full_name: string;
  staff_no?: string;
  role?: string;
  basic_salary?: number;
}

export function AccountantPayrollTab({
  initialTerm,
  availableTerms: initialTerms,
  userRole,
}: AccountantPayrollTabProps) {
  const currentYear = new Date().getFullYear();
  const defaultMonth = new Date().toLocaleString('default', { month: 'long' }) + ` ${currentYear}`;

  const [selectedTerm, setSelectedTerm] = useState(initialTerm || "Term 1 2026");
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [availableTerms, setAvailableTerms] = useState<string[]>(initialTerms);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [payrollRun, setPayrollRun] = useState<PayrollRunRecord | null>(null);

  // Allowances state map: staff_id -> allowance number
  const [allowancesMap, setAllowancesMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Payment modal state
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedWalletId, setSelectedWalletId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("bank");

  // View payslips mode
  const [viewMode, setViewMode] = useState<'editor' | 'payslips'>('editor');

  const monthsList = [
    `January ${currentYear}`, `February ${currentYear}`, `March ${currentYear}`,
    `April ${currentYear}`, `May ${currentYear}`, `June ${currentYear}`,
    `July ${currentYear}`, `August ${currentYear}`, `September ${currentYear}`,
    `October ${currentYear}`, `November ${currentYear}`, `December ${currentYear}`
  ];

  const loadWorkspace = useCallback((term: string, month: string) => {
    setLoading(true);
    startTransition(async () => {
      const res = await getPayrollWorkspace(term, month);
      if (res.ok && res.staff) {
        setStaffList(res.staff as unknown as StaffMember[]);
        setWallets((res.wallets || []) as unknown as Wallet[]);
        if (res.wallets && res.wallets.length > 0 && !selectedWalletId) {
          const firstWallet = res.wallets[0] as { id: string };
          setSelectedWalletId(firstWallet.id);
        }
        setPayrollRun((res.payrollRun as unknown as PayrollRunRecord) || null);
        if (res.availableTerms && res.availableTerms.length > 0) {
          setAvailableTerms(res.availableTerms);
        }

        // Initialize allowances map from existing payroll items if available
        const map: Record<string, number> = {};
        if (res.payrollRun && res.payrollRun.items) {
          res.payrollRun.items.forEach((item) => {
            map[item.staff_id] = item.allowances;
          });
        }
        setAllowancesMap(map);
      }
      setLoading(false);
    });
  }, [selectedWalletId]);

  useEffect(() => {
    let isMounted = true;
    async function init() {
      if (isMounted) {
        loadWorkspace(selectedTerm, selectedMonth);
      }
    }
    init();
    return () => {
      isMounted = false;
    };
  }, [selectedTerm, selectedMonth, loadWorkspace]);

  function handleAllowanceChange(staffId: string, val: string) {
    const num = parseFloat(val) || 0;
    setAllowancesMap((prev) => ({ ...prev, [staffId]: num }));
  }

  function handleSaveDraft() {
    setFeedback(null);
    startTransition(async () => {
      const items = staffList.map((s) => ({
        staff_id: s.id,
        basic_salary: Number(s.basic_salary || 0),
        allowances: Number(allowancesMap[s.id] || 0),
      }));

      const res = await saveDraftPayrollRun({
        term: selectedTerm,
        monthLabel: selectedMonth,
        items,
      });

      if (res.error) {
        setFeedback({ type: 'error', message: res.error });
      } else {
        setFeedback({ type: 'success', message: "Draft payroll run saved successfully!" });
        loadWorkspace(selectedTerm, selectedMonth);
      }
    });
  }

  function handlePostAndPay() {
    if (!payrollRun?.id) {
      setFeedback({ type: 'error', message: "Please save draft payroll first before posting." });
      return;
    }
    setFeedback(null);
    startTransition(async () => {
      const res = await postAndMarkPayrollPaid({
        runId: payrollRun.id,
        walletId: selectedWalletId,
        paymentMethod,
      });

      if (res.error) {
        setFeedback({ type: 'error', message: res.error });
      } else {
        setFeedback({ type: 'success', message: "Payroll successfully posted and marked as PAID!" });
        setShowPayModal(false);
        loadWorkspace(selectedTerm, selectedMonth);
      }
    });
  }

  const isDirectorOrAdmin = ["director", "super_admin"].includes(userRole.toLowerCase());

  const calculatedRows = staffList.map((s) => {
    const basic = Number(s.basic_salary || 0);
    const allowances = Number(allowancesMap[s.id] || 0);
    const calc = calculateUgandaPayroll(basic, allowances);

    return {
      staff: s,
      basic,
      allowances,
      calc,
    };
  });

  const liveGross = calculatedRows.reduce((sum, r) => sum + r.calc.grossPay, 0);
  const liveNssfEmp = calculatedRows.reduce((sum, r) => sum + r.calc.nssfEmployee, 0);
  const liveNssfEmployer = calculatedRows.reduce((sum, r) => sum + r.calc.nssfEmployer, 0);
  const livePaye = calculatedRows.reduce((sum, r) => sum + r.calc.payeTax, 0);
  const liveNet = calculatedRows.reduce((sum, r) => sum + r.calc.netPay, 0);

  return (
    <div className="space-y-6">
      {/* Top Banner / Controls */}
      <div className="flex justify-between items-center flex-wrap gap-4 bg-card border rounded-xl p-6 shadow-sm">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Uganda Statutory Payroll Engine</h2>
          <p className="text-sm text-muted-foreground">Manage monthly staff salaries, statutory PAYE, NSSF, and payslips.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-muted-foreground">Term:</label>
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
              className="border rounded-md px-3 py-1.5 text-sm bg-background font-medium"
            >
              {availableTerms.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-muted-foreground">Month:</label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="border rounded-md px-3 py-1.5 text-sm bg-background font-medium"
            >
              {monthsList.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="flex bg-muted p-1 rounded-lg">
            <button
              onClick={() => setViewMode('editor')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition ${viewMode === 'editor' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
            >
              Calculator & Editor
            </button>
            <button
              onClick={() => setViewMode('payslips')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition ${viewMode === 'payslips' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}
            >
              Printable Payslips
            </button>
          </div>
        </div>
      </div>

      {feedback && (
        <div className={`p-4 rounded-lg text-sm font-medium ${feedback.type === 'error' ? 'bg-destructive/10 text-destructive border border-destructive/20' : 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20'}`}>
          {feedback.message}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading payroll workspace...</div>
      ) : staffList.length === 0 ? (
        <div className="text-center py-12 bg-card border rounded-xl p-8 space-y-3">
          <p className="font-semibold text-lg">No Active Staff Members Found</p>
          <p className="text-sm text-muted-foreground">Please add active staff members with basic salaries in the Campus Staff section before running payroll.</p>
        </div>
      ) : viewMode === 'payslips' ? (
        payrollRun ? (
          <StaffPayslipPrint run={payrollRun} staffMembers={staffList} />
        ) : (
          <div className="text-center py-12 bg-card border rounded-xl p-8 space-y-3">
            <p className="font-semibold text-lg">No Saved Payroll Run for {selectedMonth}</p>
            <p className="text-sm text-muted-foreground">Please save a draft and post/pay payroll first to generate official payslips.</p>
            <button
              onClick={() => setViewMode('editor')}
              className="mt-2 bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium"
            >
              Go to Payroll Calculator
            </button>
          </div>
        )
      ) : (
        <div className="space-y-6">
          {/* Status & Action Bar */}
          <div className="flex justify-between items-center bg-card border rounded-xl p-4 shadow-sm flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-muted-foreground">Payroll Status:</span>
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                payrollRun?.status === 'paid' ? 'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-700 border border-amber-500/20'
              }`}>
                {payrollRun?.status || 'Unsaved Draft'}
              </span>
              {payrollRun?.status === 'paid' && payrollRun.paid_at && (
                <span className="text-xs text-muted-foreground">
                  Paid on {new Date(payrollRun.paid_at).toLocaleDateString()} via <strong className="uppercase">{payrollRun.payment_method}</strong>
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={handleSaveDraft}
                disabled={isPending || payrollRun?.status === 'paid'}
                className="border border-input bg-background hover:bg-muted text-foreground px-4 py-2 rounded-md text-sm font-medium transition shadow-sm disabled:opacity-50"
              >
                💾 Save Draft
              </button>

              {isDirectorOrAdmin ? (
                <button
                  onClick={() => setShowPayModal(true)}
                  disabled={isPending || !payrollRun?.id || payrollRun?.status === 'paid'}
                  className="bg-primary text-primary-foreground hover:opacity-90 px-4 py-2 rounded-md text-sm font-medium transition shadow-sm disabled:opacity-50"
                >
                  🚀 Post & Mark Payroll Paid
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground italic bg-muted px-3 py-2 rounded-md border">
                    🔒 Requires Director sign-off to Post & Pay
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="bg-card border rounded-xl p-4 shadow-sm">
              <p className="text-xs text-muted-foreground font-medium">Total Gross Pay</p>
              <p className="text-xl font-bold mt-1">UGX {liveGross.toLocaleString()}</p>
            </div>
            <div className="bg-card border rounded-xl p-4 shadow-sm">
              <p className="text-xs text-muted-foreground font-medium">5% NSSF Employee</p>
              <p className="text-xl font-bold mt-1 text-blue-600">UGX {liveNssfEmp.toLocaleString()}</p>
            </div>
            <div className="bg-card border rounded-xl p-4 shadow-sm">
              <p className="text-xs text-muted-foreground font-medium">PAYE Tax</p>
              <p className="text-xl font-bold mt-1 text-destructive">UGX {livePaye.toLocaleString()}</p>
            </div>
            <div className="bg-card border rounded-xl p-4 shadow-sm">
              <p className="text-xs text-muted-foreground font-medium">10% NSSF Employer</p>
              <p className="text-xl font-bold mt-1 text-amber-600">UGX {liveNssfEmployer.toLocaleString()}</p>
            </div>
            <div className="bg-card border rounded-xl p-4 shadow-sm bg-primary/5 border-primary/20">
              <p className="text-xs text-muted-foreground font-medium">Total Net Pay</p>
              <p className="text-xl font-extrabold mt-1 text-primary">UGX {liveNet.toLocaleString()}</p>
            </div>
          </div>

          {/* Staff Payroll Table */}
          <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b bg-muted/50 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    <th className="p-4">Staff Member</th>
                    <th className="p-4">Basic Salary (USh)</th>
                    <th className="p-4">Allowances (USh)</th>
                    <th className="p-4">Gross Pay</th>
                    <th className="p-4">5% NSSF</th>
                    <th className="p-4">PAYE Tax</th>
                    <th className="p-4">Net Pay</th>
                    <th className="p-4">10% Employer NSSF</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-sm">
                  {calculatedRows.map(({ staff, basic, allowances, calc }) => (
                    <tr key={staff.id} className="hover:bg-muted/30 transition">
                      <td className="p-4 font-medium">
                        <div>{staff.full_name}</div>
                        <div className="text-xs text-muted-foreground capitalize">{staff.role || 'Staff'} {staff.staff_no ? `• ${staff.staff_no}` : ''}</div>
                      </td>
                      <td className="p-4 font-medium">UGX {basic.toLocaleString()}</td>
                      <td className="p-4">
                        <input
                          type="number"
                          disabled={payrollRun?.status === 'paid'}
                          value={allowances || ''}
                          onChange={(e) => handleAllowanceChange(staff.id, e.target.value)}
                          placeholder="0"
                          className="w-32 border rounded-md px-3 py-1.5 text-sm bg-background font-medium focus:ring-2 focus:ring-primary disabled:opacity-50"
                        />
                      </td>
                      <td className="p-4 font-semibold">UGX {calc.grossPay.toLocaleString()}</td>
                      <td className="p-4 text-blue-600 font-medium">UGX {calc.nssfEmployee.toLocaleString()}</td>
                      <td className="p-4 text-destructive font-medium">UGX {calc.payeTax.toLocaleString()}</td>
                      <td className="p-4 font-extrabold text-primary">UGX {calc.netPay.toLocaleString()}</td>
                      <td className="p-4 text-amber-600 font-medium">UGX {calc.nssfEmployer.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Post & Mark Paid Modal */}
      {showPayModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-card border rounded-xl p-6 max-w-md w-full space-y-4 shadow-xl">
            <h3 className="text-lg font-bold">Post & Mark Payroll Paid</h3>
            <p className="text-sm text-muted-foreground">
              This action will deduct <strong className="text-foreground">UGX {(liveGross + liveNssfEmployer).toLocaleString()}</strong> (Total Gross + 10% Employer NSSF) from the selected wallet, record TWO expense entries under <strong className="text-foreground">Salaries & Allowances</strong>, and lock this payroll run.
            </p>

            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase">Select Funding Wallet</label>
                <select
                  value={selectedWalletId}
                  onChange={(e) => setSelectedWalletId(e.target.value)}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-background font-medium"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} (Balance: UGX {Number(w.balance || 0).toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-background font-medium uppercase"
                >
                  <option value="bank">Bank Transfer</option>
                  <option value="cash">Cash</option>
                  <option value="momo">MTN MoMo</option>
                  <option value="airtel">Airtel Money</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                onClick={() => setShowPayModal(false)}
                className="px-4 py-2 border rounded-md text-sm font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={handlePostAndPay}
                disabled={isPending}
                className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:opacity-90 disabled:opacity-50 shadow-sm"
              >
                Confirm & Pay Payroll
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
