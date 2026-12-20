"use client";

import { useRef } from "react";
import { formatUGX } from "@/lib/formatters";
import type { Procurement } from "@/types/procurement";

export function ProcurementLpoPrint({ procurement }: { procurement: Procurement }) {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;
    const windowPrint = window.open('', '', 'width=900,height=650');
    if (!windowPrint) return;
    windowPrint.document.write(`
      <html>
        <head>
          <title>LPO - ${procurement.lpo_number}</title>
          <style>
            body { font-family: sans-serif; padding: 2rem; color: #111; }
            .header { border-bottom: 2px solid #333; padding-bottom: 1rem; margin-bottom: 1.5rem; display: flex; justify-content: space-between; }
            table { width: 100%; border-collapse: collapse; margin-top: 1.5rem; }
            th, td { border: 1px solid #ddd; padding: 8px 12px; text-align: left; font-size: 14px; }
            th { background-color: #f4f4f5; }
            .text-right { text-align: right; }
            .footer { margin-top: 3rem; display: flex; justify-content: space-between; }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);
    windowPrint.document.close();
    windowPrint.focus();
    setTimeout(() => windowPrint.print(), 500);
  };

  return (
    <div>
      <div className="hidden">
        <div ref={printRef} className="space-y-6">
          <div className="header">
            <div>
              <h1 className="text-2xl font-bold">LOCAL PURCHASE ORDER (LPO)</h1>
              <p className="text-sm text-muted-foreground">Department: {procurement.department}</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-lg">{procurement.lpo_number}</p>
              <p className="text-sm">Date: {new Date(procurement.created_at).toLocaleDateString()}</p>
              <p className="text-sm">Term: {procurement.term}</p>
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-sm mb-1">SUPPLIER DETAILS:</h3>
            <p className="font-bold">{procurement.supplier_name}</p>
            <p className="text-sm text-muted-foreground">{procurement.supplier_phone}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Item Name</th>
                <th>Qty</th>
                <th>Unit</th>
                <th>Unit Price (USh)</th>
                <th>Total (USh)</th>
              </tr>
            </thead>
            <tbody>
              {procurement.items?.map((item) => (
                <tr key={item.id}>
                  <td>{item.item_name}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unit}</td>
                  <td>{formatUGX(item.unit_price)}</td>
                  <td>{formatUGX(item.total_price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-end mt-4">
            <div className="text-right">
              <p className="text-sm font-semibold">Total Amount:</p>
              <p className="text-xl font-bold">{formatUGX(procurement.total_amount)}</p>
            </div>
          </div>
          <div className="footer">
            <div>
              <p className="text-xs text-muted-foreground">Requested by: {procurement.requested_by_name}</p>
              <p className="text-xs text-muted-foreground">Notes: {procurement.notes || 'None'}</p>
            </div>
            <div className="text-right border-t pt-2 w-64">
              <p className="text-xs font-semibold">Director Approval Stamp</p>
              <p className="text-sm font-bold">{procurement.approved_by_name || 'Pending'}</p>
              <p className="text-xs text-muted-foreground">{procurement.approved_at ? new Date(procurement.approved_at).toLocaleString() : '-'}</p>
            </div>
          </div>
        </div>
      </div>
      <button onClick={handlePrint} className="border px-3 py-1.5 rounded-md text-sm hover:bg-muted font-medium">
        Print / Download LPO
      </button>
    </div>
  );
}
