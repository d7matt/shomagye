"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toggleDutyAssignment } from "@/actions/campus";

interface StaffMember {
  id: string;
  full_name: string;
  basic_salary?: number;
}

interface StaffDuty {
  id: string;
  staff_id: string;
  duty: string;
}

interface AuditLog {
  id: string;
  action: string;
  created_at: string;
}

interface StaffData {
  staff: StaffMember[];
  duties: StaffDuty[];
  logs: AuditLog[];
}

export function StaffClient() {
  const [data, setData] = useState<StaffData | null>(null);

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();
      const [staff, duties, logs] = await Promise.all([
        supabase.from("staff_members").select("*"),
        supabase.from("staff_duties").select("*"),
        supabase.from("audit_logs").select("*").limit(10).order("created_at", { ascending: false }),
      ]);

      setData({
        staff: (staff.data as unknown as StaffMember[]) || [],
        duties: (duties.data as unknown as StaffDuty[]) || [],
        logs: (logs.data as unknown as AuditLog[]) || [],
      });
    }
    loadData();
  }, []);

  if (!data) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-sm">Total Staff</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{data.staff.length}</p></CardContent>
        </Card>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Salary</TableHead>
            <TableHead>Duties</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.staff.length === 0 ? (
            <TableRow><TableCell colSpan={4} className="text-center">No staff found.</TableCell></TableRow>
          ) : (
            data.staff.map((s) => (
              <TableRow key={s.id}>
                <TableCell>{s.full_name}</TableCell>
                <TableCell>{s.basic_salary ? `UGX ${s.basic_salary.toLocaleString()}` : "Restricted"}</TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {["gate_pass_issuer", "gate_pass_returner", "roll_call_lead"].map((duty) => (
                      <Button
                        key={duty}
                        size="xs"
                        variant={data.duties.find((d) => d.staff_id === s.id && d.duty === duty) ? "default" : "outline"}
                        onClick={() => toggleDutyAssignment(s.id, duty)}
                      >
                        {duty.replace(/_/g, ' ')}
                      </Button>
                    ))}
                  </div>
                </TableCell>
                <TableCell><Button variant="ghost" size="sm">Edit</Button></TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
