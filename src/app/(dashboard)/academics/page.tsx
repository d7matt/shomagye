import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AcademicsClient } from "@/components/academics-client";
import { Skeleton } from "@/components/ui/skeleton";

import { RoleGate } from "@/components/role-gate";
import { ROUTE_ACCESS } from "@/lib/auth/roles";
async function AcademicsContent() {
  await connection();
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("school_id, schools(name)").eq("id", user.id).single()
    : { data: null };

  const schoolName =
    (profile?.schools as unknown as { name?: string } | null)?.name || "Shomagye Partner School";

  const [{ data: students }, { data: subjects }, { data: assessments }, { data: invoices }, { data: settings }] =
    await Promise.all([
      supabase
        .from("students")
        .select("id, admission_number, full_name, class_name, stream, residency")
        .eq("is_active", true)
        .order("full_name"),
      supabase.from("school_subjects").select("id, code, name, level, is_compulsory").order("name"),
      supabase.from("academic_assessments").select("*"),
      supabase.from("fee_invoices").select("student_id, term_label, amount_ugx, discount_ugx, amount_paid_ugx, balance_ugx"),
      supabase.from("school_academic_settings").select("*").maybeSingle(),
    ]);

  const typedSettings = (settings as {
    min_fee_clearance_pct: number;
    lock_unpaid_report_cards: boolean;
    next_term_begins: string | null;
    headteacher_name: string | null;
  } | null) || {
    min_fee_clearance_pct: 75,
    lock_unpaid_report_cards: true,
    next_term_begins: null,
    headteacher_name: null,
  };

  return (
    <>
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/academics"]} /></Suspense>
      <AcademicsClient
      schoolName={schoolName}
      students={(students as never[]) || []}
      subjects={(subjects as never[]) || []}
      assessments={(assessments as never[]) || []}
      invoices={(invoices as never[]) || []}
      settings={typedSettings}
    />
    </>
  );
}

export default function AcademicsPage() {
  return (
    <div className="space-y-6 p-6">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/academics"]} /></Suspense>
      <div className="print:hidden">
        <h1 className="text-3xl font-bold tracking-tight">Academics & Report Cards</h1>
        <p className="text-sm text-muted-foreground">
          Primary UNEB (D1–F9), Lower Secondary CBC (1.0–3.0 AOIs), UACE & Fee-Locked Batch Report Cards
        </p>
      </div>
      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-24" />
              ))}
            </div>
            <Skeleton className="h-80" />
          </div>
        }
      >
        <AcademicsContent />
      </Suspense>
    </div>
  );
}



