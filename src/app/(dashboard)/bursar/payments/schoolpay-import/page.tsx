"use client";

import { useEffect, useState, useTransition } from "react";
import {
  getSchoolpayImportData,
  importSchoolpayCsv,
  matchSchoolpayTransaction,
  type ImportSchoolpayResult,
  type StudentOption,
  type UnmatchedTransactionItem,
} from "@/actions/schoolpay";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function SchoolpayImportPage() {
  const [unmatched, setUnmatched] = useState<UnmatchedTransactionItem[]>([]);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selectedStudents, setSelectedStudents] = useState<Record<string, string>>({});
  const [batchResult, setBatchResult] = useState<ImportSchoolpayResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function loadData() {
    const res = await getSchoolpayImportData();
    if (res.error) {
      setStatusMessage(res.error);
      return;
    }
    setUnmatched(res.unmatched);
    setStudents(res.students);
  }

  useEffect(() => {
    let active = true;

    async function loadDataEffect() {
      const res = await getSchoolpayImportData();
      if (!active) return;
      if (res.error) {
        setStatusMessage(res.error);
        return;
      }
      setUnmatched(res.unmatched);
      setStudents(res.students);
    }

    void loadDataEffect();

    return () => {
      active = false;
    };
  }, []);

  function handleCsvUpload(formData: FormData) {
    setStatusMessage(null);
    startTransition(async () => {
      const result = await importSchoolpayCsv(formData);
      setBatchResult(result);
      if (!result.ok && result.error) {
        setStatusMessage(result.error);
      } else {
        setStatusMessage("CSV import completed.");
        await loadData();
      }
    });
  }

  function handleMatch(txId: string) {
    const studentId = selectedStudents[txId];
    if (!studentId) {
      setStatusMessage("Select a student before matching.");
      return;
    }

    setStatusMessage(null);
    startTransition(async () => {
      const res = await matchSchoolpayTransaction(txId, studentId);
      if (!res.ok) {
        setStatusMessage(res.error ?? "Failed to match transaction.");
        return;
      }
      setStatusMessage("Transaction matched and posted to ledger.");
      await loadData();
    });
  }

  return (
    <div className="space-y-6 p-6">
<div>
        <h1 className="text-2xl font-semibold tracking-tight">SchoolPay Import &amp; Reconciliation</h1>
        <p className="text-sm text-muted-foreground">
          Upload SchoolPay CSV exports and manually reconcile unmatched student payments.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload SchoolPay CSV</CardTitle>
          <CardDescription>
            Supports receipt_no, student_payment_code, amount_ugx, channel, and paid_at columns.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleCsvUpload} className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Input name="file" type="file" accept=".csv,text/csv" required disabled={isPending} />
            <Button type="submit" disabled={isPending}>
              {isPending ? "Importing..." : "Import CSV"}
            </Button>
          </form>
          {statusMessage && (
            <p className="mt-3 text-sm text-muted-foreground">{statusMessage}</p>
          )}
        </CardContent>
      </Card>

      {batchResult && (
        <div className="grid gap-4 sm:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total Rows</CardDescription>
              <CardTitle className="text-2xl">{batchResult.totalRows}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Matched</CardDescription>
              <CardTitle className="text-2xl text-emerald-600">{batchResult.matchedRows}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Unmatched</CardDescription>
              <CardTitle className="text-2xl text-amber-600">{batchResult.unmatchedRows}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Duplicates Skipped</CardDescription>
              <CardTitle className="text-2xl">{batchResult.duplicateRows}</CardTitle>
            </CardHeader>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Unmatched Reconciliation Queue</CardTitle>
          <CardDescription>
            Link unmatched SchoolPay receipts to a student to post a credit to their ledger.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Receipt No</TableHead>
                <TableHead>Payment Code</TableHead>
                <TableHead>Amount (UGX)</TableHead>
                <TableHead>Channel</TableHead>
                <TableHead>Paid At</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Match Student</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {unmatched.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground">
                    No unmatched SchoolPay transactions.
                  </TableCell>
                </TableRow>
              ) : (
                unmatched.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-mono text-xs">{tx.schoolpay_receipt_no}</TableCell>
                    <TableCell>{tx.student_payment_code}</TableCell>
                    <TableCell>{Number(tx.amount_ugx).toLocaleString()}</TableCell>
                    <TableCell>{tx.payment_channel ?? "â€”"}</TableCell>
                    <TableCell>{new Date(tx.paid_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">unmatched</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <select
                          className="h-9 rounded-md border bg-background px-2 text-sm"
                          value={selectedStudents[tx.id] ?? ""}
                          onChange={(e) =>
                            setSelectedStudents((prev) => ({
                              ...prev,
                              [tx.id]: e.target.value,
                            }))
                          }
                          disabled={isPending}
                        >
                          <option value="">Select student...</option>
                          {students.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.full_name} ({s.admission_no} - {s.class_level})
                            </option>
                          ))}
                        </select>
                        <Button
                          size="sm"
                          onClick={() => handleMatch(tx.id)}
                          disabled={isPending || !selectedStudents[tx.id]}
                        >
                          Match
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}



