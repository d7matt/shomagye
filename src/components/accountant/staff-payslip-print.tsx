import { calculateUgandaPayroll } from "@/lib/uganda-payroll";
import type { PayrollRunRecord } from "@/types/payroll";

interface StaffMember {
  id: string;
  full_name: string;
  staff_no?: string;
  role?: string;
  basic_salary?: number;
}

interface StaffPayslipPrintProps {
  run: PayrollRunRecord;
  staffMembers: StaffMember[];
  schoolName?: string;
}

export function StaffPayslipPrint({
  run,
  staffMembers,
  schoolName = "School Payroll Payslip",
}: StaffPayslipPrintProps) {
  const staffMap = new Map(staffMembers.map((s) => [s.id, s]));

  return (
    <div className="space-y-8 print:space-y-4">
      <div className="flex justify-between items-center print:hidden mb-4">
        <h2 className="text-xl font-bold">Staff Payslips ({run.month_label} - {run.term})</h2>
        <button
          onClick={() => window.print()}
          className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:opacity-90 transition shadow-sm flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Print All Payslips
        </button>
      </div>

      {(run.items || []).map((item, index) => {
        const staff = staffMap.get(item.staff_id);
        const calc = calculateUgandaPayroll(item.basic_salary, item.allowances);

        return (
          <div
            key={item.id || item.staff_id}
            className={`border rounded-xl p-6 bg-card text-card-foreground shadow-sm page-break-after print:border-black print:shadow-none print:p-4 print:text-black ${
              index > 0 ? "print:page-break-before" : ""
            }`}
          >
            {/* Header */}
            <div className="flex justify-between items-start border-b pb-4 mb-4">
              <div>
                <h3 className="text-lg font-bold tracking-tight">{schoolName}</h3>
                <p className="text-sm text-muted-foreground print:text-zinc-600">Official Statutory Payslip</p>
              </div>
              <div className="text-right">
                <span className="inline-block px-2.5 py-1 text-xs font-semibold rounded-full bg-primary/10 text-primary print:bg-zinc-200 print:text-black uppercase tracking-wider">
                  {run.status}
                </span>
                <p className="text-sm font-medium mt-1">{run.month_label} ({run.term})</p>
              </div>
            </div>

            {/* Staff Details */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-muted/50 print:bg-zinc-100 p-4 rounded-lg text-sm mb-6">
              <div>
                <p className="text-xs text-muted-foreground print:text-zinc-600">Staff Name</p>
                <p className="font-semibold">{staff?.full_name || "Unknown Staff"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground print:text-zinc-600">Staff ID / No.</p>
                <p className="font-medium">{staff?.staff_no || staff?.id?.slice(0, 8) || "N/A"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground print:text-zinc-600">Role / Designation</p>
                <p className="font-medium capitalize">{staff?.role || "Staff"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground print:text-zinc-600">Payment Method</p>
                <p className="font-medium uppercase">{run.payment_method || "N/A"}</p>
              </div>
            </div>

            {/* Earnings and Deductions Table */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Earnings */}
              <div className="border rounded-lg p-4 space-y-3">
                <h4 className="font-semibold text-sm border-b pb-2 text-primary print:text-black">Earnings</h4>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground print:text-zinc-700">Basic Salary</span>
                  <span className="font-medium">UGX {Number(item.basic_salary).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground print:text-zinc-700">Allowances</span>
                  <span className="font-medium">UGX {Number(item.allowances).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm font-bold border-t pt-2">
                  <span>Gross Pay</span>
                  <span>UGX {calc.grossPay.toLocaleString()}</span>
                </div>
              </div>

              {/* Deductions & Employer Contributions */}
              <div className="border rounded-lg p-4 space-y-3">
                <h4 className="font-semibold text-sm border-b pb-2 text-destructive print:text-black">Statutory Deductions & Contributions</h4>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground print:text-zinc-700">NSSF Employee (5%)</span>
                  <span className="font-medium">UGX {calc.nssfEmployee.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground print:text-zinc-700">PAYE Tax</span>
                  <span className="font-medium">UGX {calc.payeTax.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm text-muted-foreground print:text-zinc-600 border-t pt-1">
                  <span>Employer NSSF (10%)*</span>
                  <span>UGX {calc.nssfEmployer.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Net Pay Box */}
            <div className="bg-primary/5 print:bg-zinc-200 border border-primary/20 print:border-black rounded-lg p-4 flex justify-between items-center">
              <div>
                <p className="text-xs text-muted-foreground print:text-zinc-700 font-medium">Net Take-Home Pay</p>
                <p className="text-2xl font-extrabold text-primary print:text-black">UGX {calc.netPay.toLocaleString()}</p>
              </div>
              <div className="text-right text-xs text-muted-foreground print:text-zinc-700">
                <p>*Employer 10% NSSF is paid directly</p>
                <p>by the school, not deducted from staff.</p>
              </div>
            </div>

            {/* Footer signatures */}
            <div className="mt-8 pt-6 border-t grid grid-cols-2 gap-8 text-xs text-muted-foreground print:text-zinc-600">
              <div>
                <p className="border-b pb-8 mb-1 border-dashed border-zinc-400">&nbsp;</p>
                <p>Employer / Accountant Signature</p>
              </div>
              <div className="text-right">
                <p className="border-b pb-8 mb-1 border-dashed border-zinc-400">&nbsp;</p>
                <p>Employee Signature</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
