import { Suspense } from "react";
import { getPaymentsOverviewData } from "@/actions/payments";
import { connection } from "next/server";
import { BursarPaymentsClient } from "@/components/bursar-payments-client";

async function BursarPaymentsOverviewServer() {
  await connection();
  const data = await getPaymentsOverviewData();
  return <BursarPaymentsClient initialData={data} />;
}

export default function BursarPaymentsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-muted-foreground">Loading payments &amp; reconciliation...</div>}>
      <BursarPaymentsOverviewServer />
    </Suspense>
  );
}
