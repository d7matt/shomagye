import { Suspense } from "react";
import { AccountantAuthGuard } from "./auth-guard";
import { getAccountantLedger } from "@/actions/accountant";
import { createClient } from "@/lib/supabase/server";
import { AccountantDashboardClient } from "@/components/accountant/accountant-dashboard-client";
import { Skeleton } from "@/components/ui/skeleton";
import type { Procurement } from "@/types/procurement";

import { RoleGate } from "@/components/role-gate";
import { ROUTE_ACCESS } from "@/lib/auth/roles";
interface PageProps {
  searchParams: Promise<{ term?: string }>;
}

async function AccountantContent({ searchParams }: PageProps) {
  const params = await searchParams;
  const data = await getAccountantLedger(params.term);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("school_id, role").eq("id", user?.id || "").single();
  const typedProfile = profile as { school_id?: string; role?: string } | null;
  const schoolId = typedProfile?.school_id;
  const userRole = typedProfile?.role || "";

  let procurements: Procurement[] = [];
  if (schoolId) {
    const { data: procs } = await supabase
      .from("procurements")
      .select("*, items:procurement_items(*)")
      .eq("school_id", schoolId)
      .order("created_at", { ascending: false });
    procurements = (procs as unknown) as Procurement[];
  }

  return (
    <>
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/accountant"]} /></Suspense>
      <AccountantDashboardClient
      availableTerms={data.availableTerms}
      initialTerm={data.currentTerm}
      kpis={data.kpis}
      pl={data.pl}
      combinedEntries={data.combinedEntries}
      procurements={procurements}
      userRole={userRole}
    />
    </>
  );
}

export default function AccountantPage({ searchParams }: PageProps) {
  return (
    <div className="space-y-6">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/accountant"]} /></Suspense>
      <Suspense fallback={
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)}
          </div>
          <Skeleton className="h-96" />
        </div>
      }>
        <AccountantAuthGuard />
        <AccountantContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}



