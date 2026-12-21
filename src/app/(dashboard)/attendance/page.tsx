import { Suspense } from "react";
import { AttendanceClient } from "@/components/attendance-client";
import { createClient } from "@/lib/supabase/server";
import { RoleGate } from "@/components/role-gate";
import { ROUTE_ACCESS } from "@/lib/auth/roles";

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
    .select("id, full_name, role, department, class_level")
    .eq("school_id", profile.school_id)
    .eq("status", "active")).data as Array<{ id: string; full_name?: string; role?: string; department?: string; class_level?: string }> : [];

  const todayEAT = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Kampala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const staffAttendance = (profile?.school_id ? (await supabase
    .from("staff_attendance")
    .select("*")
    .eq("attendance_date", todayEAT)).data : []) as Array<{ id: string; staff_id: string; clock_in?: string; clock_out?: string; status?: string; [key: string]: unknown }>;

  // const gatePasses = profile?.school_id ? (await supabase
  //   .from("boarding_gate_passes")
  //   .select("*, students(full_name, class_name)")
  //   .eq("school_id", profile.school_id)
  //   .order("created_at", { ascending: false })
  //   .limit(50)).data || [] : [];

  return <AttendanceClient initialStudents={students || []} initialStaff={staff || []} initialStaffAttendance={staffAttendance || []} currentUserRole={profile?.role || null} />;
}

export default function AttendancePage() {
  return (
    <div className="space-y-6">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/attendance"]} /></Suspense>
      <h1 className="text-2xl font-bold">Attendance</h1>
      <Suspense fallback={<div>Loading attendance...</div>}>
        <AttendanceContent />
      </Suspense>
    </div>
  );
}


