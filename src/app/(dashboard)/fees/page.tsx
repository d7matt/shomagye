import { Suspense } from "react";
import { connection } from "next/server";
import FeeManagementClient from "@/components/fee-management-client";
import InvoiceListClient from "@/components/invoice-list-client";
import { FeesKpiStrip } from "@/components/fees-kpi-strip";
import { getFeeStructures, getFeeInvoices } from "@/actions/fees";
import { getStudents } from "@/actions/students";
import { Skeleton } from "@/components/ui/skeleton";
import { RoleGate } from "@/components/role-gate";
import { ROUTE_ACCESS } from "@/lib/auth/roles";

async function FeesContent() {
  await connection();
  const [feeStructures, invoices, students] = await Promise.all([
    getFeeStructures(),
    getFeeInvoices({}),
    getStudents(),
  ]);

  const activeStructures = feeStructures.filter((fs) => fs.is_active).length;
  const totalBilled = invoices.reduce((acc, inv) => acc + inv.amount_ugx, 0);
  const outstandingBalance = invoices.reduce((acc, inv) => acc + inv.balance_ugx, 0);

  return (
    <div className="space-y-6">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/fees"]} /></Suspense>
      <FeesKpiStrip
        totalStructures={feeStructures.length}
        activeStructures={activeStructures}
        totalBilled={totalBilled}
        outstandingBalance={outstandingBalance}
      />
      <FeeManagementClient feeStructures={feeStructures} students={students} />
      <InvoiceListClient invoices={invoices} />
    </div>
  );
}

export default function FeesPage() {
  return (
    <div className="space-y-6 p-6">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/fees"]} /></Suspense>
      <h1 className="text-3xl font-bold tracking-tight">Fees Management</h1>
      <Suspense fallback={
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[1,2,3,4].map((i) => <Skeleton key={i} className="h-24" />)}
            </div>
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
        </div>
      }>
        <FeesContent />
      </Suspense>
    </div>
  );
}


