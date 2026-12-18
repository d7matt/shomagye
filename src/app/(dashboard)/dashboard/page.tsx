import { getPaymentsOverviewData } from "@/actions/payments";
import { Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function DashboardOverview() {
  const data = await getPaymentsOverviewData();

  if (data.error) {
    return (
      <div className="text-destructive p-4 border border-destructive rounded-md">
        {data.error}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader>
          <CardTitle>Total Collected</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{data.totalCollected.toLocaleString()} UGX</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Pending Reconciliation</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{data.unmatchedSchoolPayCount + data.unmatchedMoMoCount}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>SchoolPay vs MoMo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          <p>SchoolPay: {data.channelTotals.schoolpay.toLocaleString()} UGX</p>
          <p>MoMo: {data.channelTotals.momo_pay.toLocaleString()} UGX</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Fee Compliance</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Open Invoices: {data.openInvoicesBalance.toLocaleString()} UGX</p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-6 p-6">
      <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
      <Suspense fallback={<div className="p-4 text-muted-foreground">Loading dashboard...</div>}>
        <DashboardOverview />
      </Suspense>
    </div>
  );
}
