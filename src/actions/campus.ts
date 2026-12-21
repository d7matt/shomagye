"use server";

import { createClient } from "@/lib/supabase/server";
import { isAfterCutoff } from "@/lib/campus-time";
import { revalidatePath } from "next/cache";

async function getRole(): Promise<string | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();
  return (profile?.role as string) || null;
}

async function logAudit(action: string, entity_id: string, details: Record<string, unknown>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  await supabase.from("audit_logs").insert({
    action,
    entity_id,
    details,
    user_id: user?.id,
    created_at: new Date().toISOString(),
  });
}

export async function upsertStaffMember(formData: FormData) {
  const role = (await getRole())?.toLowerCase() || "";
  if (!role || !['director', 'headteacher', 'dos'].includes(role)) {
    return { error: "Unauthorized" };
  }

  const staffId = formData.get("id") as string;
  const data = JSON.parse(formData.get("data") as string);
  const dutiesStr = formData.get("duties") as string;
  delete data.type;

  if (role === 'dos') {
    delete data.salary;
    delete data.assignment;
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: profile } = await supabase.from("profiles").select("school_id").eq("id", user.id).single();
  if (!profile?.school_id) {
    return { error: "User school_id not found" };
  }

  const { data: staffData, error } = await supabase.from("staff_members").upsert({ 
    ...(staffId ? { id: staffId } : {}), 
    ...data, 
    school_id: profile.school_id 
  }).select("id, role").single();

  if (error) return { error: error.message };
  const sid = staffData.id as string;

  if (dutiesStr !== undefined) {
      await supabase.from("staff_duties").delete().eq("staff_id", sid);
      const duties = dutiesStr.split(',').map(d => d.trim()).filter(Boolean);
      if (duties.length > 0) {
        await supabase.from("staff_duties").insert(duties.map(d => ({ staff_id: sid, duty: d })));
      }
  }

  await logAudit("upsert_staff", sid, data as Record<string, unknown>);
  revalidatePath("/staff");
  return { success: true };
}

export async function toggleDutyAssignment(staffId: string, duty: string) {
  const role = await getRole();
  if (!role || !['director', 'headteacher', 'super_admin'].includes(role)) {
    return { error: "Unauthorized" };
  }

  const supabase = await createClient();
  const { data } = await supabase
    .from("staff_duties")
    .select("*")
    .eq("staff_id", staffId)
    .eq("duty", duty)
    .single();

  if (data) {
    const dutyRecord = data as { id: string };
    await supabase.from("staff_duties").delete().eq("id", dutyRecord.id);
    await logAudit("revoke_duty", staffId, { duty });
  } else {
    await supabase.from("staff_duties").insert({ staff_id: staffId, duty });
    await logAudit("grant_duty", staffId, { duty });
  }

  revalidatePath("/staff");
  return { success: true };
}

export async function saveStudentAttendanceBatch(attendance: Record<string, unknown>[]) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };
  const { data: profile } = await supabase.from("profiles").select("school_id, role").eq("id", user.id).single();
  if (!profile) return { error: "Unauthorized" };

  const role = (profile && typeof profile.role === 'string' ? profile.role : "").toLowerCase();
  const todayEAT = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Kampala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  for (const a of attendance) {
    const record = a as Record<string, unknown>;
    const recordDate = (record.date || record.attendance_date) as string;
    if (recordDate && recordDate > todayEAT) {
      return { error: "Cannot record attendance for a future date." };
    }
    if (recordDate && recordDate < todayEAT && !['director', 'super_admin'].includes(role)) {
      return { error: "Only the Director can modify prior-date attendance." };
    }
  }

  const processed = attendance.map((a) => {
    const record = a as Record<string, unknown>;
    const { date, ...rest } = record;
    return { 
      student_id: rest.student_id,
      status: rest.status,
      attendance_date: date || rest.attendance_date,
      school_id: profile.school_id,
      recorded_by: user.id
    };
  });
  const { error } = await supabase.from("student_attendance").upsert(processed, { ignoreDuplicates: true });
  if (error) return { error: error.message };
  
  await logAudit("batch_attendance", "bulk", { count: attendance.length });
  revalidatePath("/attendance");
  return { success: true };
}

export async function amendStudentAttendance(attendanceId: string, data: Record<string, unknown>, reason: string) {
  const role = await getRole();
  if (!role || !['director', 'super_admin'].includes(role)) return { error: "Unauthorized" };
  if (!reason || reason.length < 5) return { error: "A valid reason is required for amendments" };

  const supabase = await createClient();
  // Using RPC for controlled amendment
  const { error } = await supabase.rpc("amend_student_attendance", {
    p_attendance_id: attendanceId,
    p_status: data.status ?? null,
    p_remarks: data.remarks ?? null,
    p_reason: reason.trim()
  });
  
  if (error) return { error: error.message };

  await logAudit("amend_attendance", attendanceId, { data, reason });
  revalidatePath("/attendance");
  return { success: true };
}

export async function clockStaffAttendance(staffId: string, status: string = 'present') {
  const now = new Date();
  const isLate = isAfterCutoff(now);
  const effectiveStatus = isLate && status === 'present' ? 'late' : status;
  const notes = isLate ? 'Arrived after 07:30 EAT' : null;
  const todayEAT = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Kampala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  
  const supabase = await createClient();
  
  // Check if already clocked in today
  const { data: existing } = await supabase
    .from("staff_attendance")
    .select("id, clock_in_time, clock_out_time")
    .eq("staff_id", staffId)
    .eq("attendance_date", todayEAT)
    .single();

  const currentTime = new Date().toLocaleTimeString('en-GB', { hour12: false });
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user?.id ? await supabase.from("profiles").select("school_id").eq("id", user.id).single() : { data: null };

  if (existing) {
    const record = existing as { id: string; clock_in_time?: string; clock_out_time?: string };
    if (!record.clock_out_time) {
      // Clock out
      const { error } = await supabase
        .from("staff_attendance")
        .update({ clock_out_time: currentTime, status: effectiveStatus, ...(notes ? { notes } : {}) })
        .eq("id", record.id);
      if (error) return { error: error.message };
      await logAudit("clock_out", staffId, { status: effectiveStatus });
    } else {
      // Already clocked out, update or re-clock in
      const { error } = await supabase
        .from("staff_attendance")
        .update({ clock_in_time: currentTime, clock_out_time: null, status: effectiveStatus, ...(notes ? { notes } : {}) })
        .eq("id", record.id);
      if (error) return { error: error.message };
      await logAudit("clock_in_update", staffId, { status: effectiveStatus, isLate });
    }
  } else {
    const { error } = await supabase.from("staff_attendance").insert({
      school_id: profile?.school_id,
      staff_id: staffId,
      attendance_date: todayEAT,
      clock_in_time: currentTime,
      status: effectiveStatus,
      ...(notes ? { notes } : {}),
      recorded_by: user?.id
    });
    if (error) return { error: error.message };
    await logAudit("clock_in", staffId, { isLate, status: effectiveStatus });
  }

  revalidatePath("/attendance");
  return { success: true };
}

export async function issueGatePass(data: Record<string, unknown>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user ? await supabase.from("profiles").select("school_id, full_name, email, role").eq("id", user.id).single() : { data: null };

  const approverName = profile?.full_name || profile?.email || profile?.role || user?.email || user?.id || "Admin";

  const payload = {
    student_id: data.student_id,
    reason: data.reason,
    picked_by_name: (data.picked_by_name as string)?.trim() || '',
    picked_by_phone: data.picked_by_phone as string | undefined,
    expected_return: data.expected_return as string | undefined,
    approved_by: approverName,
    issued_by_user_id: user?.id,
    issued_by_name: approverName,
    ...(profile?.school_id ? { school_id: profile.school_id } : {})
  };

  const { error } = await supabase.from("boarding_gate_passes").insert(payload);
  if (error) return { error: error.message };
  
  await logAudit("issue_gate_pass", "new", payload);
  revalidatePath("/attendance");
  return { success: true };
}

export async function updateStaffRole(staffId: string, newRole: string) {
  const role = (await getRole())?.toLowerCase() || "";
  if (!role || !['director', 'headteacher'].includes(role)) {
    return { error: "Unauthorized" };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Unauthorized" };

  const { data: profile } = await supabase.from("profiles").select("school_id").eq("id", user.id).single();
  if (!profile?.school_id) return { error: "School ID not found" };

  const { data, error } = await supabase
    .from("staff_members")
    .update({ role: newRole })
    .eq("id", staffId)
    .eq("school_id", profile.school_id)
    .select()
    .single();

  if (error) return { error: error.message };
  if (!data) return { error: "Staff member not found" };

  await logAudit("update_staff_role", staffId, { role: newRole });
  revalidatePath("/staff");
  return { success: true };
}

