// src/components/staff-client.tsx
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toggleDutyAssignment, updateUserRole, upsertStaffMember } from "@/actions/campus";
import { Badge } from "@/components/ui/badge";

interface StaffMember {
  id: string;
  full_name: string;
  basic_salary?: number;
  role?: string;
}

interface StaffDuty {
  id: string;
  staff_id: string;
  duty: string;
}

interface StaffData {
  staff: StaffMember[];
  duties: StaffDuty[];
  currentUserRole?: string;
}

export function StaffClient() {
  const [data, setData] = useState<StaffData | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newStaff, setNewStaff] = useState({ full_name: '', role: 'Staff', phone: '', salary: 0 });

  const addStaff = async () => {
    const formData = new FormData();
    formData.append("data", JSON.stringify(newStaff));
    const res = (await upsertStaffMember(formData)) as { error?: string };
    if (res?.error) alert("Error: " + res.error);
    else {
      setIsAdding(false);
      alert("Staff added!");
      window.location.reload();
    }
  };

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      const [staff, duties, profile] = await Promise.all([
        supabase.from("staff_members").select("*"),
        supabase.from("staff_duties").select("*"),
        user ? supabase.from("profiles").select("role, school_id").eq("id", user.id).single() : { data: null }
      ]);

      setData({
        staff: (staff.data as unknown as StaffMember[]) || [],
        duties: (duties.data as unknown as StaffDuty[]) || [],
        currentUserRole: (profile.data as { role?: string })?.role,
      });
    }
    loadData();
  }, []);

  if (!data) return <div>Loading...</div>;

  const canManage = ['director', 'headteacher'].includes((data.currentUserRole || '').toLowerCase());

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Staff Members</h2>
        {canManage && <Button size="sm" onClick={() => setIsAdding(!isAdding)}>{isAdding ? 'Cancel' : '+ Add Staff'}</Button>}
      </div>

      {isAdding && (
        <div className="bg-muted p-4 rounded-lg grid grid-cols-2 gap-4">
          <Input placeholder="Full Name" onChange={(e) => setNewStaff({...newStaff, full_name: e.target.value})} />
          <Input placeholder="Salary" type="number" onChange={(e) => setNewStaff({...newStaff, salary: Number(e.target.value)})} />
          <Button onClick={addStaff} className="col-span-2">Submit</Button>
        </div>
      )}

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Duties</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.staff.length === 0 ? (
            <TableRow><TableCell colSpan={4} className="text-center italic">No staff found.</TableCell></TableRow>
          ) : (
            data.staff.map((s) => (
              <TableRow key={s.id}>
                <TableCell>{s.full_name}</TableCell>
                <TableCell>
                  {canManage ? (
                    <select 
                      defaultValue={s.role || 'Staff'} 
                      onChange={(e) => updateUserRole(s.id, e.target.value)}
                      className="bg-transparent border rounded p-1 text-xs"
                    >
                      {['Director', 'Headteacher', 'Staff', 'DOS'].map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  ) : (
                    <Badge variant="outline">{s.role || 'Staff'}</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    {["gate_pass_issuer", "roll_call_lead"].map((duty) => (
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
