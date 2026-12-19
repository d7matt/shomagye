import { Suspense } from "react";
import { AttendanceClient } from "@/components/attendance-client";
import { createClient } from "@/lib/supabase/server";

async function AttendanceContent() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("school_id, role").eq("id", user?.id || "").single() as { data: { school_id?: string | null; role?: string | null } | null };
  
  const students = profile?.school_id ? (await supabase
    .from("students")
    .select("id, full_name, class_name, admission_number")
    .eq("school_id", profile.school_id)
    .eq("is_active", true)).data as Array<{ id: string; full_name?: string; class_name?: string | null; admission_number?: string }> : [];

  const staff = profile?.school_id ? (await supabase
    .from("staff_members")
    .select("id, full_name")
    .eq("school_id", profile.school_id)
    .eq("status", "active")).data as Array<{ id: string; full_name?: string }> : [];

  const gatePasses = profile?.school_id ? (await supabase
    .from("boarding_gate_passes")
    .select("*, students(full_name, class_name)")
    .eq("school_id", profile.school_id)
    .order("created_at", { ascending: false })
    .limit(50)).data || [] : [];

  return <AttendanceClient initialStudents={students || []} initialStaff={staff || []} initialGatePasses={gatePasses} currentUserRole={profile?.role || null} />;
}

export default function AttendancePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Attendance</h1>
      <Suspense fallback={<div>Loading attendance...</div>}>
        <AttendanceContent />
      </Suspense>
    </div>
  );
}
