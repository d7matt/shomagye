"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface StaffData {
  staff: Record<string, unknown>[] | null;
  duties: Record<string, unknown>[] | null;
  attendance: Record<string, unknown>[] | null;
  logs: Record<string, unknown>[] | null;
}

export function StaffClient() {
  const [data, setData] = useState<StaffData | null>(null);

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();
      const today = new Date().toISOString().split('T')[0];
      
      const [staff, duties, attendance, logs] = await Promise.all([
        supabase.from("staff_directory_safe").select("*"),
        supabase.from("staff_duties").select("*, staff:staff_id(*)"),
        supabase.from("staff_attendance").select("*").eq("date", today),
        supabase.from("audit_logs").select("*").limit(10).order("created_at", { ascending: false }),
      ]);

      setData({
        staff: staff.data,
        duties: duties.data,
        attendance: attendance.data,
        logs: logs.data,
      });
    }
    loadData();
  }, []);

  if (!data) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Staff Directory</h2>
        <pre className="text-xs">{JSON.stringify(data.staff, null, 2)}</pre>
      </div>
      <div>
        <h2 className="text-lg font-semibold">Active Duties</h2>
        <pre className="text-xs">{JSON.stringify(data.duties, null, 2)}</pre>
      </div>
      <div>
        <h2 className="text-lg font-semibold">Today&apos;s Attendance</h2>
        <pre className="text-xs">{JSON.stringify(data.attendance, null, 2)}</pre>
      </div>
      <div>
        <h2 className="text-lg font-semibold">Recent Logs</h2>
        <pre className="text-xs">{JSON.stringify(data.logs, null, 2)}</pre>
      </div>
    </div>
  );
}
