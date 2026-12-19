"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function AttendanceClient() {
  const [tab, setTab] = useState<"roll-call" | "staff" | "gate-pass">("roll-call");

  return (
    <div className="space-y-6">
      <div className="flex gap-2 border-b pb-2">
        <Button variant={tab === "roll-call" ? "default" : "outline"} onClick={() => setTab("roll-call")}>Roll Call</Button>
        <Button variant={tab === "staff" ? "default" : "outline"} onClick={() => setTab("staff")}>Staff Clock-In</Button>
        <Button variant={tab === "gate-pass" ? "default" : "outline"} onClick={() => setTab("gate-pass")}>Gate Pass</Button>
      </div>

      {tab === "roll-call" && (
        <div className="space-y-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow><TableCell colSpan={3} className="text-center italic">Select class to begin roll-call.</TableCell></TableRow>
            </TableBody>
          </Table>
        </div>
      )}

      {tab === "staff" && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Staff</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody><TableRow><TableCell colSpan={3} className="text-center italic">No staff attendance data.</TableCell></TableRow></TableBody>
        </Table>
      )}

      {tab === "gate-pass" && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody><TableRow><TableCell colSpan={3} className="text-center italic">No active gate passes.</TableCell></TableRow></TableBody>
        </Table>
      )}
    </div>
  );
}
