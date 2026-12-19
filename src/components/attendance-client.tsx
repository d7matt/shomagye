"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";
import { saveStudentAttendanceBatch, issueGatePass, clockStaffAttendance } from "@/actions/campus";
// import { format } from "date-fns-tz";

export function AttendanceClient({ initialStudents, initialStaff, initialStaffAttendance = [], currentUserRole = null }: { 
    initialStudents: Array<{ id: string; full_name?: string; admission_number?: string; class_name?: string | null; [key: string]: unknown }>;
    initialStaff: Array<{ id: string; full_name?: string; role?: string; department?: string; class_level?: string; [key: string]: unknown }>;
    initialStaffAttendance?: Array<{ id: string; staff_id: string; clock_in?: string; clock_out?: string; status?: string; [key: string]: unknown }>;
    currentUserRole?: string | null;
}) {
  const [tab, setTab] = useState<"roll-call" | "staff" | "gate-pass">("roll-call");
  const [feedbacks, setFeedbacks] = useState<Record<string, { type: 'success' | 'error', message: string }>>({});

  const setFeedback = (f: { type: 'success' | 'error', message: string } | null) => {
    if (f) setFeedbacks(prev => ({ ...prev, [tab]: f }));
    else setFeedbacks(prev => ({ ...prev, [tab]: { type: 'success', message: "" } }));
  };
  const clearFeedback = (t: string) => {
    setFeedbacks(prev => ({ ...prev, [t]: { type: 'success', message: "" } }));
  };

  const todayEAT = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Kampala',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  const [attendanceDate, setAttendanceDate] = useState<string>(todayEAT);
  const [selectedClass, setSelectedClass] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "present" | "absent" | "late">("all");
  const [attendance, setAttendance] = useState<Record<string, 'present' | 'absent' | 'late'>>({});
  const [saving, setSaving] = useState(false);

  const isPriorDate = attendanceDate < todayEAT;
  const isDirector = (currentUserRole || "").toLowerCase() === 'director';
  const isLocked = isPriorDate && !isDirector;
  
  const [searchTerm, setSearchTerm] = useState("");
  const [showStudentDropdown, setShowStudentDropdown] = useState(false);
  const [gatePassStudent, setGatePassStudent] = useState("");
  const [gatePassReason, setGatePassReason] = useState("");
  const [pickedByName, setPickedByName] = useState("");
  const [pickedByPhone, setPickedByPhone] = useState("");
  const [expectedReturn, setExpectedReturn] = useState("");
  
  // Initialize staff status from initialStaffAttendance prop
  const [staffStatus, setStaffStatus] = useState<Record<string, {clocked: boolean, time?: string, clockOutTime?: string, status: string}>>(() => {
    const map: Record<string, {clocked: boolean, time?: string, clockOutTime?: string, status: string}> = {};
    for (const record of initialStaffAttendance) {
      if (record.staff_id) {
        const cIn = record.clock_in ? new Date(record.clock_in).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kampala' }) : undefined;
        const cOut = record.clock_out ? new Date(record.clock_out).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Kampala' }) : undefined;
        map[record.staff_id] = {
          clocked: Boolean(record.clock_in && !record.clock_out),
          time: cIn,
          clockOutTime: cOut,
          status: (record.status as string) || 'present'
        };
      }
    }
    return map;
  });

  const [staffStatusSelection, setStaffStatusSelection] = useState<Record<string, string>>({});
  const [staffLoadingId, setStaffLoadingId] = useState<string | null>(null);
  const [staffFeedback, setStaffFeedback] = useState<{ id?: string; type: 'success' | 'error'; message: string } | null>(null);

  const clockStaff = async (id: string, customStatus?: string) => {
    setStaffLoadingId(id);
    setStaffFeedback(null);
    const chosenStatus = customStatus || staffStatusSelection[id] || 'present';
    const now = new Date();
    const clockTime = now.toLocaleTimeString('en-GB', { hour12: false });
    const res = await clockStaffAttendance(id, chosenStatus) as { error?: string };
    if (res?.error) {
      setFeedbacks(prev => ({ ...prev, staff: { type: 'error', message: res.error! } }));
    } else {
      const current = staffStatus[id];
      const isCurrentlyClockedIn = current?.clocked;
      setStaffStatus(prev => ({
        ...prev,
        [id]: {
          clocked: !isCurrentlyClockedIn,
          time: isCurrentlyClockedIn ? current.time : clockTime,
          clockOutTime: isCurrentlyClockedIn ? clockTime : undefined,
          status: chosenStatus
        }
      }));
      setFeedbacks(prev => ({ ...prev, staff: { type: 'success', message: isCurrentlyClockedIn ? `Clocked out at ${clockTime}` : `Clocked in at ${clockTime}` } }));
    }
    setStaffLoadingId(null);
  };
  const filteredSearch = useMemo(() => {
     return initialStudents.filter(s => 
        (s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
         s.admission_number?.toString().includes(searchTerm) ||
         s.class_name?.toLowerCase().includes(searchTerm.toLowerCase()))
     ).slice(0, 15);
  }, [searchTerm, initialStudents]);

  const isValidUgandanPhone = (phone: string) => {
    if (!phone) return true;
    const cleaned = phone.replace(/[\s\-\(\)]/g, "").trim();
    if (/^07\d{8}$/.test(cleaned)) return true;
    if (/^\+?2567\d{8}$/.test(cleaned)) return true;
    return false;
  };
  const phoneInvalid = pickedByPhone.trim() !== "" && !isValidUgandanPhone(pickedByPhone);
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
    if (isLocked) {
      setFeedback({ type: 'error', message: "Only the Director can modify prior-date attendance." });
      return;
    }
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
      {feedbacks[tab]?.message && (
        <div className={`p-4 rounded mb-4 ${feedbacks[tab].type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
          {feedbacks[tab].message}
        </div>
      )}
      <div className="flex gap-2 border-b pb-2">
        <Button variant={tab === "roll-call" ? "default" : "outline"} onClick={() => { setTab("roll-call"); clearFeedback("roll"); }}>Roll Call</Button>
        <Button variant={tab === "staff" ? "default" : "outline"} onClick={() => { setTab("staff"); clearFeedback("staff"); }}>Staff Clock-In</Button>
        <Button variant={tab === "gate-pass" ? "default" : "outline"} onClick={() => { setTab("gate-pass"); clearFeedback("gate"); }}>Gate Pass</Button>
      </div>

      {tab === "roll-call" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-muted/30 p-4 rounded-lg border">
             <div className="flex gap-2 items-center">
               <input type="date" value={attendanceDate} max={todayEAT} onChange={(e) => setAttendanceDate(e.target.value)} className="border rounded p-2 text-sm" />
               {isPriorDate && (
                 <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${isDirector ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-red-100 text-red-800 border border-red-200'}`}>
                   {isDirector ? '⚠️ Prior Date (Director Override)' : '🔒 Locked (Director Only)'}
                 </span>
               )}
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
               <Button onClick={markAllPresent} variant="secondary" disabled={isLocked}>Mark All Present</Button>
               <Button onClick={saveRollCall} disabled={saving || isLocked}>{saving ? 'Saving...' : 'Save Roll-Call'}</Button>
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
        <div className="space-y-4">
          <div className="bg-muted/30 p-4 rounded-lg border text-sm">
            <p><strong>Today&apos;s Date:</strong> {todayEAT} (EAT)</p>
            <p className="text-muted-foreground">Standard arrival: 07:30 EAT</p>
          </div>
          {initialStaff.length === 0 ? (
            <div className="p-8 text-center bg-muted/30 rounded-lg border text-muted-foreground">
              No active staff registered yet—add staff under Staff Management to clock in.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                    <TableHead>Staff</TableHead>
                    <TableHead>Subtitle</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Clock In/Out</TableHead>
                    <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {initialStaff.map(s => {
                    const status = staffStatus[s.id];
                    return (
                        <TableRow key={s.id}>
                            <TableCell className="font-medium">{s.full_name}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{s.role} {s.department ? `· ${s.department}` : ''}</TableCell>
                            <TableCell>
                                <select 
                                    className="border rounded p-1 text-xs" 
                                    value={status?.status || staffStatusSelection[s.id] || 'present'}
                                    onChange={(e) => setStaffStatusSelection(prev => ({...prev, [s.id]: e.target.value}))}
                                >
                                    <option value="present">Present</option>
                                    <option value="late">Late</option>
                                    <option value="on_leave">On Leave</option>
                                </select>
                            </TableCell>
                            <TableCell className="text-xs font-mono">
                                {status?.time ? `In: ${status.time}` : '-'} {status?.clockOutTime ? `Out: ${status.clockOutTime}` : ''}
                            </TableCell>
                            <TableCell>
                                <div className="flex flex-col gap-1">
                                    <Button size="sm" onClick={() => clockStaff(s.id)} disabled={staffLoadingId === s.id}>
                                        {status?.clocked ? 'Clock Out' : 'Clock In'}
                                    </Button>
                                    {staffFeedback?.id === s.id && (
                                        <p className={`text-[10px] ${staffFeedback.type === 'error' ? 'text-red-500' : 'text-green-500'}`}>{staffFeedback.message}</p>
                                    )}
                                </div>
                            </TableCell>
                        </TableRow>
                    );
                })}
              </TableBody>
            </Table>
          )}
        </div>
      )}

      {tab === "gate-pass" && (
        <div className="space-y-4">
          <Card className="p-4 border-dashed">
            <h3 className="font-semibold mb-2">New Gate Pass</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Search student..." 
                  className="w-full border p-2 rounded text-sm" 
                  value={searchTerm} 
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setShowStudentDropdown(true);
                  }}
                  onFocus={() => setShowStudentDropdown(true)}
                  onBlur={() => {
                    setTimeout(() => setShowStudentDropdown(false), 200);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setShowStudentDropdown(false);
                    }
                  }}
                />
                {showStudentDropdown && searchTerm && filteredSearch.length > 0 && (
                  <div className="absolute z-10 w-full bg-white border rounded mt-1 max-h-40 overflow-y-auto shadow-lg">
                    {filteredSearch.map(s => (
                       <div 
                         key={s.id} 
                         className="p-2 hover:bg-gray-100 cursor-pointer text-sm" 
                         onClick={() => { 
                           setGatePassStudent(s.id); 
                           setSearchTerm(s.full_name || ""); 
                           setShowStudentDropdown(false);
                         }}
                       >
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
              <input type="text" placeholder="Picked By (Parent/Guardian Name)*" className="border p-2 rounded text-sm" value={pickedByName} onChange={(e) => setPickedByName(e.target.value)} />
              <div>
                <input 
                  type="text" 
                  placeholder="Phone" 
                  className={`border p-2 rounded text-sm w-full ${phoneInvalid ? 'border-red-500' : ''}`} 
                  value={pickedByPhone} 
                  onChange={(e) => setPickedByPhone(e.target.value)} 
                />
                {phoneInvalid && <p className="text-xs text-red-500 mt-1">Invalid Ugandan phone number (e.g. 07XXXXXXXX or +2567XXXXXXXX)</p>}
              </div>
              <input type="date" placeholder="Expected Return" className="border p-2 rounded text-sm" value={expectedReturn} onChange={(e) => setExpectedReturn(e.target.value)} />
              <Button className="col-span-2" onClick={async () => {
                if (!pickedByName) { setFeedback({type: 'error', message: "Parent/Guardian name is required"}); return; }
                if (pickedByPhone && !isValidUgandanPhone(pickedByPhone)) { 
                  setFeedback({type: 'error', message: "Invalid Ugandan phone number (e.g. 07XXXXXXXX or +2567XXXXXXXX)"}); 
                  return; 
                }
                const res = await issueGatePass({ 
                    student_id: gatePassStudent, 
                    reason: gatePassReason, 
                    picked_by_name: pickedByName,
                    picked_by_phone: pickedByPhone,
                    expected_return: expectedReturn
                }) as { error?: string };
                if (res?.error) setFeedback({type: 'error', message: res.error});
                else {
                  setFeedback({type: 'success', message: "Gate pass issued"});
                  setGatePassReason("");
                  setGatePassStudent("");
                  setSearchTerm("");
                  setPickedByName("");
                  setPickedByPhone("");
                  setExpectedReturn("");
                }
              }}>Issue Gate Pass</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
