import { Suspense } from "react";
import { connection } from "next/server";
import FeeManagementClient from "@/components/fee-management-client";
import InvoiceListClient from "@/components/invoice-list-client";
import { getFeeStructures, getFeeInvoices } from "@/actions/fees";

async function FeesContent() {
  await connection();
  const [feeStructures, invoices] = await Promise.all([
    getFeeStructures(),
    getFeeInvoices({}),
  ]);

  return (
    <div className="space-y-6">
      <FeeManagementClient feeStructures={feeStructures} />
      <InvoiceListClient invoices={invoices} />
    </div>
  );
}

export default function FeesPage() {
  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold tracking-tight">Fees Management</h1>
      <Suspense fallback={<div>Loading fees data...</div>}>
        <FeesContent />
      </Suspense>
    </div>
  );
}
