import { Suspense } from "react";
import { StaffClient } from "@/components/staff-client";

export default function StaffPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Staff Management</h1>
      <Suspense fallback={<div>Loading staff data...</div>}>
        <StaffClient />
      </Suspense>
    </div>
  );
}
