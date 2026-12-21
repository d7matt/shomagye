import { getPaymentsOverviewData } from "@/actions/payments";
import { Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { connection } from "next/server";
import { formatUGX } from "@/lib/formatters";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardPendingApprovalsBanner } from "@/components/dashboard-pending-approvals-banner";
import { createClient } from "@/lib/supabase/server";
import { CampusPulseSection } from "@/components/campus-pulse-section";
import type { Procurement } from "@/types/procurement";
import { RoleGate } from "@/components/role-gate";
import { ROUTE_ACCESS } from "@/lib/auth/roles";

async function DashboardOverview() {
  await connection();
  const [data, supabase] = await Promise.all([getPaymentsOverviewData(), createClient()]);
  
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("school_id, role").eq("id", user?.id || "").single();
  const typedProfile = profile as { school_id?: string; role?: string } | null;
  const schoolId = typedProfile?.school_id;
  const userRole = typedProfile?.role || "";

  let pendingProcs: Procurement[] = [];
  if (schoolId) {
    const { data: procs } = await supabase.from("procurements").select("*").eq("school_id", schoolId).eq("status", "pending_approval");
    pendingProcs = (procs as unknown) as Procurement[];
  }

  if (data.error) {
    return (
      <div className="text-destructive p-4 border border-destructive rounded-md bg-destructive/5">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/dashboard"]} /></Suspense>
        {data.error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/dashboard"]} /></Suspense>
      <DashboardPendingApprovalsBanner initialProcurements={pendingProcs} userRole={userRole} />
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      <Card className="min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground truncate">Total Collected</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold truncate">{formatUGX(data.totalCollected)}</p>
        </CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground truncate">Pending Reconciliation</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold truncate">{data.unmatchedSchoolPayCount + data.unmatchedMoMoCount}</p>
        </CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground truncate">SchoolPay vs MoMo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1 text-sm">
          <p className="flex justify-between truncate"><span>SchoolPay:</span> <span className="font-medium">{formatUGX(data.channelTotals.schoolpay)}</span></p>
          <p className="flex justify-between truncate"><span>MoMo:</span> <span className="font-medium">{formatUGX(data.channelTotals.momo_pay)}</span></p>
        </CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground truncate">Fee Compliance</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-lg font-medium truncate">{formatUGX(data.openInvoicesBalance)} <span className="text-muted-foreground text-sm font-normal">outstanding</span></p>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/dashboard"]} /></Suspense>
      {[...Array(4)].map((_, i) => (
        <Card key={i}>
          <CardHeader className="pb-2"><Skeleton className="h-4 w-1/2" /></CardHeader>
          <CardContent><Skeleton className="h-8 w-3/4" /></CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/dashboard"]} /></Suspense>
      <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardOverview />
      </Suspense>
      <CampusPulseSection />
    </div>
  );
}


