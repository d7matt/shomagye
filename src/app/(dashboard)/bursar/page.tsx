import { Suspense } from "react";
import { connection } from "next/server";
import { getPaymentsOverviewData } from "@/actions/payments";
import { BursarPaymentsClient } from "@/components/bursar-payments-client";
import { Skeleton } from "@/components/ui/skeleton";

async function BursarContent() {
  await connection();
  const data = await getPaymentsOverviewData();

  return <BursarPaymentsClient initialData={data} />;
}

export default function BursarPage() {
  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold tracking-tight">Bursar Portal</h1>
      <p className="text-muted-foreground">Bursar overview and payment management.</p>
      <Suspense fallback={
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[1,2,3,4].map((i) => <Skeleton key={i} className="h-24" />)}
            </div>
            <Skeleton className="h-64" />
        </div>
      }>
         <BursarContent />
      </Suspense>
    </div>
  );
}
