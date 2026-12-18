"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";

interface Invoice {
  id: string;
  amount_ugx: number;
  balance_ugx: number;
  status: string;
  term_label: string;
  students?: {
    full_name?: string | null;
    admission_no?: string | null;
  } | null;
}

export default function InvoiceListClient({ invoices }: { invoices: Invoice[] }) {
  const exportToCsv = () => {
    const csvContent = [
      ["Student", "Admission No", "Amount", "Balance", "Status", "Term"],
      ...invoices.map((inv) => [
        inv.students?.full_name ?? "N/A",
        inv.students?.admission_no ?? "N/A",
        inv.amount_ugx,
        inv.balance_ugx,
        inv.status,
        inv.term_label,
      ]),
    ]
      .map((e) => e.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "invoices.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Fee Invoices</CardTitle>
        <Button onClick={exportToCsv}>Export CSV</Button>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Admission</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Balance</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Term</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((inv) => (
              <TableRow key={inv.id}>
                <TableCell>{inv.students?.full_name ?? "N/A"}</TableCell>
                <TableCell>{inv.students?.admission_no ?? "N/A"}</TableCell>
                <TableCell>{inv.amount_ugx.toLocaleString()}</TableCell>
                <TableCell>{inv.balance_ugx.toLocaleString()}</TableCell>
                <TableCell>{inv.status}</TableCell>
                <TableCell>{inv.term_label}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
