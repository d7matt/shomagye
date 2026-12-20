"use client";

import { useState } from "react";
import Link from "next/link";
import { formatUGX } from "@/lib/formatters";
import { approveProcurement, rejectProcurement } from "@/actions/procurement";
import type { Procurement } from "@/types/procurement";

export function DashboardPendingApprovalsBanner({
  initialProcurements,
  userRole,
}: {
  initialProcurements: Procurement[];
  userRole: string;
}) {
  const [procurements, setProcurements] = useState(initialProcurements);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  if (procurements.length === 0) return null;

  const isDirector = userRole === 'director' || userRole === 'super_admin';
  const totalAmount = procurements.reduce((sum, p) => sum + p.total_amount, 0);

  const handleApprove = async (id: string) => {
    await approveProcurement(id);
    setProcurements(procurements.filter(p => p.id !== id));
  };

  const handleReject = async (id: string) => {
    await rejectProcurement(id, reason);
    setProcurements(procurements.filter(p => p.id !== id));
    setRejectId(null);
    setReason("");
  };

  return (
    <div className="border border-amber-200 bg-amber-50/50 rounded-lg p-6 space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="text-lg font-bold text-amber-900">Pending Procurement Approvals ({procurements.length})</h2>
          <p className="text-sm text-amber-700">Total Value: <span className="font-bold">{formatUGX(totalAmount)}</span> awaiting Director review.</p>
        </div>
        <Link href="/accountant?tab=procurement" className="text-sm font-medium text-primary hover:underline">
          View All in Accountant Portal →
        </Link>
      </div>

      <div className="space-y-3">
        {procurements.map((p) => (
          <div key={p.id} className="bg-background border rounded-md p-4 flex justify-between items-center flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm">{p.lpo_number}</span>
                <span className="text-xs bg-muted px-2 py-0.5 rounded">{p.department}</span>
              </div>
              <p className="text-sm font-medium mt-1">Supplier: {p.supplier_name}</p>
              <p className="text-xs text-muted-foreground">Requested by: {p.requested_by_name} • Amount: <span className="font-bold text-foreground">{formatUGX(p.total_amount)}</span></p>
            </div>
            <div className="flex items-center gap-2">
              {isDirector ? (
                <>
                  <button onClick={() => handleApprove(p.id)} className="bg-green-600 text-white px-3 py-1.5 rounded text-xs font-medium">Approve</button>
                  <button onClick={() => setRejectId(p.id)} className="bg-destructive text-destructive-foreground px-3 py-1.5 rounded text-xs font-medium">Reject</button>
                </>
              ) : (
                <span className="text-xs text-muted-foreground italic">Awaiting Director approval</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {rejectId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-background rounded-lg p-6 max-w-md w-full space-y-4">
            <h3 className="text-lg font-bold">Reject Requisition</h3>
            <textarea value={reason} onChange={(e) => setReason(e.target.value)} className="w-full border rounded-md p-2 text-sm bg-background" rows={3} placeholder="Optional rejection reason" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRejectId(null)} className="border px-4 py-2 rounded text-sm">Cancel</button>
              <button onClick={() => handleReject(rejectId)} className="bg-destructive text-destructive-foreground px-4 py-2 rounded text-sm">Confirm Rejection</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
