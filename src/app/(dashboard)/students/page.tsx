import { Suspense } from "react";
import { connection } from "next/server";
import { StudentsClient } from "@/components/students-client";
import { createClient } from "@/lib/supabase/server";
import { Skeleton } from "@/components/ui/skeleton";

async function StudentsContent() {
  await connection();
  const supabase = await createClient();
  
  const { data: students } = await supabase
    .from("students")
    .select("id, residency, is_active, full_name, admission_number") as { data: Array<{ id: string; residency: string; is_active: boolean; full_name: string; admission_number: string }> | null };

  const total = students?.length || 0;
  const day = students?.filter(s => s.residency === 'day').length || 0;
  const boarding = students?.filter(s => s.residency === 'boarding').length || 0;
  
  return (
    <StudentsClient 
      initialStudents={students || []} 
      kpis={{ total, day, boarding }}
    />
  );
}

export default function StudentsPage() {
  return (
    <div className="space-y-6 p-6">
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
