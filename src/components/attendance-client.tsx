"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { saveStudentAttendanceBatch, issueGatePass, clockStaffAttendance } from "@/actions/campus";
// import { format } from "date-fns-tz";

export function AttendanceClient({ initialStudents, initialStaff, initialGatePasses = [] }: { 
    initialStudents: Array<{ id: string; full_name?: string; admission_number?: string; class_name?: string | null; [key: string]: unknown }>;
    initialStaff: Array<{ id: string; full_name?: string; [key: string]: unknown }>;
    initialGatePasses?: Array<Record<string, unknown>>;
}) {
  const [tab, setTab] = useState<"roll-call" | "staff" | "gate-pass">("roll-call");
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const today = new Date().toISOString().split('T')[0];
  const [attendanceDate, setAttendanceDate] = useState<string>(today);
  const [statusFilter, setStatusFilter] = useState<"all" | "present" | "absent" | "late">("all");
  const [attendance, setAttendance] = useState<Record<string, 'present' | 'absent' | 'late'>>({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error', message: string } | null>(null);
  
  const [gatePassStudent, setGatePassStudent] = useState("");
  const [gatePassReason, setGatePassReason] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const filteredSearch = useMemo(() => {
     return initialStudents.filter(s => 
        (s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
         s.admission_number?.toString().includes(searchTerm) ||
         s.class_name?.toLowerCase().includes(searchTerm.toLowerCase()))
     ).slice(0, 15);
  }, [searchTerm, initialStudents]);

  const toggleStatus = (id: string, status: 'present' | 'absent' | 'late') => {
    setAttendance(prev => ({ ...prev, [id]: status }));
  };

  const markAllPresent = () => {
    const nextAttendance = { ...attendance };
    filteredStudents.forEach(s => {
      nextAttendance[s.id] = 'present';
    });
    setAttendance(nextAttendance);
  };

  const saveRollCall = async () => {
    setSaving(true);
    setFeedback(null);
    const payload = Object.entries(attendance).map(([student_id, status]) => ({
        student_id,
        status,
        attendance_date: attendanceDate
    }));
    const { error } = await saveStudentAttendanceBatch(payload);
    setSaving(false);
    if (error) setFeedback({ type: 'error', message: "Error: " + error });
    else setFeedback({ type: 'success', message: "Attendance saved for " + attendanceDate });
  };

  const classes = Array.from(new Set(initialStudents.map(s => s.class_name).filter((c): c is string => Boolean(c))));
  const filteredStudents = selectedClass === "all" ? initialStudents : initialStudents.filter(s => s.class_name === selectedClass);

  return (
    <div className="space-y-6">
      {feedback && (
        <div className={`p-4 rounded mb-4 ${feedback.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {feedback.message}
        </div>
      )}
      <div className="flex gap-2 border-b pb-2">
        <Button variant={tab === "roll-call" ? "default" : "outline"} onClick={() => setTab("roll-call")}>Roll Call</Button>
        <Button variant={tab === "staff" ? "default" : "outline"} onClick={() => setTab("staff")}>Staff Clock-In</Button>
        <Button variant={tab === "gate-pass" ? "default" : "outline"} onClick={() => setTab("gate-pass")}>Gate Pass</Button>
      </div>

      {tab === "roll-call" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-muted/30 p-4 rounded-lg border">
             <div className="flex gap-2">
               <input type="date" value={attendanceDate} onChange={(e) => setAttendanceDate(e.target.value)} className="border rounded p-2 text-sm" />
               <select className="border rounded p-2 text-sm" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
                 <option value="all">All Classes</option>
                 {classes.map(c => <option key={c} value={c}>{c}</option>)}
               </select>
               <select className="border rounded p-2 text-sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "all" | "present" | "absent" | "late")}>
                 <option value="all">All Status</option>
                 <option value="present">Present</option>
                 <option value="absent">Absent</option>
                 <option value="late">Late</option>
               </select>
             </div>
             <div className="flex gap-2">
               <Button onClick={markAllPresent} variant="secondary">Mark All Present</Button>
               <Button onClick={saveRollCall} disabled={saving}>{saving ? 'Saving...' : 'Save Roll-Call'}</Button>
             </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.map(s => (
                  <TableRow key={s.id}>
                    <TableCell>{s.full_name}</TableCell>
                    <TableCell>
                       <select value={attendance[s.id] || ''} onChange={(e) => toggleStatus(s.id, e.target.value as 'present' | 'absent' | 'late')} className="border rounded p-1 text-sm">
                         <option value="">Select...</option>
                         <option value="present">Present</option>
                         <option value="absent">Absent</option>
                         <option value="late">Late</option>
                       </select>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </div>
      )}

      {tab === "staff" && (
        <Table>
          <TableHeader>
            <TableRow><TableHead>Staff</TableHead><TableHead>Actions</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {initialStaff.map(s => (
                <TableRow key={s.id}>
                    <TableCell>{s.full_name}</TableCell>
                    <TableCell><Button onClick={async () => { await clockStaffAttendance(s.id); }}>Clock In / Out</Button></TableCell>
                </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {tab === "gate-pass" && (
        <div className="space-y-4">
          <Card className="p-4 border-dashed">
            <h3 className="font-semibold mb-2">New Gate Pass</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="relative">
                <input type="text" placeholder="Search student..." className="w-full border p-2 rounded text-sm" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                {searchTerm && (
                  <div className="absolute z-10 w-full bg-white border rounded mt-1 max-h-40 overflow-y-auto">
                    {filteredSearch.map(s => (
                       <div key={s.id} className="p-2 hover:bg-gray-100 cursor-pointer text-sm" onClick={() => { setGatePassStudent(s.id); setSearchTerm(s.full_name || ""); }}>
                         {s.full_name} ({s.class_name})
                       </div>
                    ))}
                  </div>
                )}
              </div>
              <select className="border p-2 rounded text-sm" value={gatePassReason} onChange={(e) => setGatePassReason(e.target.value)}>
                <option value="">Reason...</option>
                <option value="Medical">Medical</option>
                <option value="Family Emergency">Family Emergency</option>
                <option value="Fees">Fees</option>
                <option value="Half-Term">Half-Term</option>
              </select>
              <Button className="col-span-2" onClick={async () => {
                const res = await issueGatePass({ student_id: gatePassStudent, reason: gatePassReason }) as { error?: string };
                if (res?.error) setFeedback({type: 'error', message: res.error});
                else {
                  setFeedback({type: 'success', message: "Gate pass issued"});
                  setGatePassReason("");
                  setGatePassStudent("");
                }
              }}>Issue Gate Pass</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
