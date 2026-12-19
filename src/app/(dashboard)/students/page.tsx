import { Suspense } from "react";
import { StudentsClient } from "@/components/students-client";
import { createClient } from "@/lib/supabase/server";

export default async function StudentsPage() {
  const supabase = await createClient();
  
  const { data: students } = await supabase
    .from("students")
    .select("id, residency, is_active, full_name, admission_number") as { data: Array<{ id: string; residency: string; is_active: boolean; full_name: string; admission_number: string }> | null };

  const total = students?.length || 0;
  const day = students?.filter(s => s.residency === 'day').length || 0;
  const boarding = students?.filter(s => s.residency === 'boarding').length || 0;
  
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Students</h1>
      <Suspense fallback={<div>Loading...</div>}>
        <StudentsClient 
          initialStudents={students || []} 
          kpis={{ total, day, boarding }}
        />
      </Suspense>
    </div>
  );
}
