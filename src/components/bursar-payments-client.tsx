"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { getPaymentsOverviewData, type PaymentsOverviewData } from "@/actions/payments";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatUGX } from "@/lib/formatters";
import { StatusBadge } from "@/components/status-badge";
import { Skeleton } from "@/components/ui/skeleton";

interface BursarPaymentsClientProps {
  initialData: PaymentsOverviewData;
}

export function BursarPaymentsClient({ initialData }: BursarPaymentsClientProps) {
  const [data, setData] = useState<PaymentsOverviewData>(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialData.error || null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [channelFilter, setChannelFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const [isPending, startTransition] = useTransition();

  const loadData = () => {
    startTransition(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getPaymentsOverviewData();
        if (res.error) {
          setError(res.error);
        }
        setData(res);
      } catch (err: unknown) {
        setError((err as Error)?.message ?? "Failed to load payments.");
      } finally {
        setLoading(false);
      }
    });
  };

  const formatUgx = (amount: number) => {
    return <span className="tabular-nums">{formatUGX(amount)}</span>;
  };

  const filteredTransactions = (data?.recentTransactions ?? []).filter((tx) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      !query ||
      (tx.payer_name && tx.payer_name.toLowerCase().includes(query)) ||
      (tx.reference_no && tx.reference_no.toLowerCase().includes(query)) ||
      (tx.student_name && tx.student_name.toLowerCase().includes(query)) ||
      (tx.student_admission_no && tx.student_admission_no.toLowerCase().includes(query));

    const matchesChannel =
      channelFilter === "all" ||
      (channelFilter === "schoolpay" && tx.channel.toLowerCase() === "schoolpay") ||
      (channelFilter === "momo" && (tx.channel.toLowerCase().includes("momo") || tx.channel.toLowerCase().includes("mtn") || tx.channel.toLowerCase().includes("airtel"))) ||
      (channelFilter === "cash" && tx.channel.toLowerCase() === "cash") ||
      (channelFilter === "bank" && (tx.channel.toLowerCase() === "bank" || tx.channel.toLowerCase().includes("eft")));

    const matchesStatus = statusFilter === "all" || tx.status.toLowerCase() === statusFilter.toLowerCase();

    return matchesSearch && matchesChannel && matchesStatus;
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Payments & Reconciliation</h1>
          <p className="text-sm text-muted-foreground">
            Manage school fee collections, unified ledger transactions, and automated channel reconciliation queues.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/bursar/payments/schoolpay-import">
            <Button variant="outline">SchoolPay Import</Button>
          </Link>
          <Link href="/bursar/payments/schoolpay-import">
            <Button>MoMo Review Queue</Button>
          </Link>
          <Button variant="ghost" onClick={loadData} disabled={loading || isPending}>
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-destructive bg-destructive/10">
          <CardContent className="pt-6">
            <p className="text-sm font-medium text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground truncate">Total Collected (UGX)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground truncate">
              {loading || isPending ? <Skeleton className="h-8 w-24" /> : formatUgx(data?.totalCollected ?? 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1 truncate">Unified ledger collections</p>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground truncate">Channel Split</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm font-medium space-y-1">
              <div className="flex justify-between truncate">
                <span className="text-muted-foreground truncate">SchoolPay:</span>
                <span className="font-semibold truncate">{formatUgx(data?.channelTotals.schoolpay ?? 0)}</span>
              </div>
              <div className="flex justify-between truncate">
                <span className="text-muted-foreground truncate">MoMo Pay:</span>
                <span className="font-semibold truncate">{formatUgx(data?.channelTotals.momo_pay ?? 0)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground truncate">Open Balances</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground truncate">
              {loading || isPending ? <Skeleton className="h-8 w-24" /> : formatUgx(data?.openInvoicesBalance ?? 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1 truncate">Outstanding fee invoices</p>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground truncate">Unmatched Queues</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              <Badge variant="outline" className="text-xs truncate">
                SchoolPay: {data?.unmatchedSchoolPayCount ?? 0}
              </Badge>
              <Badge variant="outline" className="text-xs truncate">
                MoMo: {data?.unmatchedMoMoCount ?? 0}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2 truncate">Requires manual reconciliation</p>
          </CardContent>
        </Card>
      </div>

      {/* Transactions Table Section */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Unified Transactions</CardTitle>
          <CardDescription>Browse recent payments across SchoolPay, Mobile Money, Cash, and Bank deposits.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-4">
            <div className="flex flex-1 items-center space-x-2">
              <Input
                placeholder="Search payer, reference, student..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="all">All Channels</option>
                <option value="schoolpay">SchoolPay</option>
                <option value="momo">Mobile Money</option>
                <option value="cash">Cash</option>
                <option value="bank">Bank Deposit</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus:outline-none focus:ring-1 focus:ring-ring"
              >
                <option value="all">All Statuses</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="reconciled">Reconciled</option>
              </select>
            </div>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Payer / Student</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Amount (UGX)</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading || isPending ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={6}><Skeleton className="h-6 w-full" /></TableCell>
                    </TableRow>
                  ))
                ) : filteredTransactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      No matching payments found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTransactions.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell className="whitespace-nowrap text-sm">
                        {new Date(tx.created_at).toLocaleDateString()} {new Date(tx.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="capitalize">
                          {tx.channel}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{tx.payer_name || tx.student_name || "Unknown Payer"}</div>
                        {tx.student_admission_no && (
                          <div className="text-xs text-muted-foreground">Adm: {tx.student_admission_no}</div>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {tx.reference_no || "-"}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatUgx(tx.amount_ugx)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status={tx.status === "completed" || tx.status === "reconciled" ? "success" : "warning"}
                          label={tx.status}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
