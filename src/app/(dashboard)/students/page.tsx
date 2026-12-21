import { Suspense } from "react";
import { connection } from "next/server";
import { StudentsClient } from "@/components/students-client";
import { createClient } from "@/lib/supabase/server";
import { Skeleton } from "@/components/ui/skeleton";

import { RoleGate } from "@/components/role-gate";
import { ROUTE_ACCESS } from "@/lib/auth/roles";
async function StudentsContent() {
  await connection();
  const supabase = await createClient();
  
  const { data: students } = await supabase
    .from("students")
    .select("id, admission_number, lin, schoolpay_code, full_name, gender, residency, is_active, class_name, stream, guardian_name, guardian_phone, created_at") as { data: Array<{ id: string; admission_number: string; lin: string | null; schoolpay_code: string | null; full_name: string; gender: string | null; residency: string; is_active: boolean; class_name: string | null; stream: string | null; guardian_name: string | null; guardian_phone: string | null; created_at: string }> | null };

  const total = students?.length || 0;
  const day = students?.filter(s => s.residency === 'day').length || 0;
  const boarding = students?.filter(s => s.residency === 'boarding').length || 0;
  
  return (
    <>
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/students"]} /></Suspense>
      <StudentsClient 
      initialStudents={students || []} 
      kpis={{ total, day, boarding }}
    />
    </>
  );
}

export default function StudentsPage() {
  return (
    <div className="space-y-6 p-6">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/students"]} /></Suspense>
      <h1 className="text-3xl font-bold tracking-tight">Students</h1>
      <Suspense fallback={
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {[1,2,3,4].map((i) => <Skeleton key={i} className="h-24" />)}
            </div>
            <Skeleton className="h-64" />
        </div>
      }>
        <StudentsContent />
      </Suspense>
    </div>
  );
}



