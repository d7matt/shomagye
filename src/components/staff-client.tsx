// src/components/staff-client.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateStaffRole, upsertStaffMember } from "@/actions/campus";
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
  const router = useRouter();
  const [data, setData] = useState<StaffData | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isTeaching, setIsTeaching] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [roleSaving, setRoleSaving] = useState<string | null>(null);
  const [roleSaved, setRoleSaved] = useState<string | null>(null);
  const [localRoles, setLocalRoles] = useState<Record<string, string>>({});
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [newStaff, setNewStaff] = useState<Record<string, unknown>>({ full_name: '', role: 'Staff', phone: '', basic_salary: 0 });
  const subjects = ["Math", "English", "Science", "SST", "Physics", "Chemistry", "Biology", "Geography", "History", "Literature", "Kiswahili", "Luganda", "CRE/IRE", "Entrepreneurship", "ICT", "Agriculture", "Art & Design", "PE"];
  const nonTeachingRoles = ["Bursar", "Accountant", "School Nurse / Matron", "Librarian", "Cook / Catering", "Driver", "Security / Askari", "Cleaner / Grounds", "Secretary", "Warden"];

  const addStaff = async () => {
    const phone = newStaff.phone as string;
    const phoneRegex = /^(07\d{8}|\+256\d{9})$/;
    if (!phoneRegex.test(phone.replace(/\s+/g, ''))) {
      setPhoneError("Invalid phone. Use 07XXXXXXXX or +256XXXXXXXXX");
      return;
    }
    if (isTeaching && !newStaff.department) {
      setFeedback({type: 'error', message: "Subject (department) is required for teachers."});
      return;
    }
    setPhoneError(null);
    setLoading(true);
    setFeedback(null);
    const formData = new FormData();
    if (editingStaff?.id) {
      formData.append("id", editingStaff.id);
    }
    const salary = (newStaff.salary as number || 0);
    const staffPayload = {
      ...newStaff,
      basic_salary: salary,
      role: isTeaching ? 'teacher' : (newStaff.role || 'staff'),
      department: isTeaching ? newStaff.department : null,
      class_level: isTeaching ? newStaff.class_level : null,
      status: newStaff.status || 'active'
    };
    if ('salary' in staffPayload) delete staffPayload.salary;
    if ('duties' in staffPayload) delete staffPayload.duties;
    formData.append("data", JSON.stringify(staffPayload));
    formData.append("duties", (newStaff.duties as string) || '');
    const res = (await upsertStaffMember(formData)) as { error?: string };
    setLoading(false);
    if (res?.error) setFeedback({type: 'error', message: res.error});
    else {
      setFeedback({type: 'success', message: "Staff added/updated"});
      setIsAdding(false);
      setEditingStaff(null);
      setNewStaff({ full_name: '', role: 'Staff', phone: '', basic_salary: 0 });
      router.refresh();
      // Immediately re-fetch staff & duties to update local state instantly
      const supabase = createClient();
      const [staff, duties] = await Promise.all([
        supabase.from("staff_members").select("*"),
        supabase.from("staff_duties").select("*")
      ]);
      setData(prev => prev ? {
        ...prev,
        staff: (staff.data as unknown as StaffMember[]) || prev.staff,
        duties: (duties.data as unknown as StaffDuty[]) || prev.duties,
      } : null);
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
        {canManage && <Button size="sm" onClick={() => {
          if (isAdding) {
            setIsAdding(false);
            setEditingStaff(null);
          } else {
            setEditingStaff(null);
            setNewStaff({ full_name: '', role: 'Staff', phone: '', basic_salary: 0 });
            setIsTeaching(true);
            setIsAdding(true);
          }
        }}>{isAdding ? 'Cancel' : '+ Add Staff'}</Button>}
      </div>

      {isAdding && (
        <div className="bg-muted p-4 rounded-lg grid grid-cols-2 gap-4">
          <Input placeholder="Full Name" value={(newStaff.full_name as string) || ''} onChange={(e) => setNewStaff({...newStaff, full_name: e.target.value})} />
          <Input placeholder="Staff No." value={(newStaff.staff_no as string) || ''} onChange={(e) => setNewStaff({...newStaff, staff_no: e.target.value})} />
          <div className="space-y-1">
            <Input placeholder="Phone" maxLength={10} value={(newStaff.phone as string) || ''} onChange={(e) => setNewStaff({...newStaff, phone: e.target.value})} />
            {phoneError && <p className="text-red-500 text-xs">{phoneError}</p>}
          </div>
          <Input placeholder="Salary (e.g. 200,000)" type="text" defaultValue={newStaff.basic_salary ? Number(newStaff.basic_salary).toLocaleString() : ''} onChange={(e) => {
              const val = e.target.value.replace(/,/g, '');
              const num = parseInt(val, 10) || 0;
              setNewStaff({...newStaff, salary: num});
              e.target.value = num.toLocaleString();
          }} />
          <div className="flex items-center gap-2">
            <Button variant={isTeaching ? "default" : "outline"} onClick={() => setIsTeaching(true)}>Teaching</Button>
            <Button variant={!isTeaching ? "default" : "outline"} onClick={() => setIsTeaching(false)}>Non-Teaching</Button>
          </div>
          {isTeaching ? (
             <>
               <select className="border p-2 rounded" value={(newStaff.department as string) || ''} onChange={(e) => setNewStaff({...newStaff, department: e.target.value})}>
                  <option value="">Select Subject...</option>
                  {subjects.map(s => <option key={s} value={s}>{s}</option>)}
               </select>
               <Input placeholder="Class Level (e.g. S.1)" value={(newStaff.class_level as string) || ''} onChange={(e) => setNewStaff({...newStaff, class_level: e.target.value})} />
             </>
          ) : (
            <select className="border p-2 rounded" value={(newStaff.role as string) || ''} onChange={(e) => setNewStaff({...newStaff, role: e.target.value})}>
               {nonTeachingRoles.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          )}
          <Input placeholder="Extra assignments / duties (comma separated)" className="col-span-2" value={(newStaff.duties as string) || ''} onChange={(e) => setNewStaff({...newStaff, duties: e.target.value})} />
          {feedback && <p className={`col-span-2 text-center text-sm ${feedback.type === 'error' ? 'text-red-500' : 'text-green-500'}`}>{feedback.message}</p>}
          <Button onClick={addStaff} className="col-span-2" disabled={loading}>{loading ? 'Saving...' : (editingStaff ? 'Update Staff' : 'Submit')}</Button>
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
                    <div className="flex items-center gap-2">
                      <select 
                        defaultValue={s.role || 'Staff'} 
                        onChange={(e) => setLocalRoles({...localRoles, [s.id]: e.target.value})}
                        className="bg-transparent border rounded p-1 text-xs"
                      >
                        {['director', 'headteacher', 'dos', 'bursar', 'accountant', 'teacher', 'support_staff'].map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                      <Button size="xs" variant="ghost" onClick={async () => {
                          setRoleSaving(s.id);
                          setRoleSaved(null);
                          const res = await updateStaffRole(s.id, localRoles[s.id] || s.role || 'Staff');
                          setRoleSaving(null);
                          if (!res.error) {
                             setRoleSaved(s.id);
                             setTimeout(() => setRoleSaved(null), 2000);
                             // Refresh
                             const supabase = createClient();
                             const { data: staff } = await supabase.from("staff_members").select("*");
                             setData(prev => prev ? {...prev, staff: (staff as unknown as StaffMember[]) || prev.staff} : null);
                          } else {
                             alert(res.error);
                          }
                      }}>
                        {roleSaving === s.id ? '...' : roleSaved === s.id ? 'Saved' : 'Save'}
                      </Button>
                    </div>
                  ) : (
                    <Badge variant="outline">{s.role || 'Staff'}</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {(data.duties.filter(d => d.staff_id === s.id).map(d => d.duty)).join(', ') || '—'}
                  </div>
                </TableCell>
                <TableCell><Button variant="ghost" size="sm" onClick={() => {
                    setEditingStaff(s);
                    setIsTeaching(s.role !== 'teacher' && nonTeachingRoles.includes(s.role || '') ? false : true);
                    setNewStaff({...s, salary: s.basic_salary, duties: data.duties.filter(d => d.staff_id === s.id).map(d => d.duty).join(', ')});
                    setIsAdding(true);
                }}>Edit</Button></TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}
