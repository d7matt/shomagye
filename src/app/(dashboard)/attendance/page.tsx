import { Suspense } from "react";
import { AttendanceClient } from "@/components/attendance-client";

export default function AttendancePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Attendance</h1>
      <Suspense fallback={<div>Loading attendance data...</div>}>
        <AttendanceClient />
      </Suspense>
    </div>
  );
}
