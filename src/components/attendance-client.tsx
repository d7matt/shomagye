"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card } from "@/components/ui/card";

export function AttendanceClient({ initialStudents }: { initialStudents: Array<{ id: string; full_name?: string; first_name?: string; last_name?: string; class_name?: string | null; [key: string]: unknown }> }) {
  const [tab, setTab] = useState<"roll-call" | "staff" | "gate-pass">("roll-call");
  const [selectedClass, setSelectedClass] = useState<string>("all");

  const classes = Array.from(new Set(initialStudents.map(s => s.class_name).filter((c): c is string => Boolean(c))));
  const filteredStudents = selectedClass === "all" 
    ? initialStudents 
    : initialStudents.filter(s => s.class_name === selectedClass);

  return (
    <div className="space-y-6">
      <div className="flex gap-2 border-b pb-2">
        <Button variant={tab === "roll-call" ? "default" : "outline"} onClick={() => setTab("roll-call")}>Roll Call</Button>
        <Button variant={tab === "staff" ? "default" : "outline"} onClick={() => setTab("staff")}>Staff Clock-In</Button>
        <Button variant={tab === "gate-pass" ? "default" : "outline"} onClick={() => setTab("gate-pass")}>Gate Pass</Button>
      </div>

      {tab === "roll-call" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-muted/30 p-4 rounded-lg border">
             <div className="flex gap-2">
               <select 
                 className="border rounded p-2 text-sm" 
                 value={selectedClass}
                 onChange={(e) => setSelectedClass(e.target.value)}
               >
                 <option value="all">All Classes</option>
                 {classes.map(c => <option key={c} value={c}>{c}</option>)}
               </select>
             </div>
             <div className="flex gap-2">
               <Button variant="outline">Mark All Present</Button>
               <Button>Save Roll-Call</Button>
             </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStudents.length === 0 ? (
                <TableRow><TableCell colSpan={3} className="text-center italic">No students found.</TableCell></TableRow>
              ) : (
                filteredStudents.map(s => (
                  <TableRow key={s.id}>
                    <TableCell>{s.full_name}</TableCell>
                    <TableCell>...</TableCell>
                    <TableCell>...</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {tab === "staff" && (
        <div className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Staff</TableHead>
                <TableHead>Clock In</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
                <TableRow><TableCell colSpan={3} className="text-center italic">No staff attendance recorded today.</TableCell></TableRow>
            </TableBody>
          </Table>
        </div>
      )}

      {tab === "gate-pass" && (
        <div className="space-y-4">
          <Card className="p-4 border-dashed">
            <h3 className="font-semibold mb-2">New Gate Pass</h3>
            <div className="grid grid-cols-2 gap-4">
              <input type="text" placeholder="Student Name" className="border p-2 rounded text-sm"/>
              <input type="text" placeholder="Reason" className="border p-2 rounded text-sm"/>
              <Button className="col-span-2">Issue Gate Pass</Button>
            </div>
          </Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody><TableRow><TableCell colSpan={2} className="text-center italic">No active gate passes.</TableCell></TableRow></TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
