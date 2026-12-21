import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { InventoryClient } from "@/components/inventory-client";
import { Skeleton } from "@/components/ui/skeleton";

import { RoleGate } from "@/components/role-gate";
import { ROUTE_ACCESS } from "@/lib/auth/roles";
async function InventoryContent() {
  await connection();
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from("profiles").select("school_id, schools(name)").eq("id", user.id).single()
    : { data: null };

  const schoolName =
    (profile?.schools as unknown as { name?: string } | null)?.name || "Shomagye Partner School";

  const [{ data: items }, { data: movements }, { data: students }, { data: tokenRows }] = await Promise.all([
    supabase.from("store_items").select("*").order("name"),
    supabase.from("store_movements").select("*").order("created_at", { ascending: false }).limit(20),
    supabase
      .from("students")
      .select("id, admission_number, full_name, class_name, guardian_name, guardian_phone")
      .eq("is_active", true)
      .order("full_name"),
    supabase.from("parent_portal_tokens").select("student_id, token").eq("is_active", true),
  ]);

  const tokenMap = new Map(
    (tokenRows || []).map((t: Record<string, unknown>) => [String(t.student_id), String(t.token)])
  );

  const mergedStudents = (students || []).map((s: Record<string, unknown>) => ({
    id: String(s.id),
    admission_number: String(s.admission_number),
    full_name: String(s.full_name),
    class_name: (s.class_name as string) || null,
    guardian_name: (s.guardian_name as string) || null,
    guardian_phone: (s.guardian_phone as string) || null,
    token: tokenMap.get(String(s.id)),
  }));

  return (
    <>
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/inventory"]} /></Suspense>
      <InventoryClient
      schoolName={schoolName}
      items={(items as never[]) || []}
      movements={(movements as never[]) || []}
      students={mergedStudents}
    />
    </>
  );
}

export default function InventoryPage() {
  return (
    <div className="space-y-6 p-6">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/inventory"]} /></Suspense>
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Store Inventory & Parent Portal</h1>
        <p className="text-sm text-muted-foreground">
          Track Kitchen, Stationery & Uniform stock and generate zero-download Parent Magic Links
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-80" />}>
        <InventoryContent />
      </Suspense>
    </div>
  );
}



