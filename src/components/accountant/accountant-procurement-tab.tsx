"use client";

import { useState } from "react";
import { formatUGX } from "@/lib/formatters";
import { ProcurementLpoPrint } from "./procurement-lpo-print";
import { createProcurementRequisition, approveProcurement, rejectProcurement, markProcurementDeliveredAndPaid } from "@/actions/procurement";
import type { Procurement } from "@/types/procurement";
import type { Wallet } from "@/types/accountant";

interface AccountantProcurementTabProps {
  procurements: Procurement[];
  wallets: Wallet[];
  currentTerm: string;
  userRole: string;
}

export function AccountantProcurementTab({ procurements, wallets, currentTerm, userRole }: AccountantProcurementTabProps) {
  const [showModal, setShowModal] = useState(false);
  const [department, setDepartment] = useState("Academics");
  const [supplierName, setSupplierName] = useState("");
  const [supplierPhone, setSupplierPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([{ item_name: "", quantity: 1, unit: "pcs", unit_price: 0 }]);
  
  const [payModalProc, setPayModalProc] = useState<Procurement | null>(null);
  const [selectedWallet, setSelectedWallet] = useState(wallets[0]?.id || "");
  const [paymentMethod, setPaymentMethod] = useState("bank");
  const [expenseCategory, setExpenseCategory] = useState("Supplies");
  const [refNo, setRefNo] = useState("");

  const [rejectModalProc, setRejectModalProc] = useState<Procurement | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isDirector = userRole === 'director' || userRole === 'super_admin';

  const addItemRow = () => setItems([...items, { item_name: "", quantity: 1, unit: "pcs", unit_price: 0 }]);
  const removeItemRow = (idx: number) => setItems(items.filter((_, i) => i !== idx));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await createProcurementRequisition({
      department, supplier_name: supplierName, supplier_phone: supplierPhone, term: currentTerm, notes, items
    });
    setLoading(false);
    if (res.error) setError(res.error);
    else {
      setShowModal(false);
      setSupplierName("");
      setSupplierPhone("");
      setNotes("");
      setItems([{ item_name: "", quantity: 1, unit: "pcs", unit_price: 0 }]);
    }
  };

  const handleApprove = async (id: string) => {
    await approveProcurement(id);
  };

  const handleRejectSubmit = async () => {
    if (!rejectModalProc) return;
    await rejectProcurement(rejectModalProc.id, rejectReason);
    setRejectModalProc(null);
    setRejectReason("");
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalProc) return;
    setLoading(true);
    const res = await markProcurementDeliveredAndPaid({
      procurementId: payModalProc.id, wallet_id: selectedWallet, payment_method: paymentMethod, category: expenseCategory, reference_no: refNo
    });
    setLoading(false);
    if (res.error) alert(res.error);
    else {
      setPayModalProc(null);
      setRefNo("");
    }
  };

  const liveTotal = items.reduce((sum, i) => sum + (i.quantity * i.unit_price), 0);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">Procurement & LPOs</h2>
          <p className="text-sm text-muted-foreground">Manage department requisitions, LPOs, and Director approvals.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-primary text-primary-foreground px-4 py-2 rounded-md text-sm font-medium hover:bg-primary/90"
        >
          + New Requisition
        </button>
      </div>

      <div className="border rounded-lg bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50 text-left">
              <th className="p-3 font-medium">LPO No.</th>
              <th className="p-3 font-medium">Department</th>
              <th className="p-3 font-medium">Supplier</th>
              <th className="p-3 font-medium">Total (USh)</th>
              <th className="p-3 font-medium">Status</th>
              <th className="p-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {procurements.length === 0 ? (
              <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No procurements found.</td></tr>
            ) : (
              procurements.map((p) => (
                <tr key={p.id} className="border-b hover:bg-muted/30">
                  <td className="p-3 font-mono font-medium">{p.lpo_number}</td>
                  <td className="p-3">{p.department}</td>
                  <td className="p-3 font-medium">{p.supplier_name}</td>
                  <td className="p-3 font-bold">{formatUGX(p.total_amount)}</td>
                  <td className="p-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      p.status === 'approved' ? 'bg-green-100 text-green-800' :
                      p.status === 'pending_approval' ? 'bg-amber-100 text-amber-800' :
                      p.status === 'delivered_paid' ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {p.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-3 text-right space-x-2">
                    {(p.status === 'approved' || p.status === 'delivered_paid') && (
                      <ProcurementLpoPrint procurement={p} />
                    )}
                    {p.status === 'pending_approval' && (
                      isDirector ? (
                        <>
                          <button onClick={() => handleApprove(p.id)} className="bg-green-600 text-white px-2.5 py-1 rounded text-xs font-medium">Approve</button>
                          <button onClick={() => setRejectModalProc(p)} className="bg-destructive text-destructive-foreground px-2.5 py-1 rounded text-xs font-medium">Reject</button>
                        </>
                      ) : (
                        <span className="text-xs text-muted-foreground italic">Awaiting Director approval</span>
                      )
                    )}
                    {p.status === 'approved' && (
                      <button onClick={() => setPayModalProc(p)} className="bg-blue-600 text-white px-2.5 py-1 rounded text-xs font-medium">Mark Delivered & Paid</button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* New Requisition Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-background rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold mb-4">Create Procurement Requisition</h3>
            {error && <p className="text-destructive text-sm mb-4">{error}</p>}
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Department</label>
                  <select value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full border rounded-md p-2 text-sm bg-background">
                    <option value="Academics">Academics</option>
                    <option value="Administration">Administration</option>
                    <option value="Boarding">Boarding</option>
                    <option value="Canteen">Canteen</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Supplier Name</label>
                  <input required type="text" value={supplierName} onChange={(e) => setSupplierName(e.target.value)} className="w-full border rounded-md p-2 text-sm bg-background" placeholder="Supplier name" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Supplier Phone</label>
                  <input type="text" value={supplierPhone} onChange={(e) => setSupplierPhone(e.target.value)} className="w-full border rounded-md p-2 text-sm bg-background" placeholder="Phone number" />
                </div>
                <div>
                  <label className="text-sm font-medium">Term</label>
                  <input disabled type="text" value={currentTerm} className="w-full border rounded-md p-2 text-sm bg-muted text-muted-foreground" />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium">Notes / Justification</label>
                <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full border rounded-md p-2 text-sm bg-background" rows={2} placeholder="Optional notes" />
              </div>

              <div className="space-y-2 border-t pt-4">
                <div className="flex justify-between items-center">
                  <h4 className="text-sm font-semibold">Line Items</h4>
                  <button type="button" onClick={addItemRow} className="text-xs text-primary font-medium">+ Add Item</button>
                </div>
                {items.map((item, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input required placeholder="Item name" value={item.item_name} onChange={(e) => {
                      const newItems = [...items];
                      newItems[idx].item_name = e.target.value;
                      setItems(newItems);
                    }} className="flex-2 border rounded p-1.5 text-sm bg-background" />
                    <input required type="number" min={1} placeholder="Qty" value={item.quantity} onChange={(e) => {
                      const newItems = [...items];
                      newItems[idx].quantity = Number(e.target.value);
                      setItems(newItems);
                    }} className="w-20 border rounded p-1.5 text-sm bg-background" />
                    <input required placeholder="Unit (e.g., pcs)" value={item.unit} onChange={(e) => {
                      const newItems = [...items];
                      newItems[idx].unit = e.target.value;
                      setItems(newItems);
                    }} className="w-24 border rounded p-1.5 text-sm bg-background" />
                    <input required type="number" min={0} placeholder="Price (USh)" value={item.unit_price} onChange={(e) => {
                      const newItems = [...items];
                      newItems[idx].unit_price = Number(e.target.value);
                      setItems(newItems);
                    }} className="w-28 border rounded p-1.5 text-sm bg-background" />
                    {items.length > 1 && (
                      <button type="button" onClick={() => removeItemRow(idx)} className="text-destructive font-bold px-2">×</button>
                    )}
                  </div>
                ))}
                <div className="flex justify-between font-bold text-sm pt-2 border-t">
                  <span>Total Amount:</span>
                  <span>{formatUGX(liveTotal)}</span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="border px-4 py-2 rounded text-sm">Cancel</button>
                <button type="submit" disabled={loading} className="bg-primary text-primary-foreground px-4 py-2 rounded text-sm font-medium">Submit Requisition</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mark Delivered & Paid Modal */}
      {payModalProc && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-background rounded-lg p-6 max-w-md w-full space-y-4">
            <h3 className="text-lg font-bold">Mark Delivered & Paid ({payModalProc.lpo_number})</h3>
            <p className="text-sm text-muted-foreground">Amount: <span className="font-bold text-foreground">{formatUGX(payModalProc.total_amount)}</span></p>
            <form onSubmit={handlePaySubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Select Wallet</label>
                <select value={selectedWallet} onChange={(e) => setSelectedWallet(e.target.value)} className="w-full border rounded-md p-2 text-sm bg-background">
                  {wallets.map(w => <option key={w.id} value={w.id}>{w.name} ({formatUGX(w.balance)})</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Payment Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full border rounded-md p-2 text-sm bg-background">
                  <option value="bank">Bank Transfer</option>
                  <option value="cash">Cash</option>
                  <option value="momo">MTN MoMo</option>
                  <option value="airtel">Airtel Money</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Expense Category</label>
                <input type="text" value={expenseCategory} onChange={(e) => setExpenseCategory(e.target.value)} className="w-full border rounded-md p-2 text-sm bg-background" />
              </div>
              <div>
                <label className="text-sm font-medium">Reference No. (Optional)</label>
                <input type="text" value={refNo} onChange={(e) => setRefNo(e.target.value)} className="w-full border rounded-md p-2 text-sm bg-background" placeholder="Receipt / Cheque No." />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPayModalProc(null)} className="border px-4 py-2 rounded text-sm">Cancel</button>
                <button type="submit" disabled={loading} className="bg-primary text-primary-foreground px-4 py-2 rounded text-sm font-medium">Confirm & Post Expense</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectModalProc && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-background rounded-lg p-6 max-w-md w-full space-y-4">
            <h3 className="text-lg font-bold">Reject Requisition ({rejectModalProc.lpo_number})</h3>
            <div>
              <label className="text-sm font-medium">Rejection Reason</label>
              <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="w-full border rounded-md p-2 text-sm bg-background" rows={3} placeholder="Reason for rejection" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRejectModalProc(null)} className="border px-4 py-2 rounded text-sm">Cancel</button>
              <button type="button" onClick={handleRejectSubmit} className="bg-destructive text-destructive-foreground px-4 py-2 rounded text-sm font-medium">Confirm Rejection</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
