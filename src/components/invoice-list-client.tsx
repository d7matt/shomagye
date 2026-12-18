"use client";

import { useState, useMemo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatUGX } from "@/lib/formatters";
import { StatusBadge } from "@/components/status-badge";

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
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
        const matchesSearch = inv.students?.full_name?.toLowerCase().includes(search.toLowerCase()) || 
                              inv.students?.admission_no?.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = statusFilter === "all" || inv.status === statusFilter;
        return matchesSearch && matchesStatus;
    });
  }, [invoices, search, statusFilter]);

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

  const statuses = useMemo(() => {
    const s = new Set(invoices.map(i => i.status));
    return ["all", ...Array.from(s)];
  }, [invoices]);

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="flex flex-row items-center justify-between">
            <CardTitle>Fee Invoices</CardTitle>
            <Button onClick={exportToCsv} variant="outline">Export CSV</Button>
        </div>
        <div className="flex gap-2">
            <Input 
                className="max-w-xs"
                placeholder="Search student or admission..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
            />
            {statuses.map(s => (
                <Button 
                    key={s}
                    variant={statusFilter === s ? "default" : "outline"}
                    size="sm"
                    className="capitalize"
                    onClick={() => setStatusFilter(s)}
                >
                    {s}
                </Button>
            ))}
        </div>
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
            {filteredInvoices.length > 0 ? (
                filteredInvoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">{inv.students?.full_name ?? "N/A"}</TableCell>
                      <TableCell>{inv.students?.admission_no ?? "N/A"}</TableCell>
                      <TableCell className="tabular-nums">{formatUGX(inv.amount_ugx)}</TableCell>
                      <TableCell className="tabular-nums">{formatUGX(inv.balance_ugx)}</TableCell>
                      <TableCell>
                          <StatusBadge 
                            status={
                                inv.status === "paid" ? "success" : 
                                inv.status === "partial" ? "warning" :
                                inv.status === "overdue" ? "error" : "neutral"
                            } 
                            label={inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                          />
                      </TableCell>
                      <TableCell>{inv.term_label}</TableCell>
                    </TableRow>
                  ))
            ) : (
                <TableRow>
                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                        No invoices found.
                    </TableCell>
                </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
