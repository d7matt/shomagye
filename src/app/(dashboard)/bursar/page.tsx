import { Suspense } from "react";
import { getPaymentsOverviewData } from "@/actions/payments";
import { BursarPaymentsClient } from "@/components/bursar-payments-client";

export default async function BursarPage() {
  const data = await getPaymentsOverviewData();

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold tracking-tight">Bursar Portal</h1>
      <p className="text-muted-foreground">Bursar overview and payment management.</p>
      <Suspense fallback={<div>Loading...</div>}>
         <BursarPaymentsClient initialData={data} />
      </Suspense>
    </div>
  );
}
