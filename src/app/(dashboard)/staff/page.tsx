import { Suspense } from "react";
import { StaffClient } from "@/components/staff-client";
import { RoleGate } from "@/components/role-gate";
import { ROUTE_ACCESS } from "@/lib/auth/roles";

export default function StaffPage() {
  return (
    <div className="space-y-6">
      <Suspense fallback={null}><RoleGate allowed={ROUTE_ACCESS["/staff"]} /></Suspense>
      <h1 className="text-2xl font-bold">Staff Management</h1>
      <Suspense fallback={<div>Loading staff data...</div>}>
        <StaffClient />
      </Suspense>
    </div>
  );
}


