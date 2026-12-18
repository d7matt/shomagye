"use server";

import { createClient } from "@/lib/supabase/server";

const ALLOWED_ROLES = new Set([
  "bursar",
  "accountant",
  "headteacher",
  "director",
  "super_admin",
]);

interface FinanceActorProfile {
  id: string;
  school_id: string;
  role: string;
  is_active: boolean;
}

export async function requireFinanceActor() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error("Unauthorized: Please sign in.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, school_id, role, is_active")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    console.error("FinanceActor Error: Profile not found or query failed.", {
      userId: user.id,
      profileError,
    });
    throw new Error("Unauthorized: Profile not found.");
  }

  const actor = profile as unknown as FinanceActorProfile;
  if (!actor.school_id) {
    console.error("FinanceActor Error: Missing school_id for user.", {
      userId: user.id,
      profile,
    });
    throw new Error("Forbidden: User profile is missing school_id.");
  }

  if (!actor.is_active || !ALLOWED_ROLES.has(actor.role)) {
    console.error("FinanceActor Error: Insufficient permissions.", {
      userId: user.id,
      role: actor.role,
      is_active: actor.is_active,
    });
    throw new Error("Forbidden: Insufficient permissions for payments overview.");
  }

  return { supabase, actor };
}

export interface LedgerTransactionRow {
  id: string;
  created_at: string;
  channel: "schoolpay" | "momo_pay" | "cash" | "bank" | string;
  amount_ugx: number;
  reference_no: string | null;
  payer_name: string | null;
  status: string;
  student_name?: string | null;
  student_admission_no?: string | null;
}

export interface PaymentsOverviewData {
  totalCollected: number;
  channelTotals: {
    schoolpay: number;
    momo_pay: number;
    cash: number;
    bank: number;
  };
  unmatchedSchoolPayCount: number;
  unmatchedMoMoCount: number;
  openInvoicesBalance: number;
  recentTransactions: LedgerTransactionRow[];
  error?: string;
}

export async function getPaymentsOverviewData(): Promise<PaymentsOverviewData> {
  const emptyResult: PaymentsOverviewData = {
    totalCollected: 0,
    channelTotals: { schoolpay: 0, momo_pay: 0, cash: 0, bank: 0 },
    unmatchedSchoolPayCount: 0,
    unmatchedMoMoCount: 0,
    openInvoicesBalance: 0,
    recentTransactions: [],
  };

  try {
    const { supabase, actor } = await requireFinanceActor();

    // Fetch ledger entries for totals and recent transactions
    const { data: ledgerEntries, error: ledgerError } = await supabase
      .from("ledger_entries")
      .select(`
        id,
        created_at,
        channel,
        amount_ugx,
        reference_no,
        payer_name,
        status,
        students (
          full_name,
          admission_no
        )
      `)
      .eq("school_id", actor.school_id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (ledgerError) {
      console.error("Error fetching ledger entries:", ledgerError);
    }

    // Fetch unmatched schoolpay items count
    const { count: unmatchedSchoolPay, error: spCountError } = await supabase
      .from("schoolpay_transactions")
      .select("*", { count: "exact", head: true })
      .eq("school_id", actor.school_id)
      .is("ledger_entry_id", null);

    if (spCountError) {
      console.error("Error counting unmatched schoolpay:", spCountError);
    }

    // Fetch unmatched momo transactions count
    const { count: unmatchedMoMo, error: momoCountError } = await supabase
      .from("momo_transactions")
      .select("*", { count: "exact", head: true })
      .eq("school_id", actor.school_id)
      .is("ledger_entry_id", null)
      .neq("status", "failed");

    if (momoCountError) {
      console.error("Error counting unmatched momo:", momoCountError);
    }

    // Fetch open fee invoices balance
    const { data: invoices, error: invError } = await supabase
      .from("fee_invoices")
      .select("balance_ugx, status")
      .eq("school_id", actor.school_id)
      .in("status", ["pending", "partially_paid", "overdue"]);

    if (invError) {
      console.error("Error fetching fee invoices:", invError);
    }

    let totalCollected = 0;
    const channelTotals = { schoolpay: 0, momo_pay: 0, cash: 0, bank: 0 };

    const formattedTransactions: LedgerTransactionRow[] = (ledgerEntries ?? []).map((entry: Record<string, unknown>) => {
      const amt = Number(entry.amount_ugx ?? 0);
      totalCollected += amt;

      const ch = String(entry.channel ?? "").toLowerCase();
      if (ch === "schoolpay") {
        channelTotals.schoolpay += amt;
      } else if (ch === "momo_pay" || ch === "momo" || ch === "mtn_momo" || ch === "airtel_money") {
        channelTotals.momo_pay += amt;
      } else if (ch === "cash") {
        channelTotals.cash += amt;
      } else if (ch === "bank" || ch === "bank_deposit" || ch === "eft") {
        channelTotals.bank += amt;
      }

      const studentData = entry.students as { full_name?: string | null; admission_no?: string | null } | { full_name?: string | null; admission_no?: string | null }[] | null | undefined;
      const studentObj = Array.isArray(studentData) ? studentData[0] : studentData;

      return {
        id: String(entry.id ?? ""),
        created_at: String(entry.created_at ?? new Date().toISOString()),
        channel: String(entry.channel ?? "cash"),
        amount_ugx: amt,
        reference_no: entry.reference_no as string | null,
        payer_name: entry.payer_name as string | null,
        status: String(entry.status ?? "completed"),
        student_name: studentObj?.full_name ?? null,
        student_admission_no: studentObj?.admission_no ?? null,
      };
    });

    let openInvoicesBalance = 0;
    for (const inv of invoices ?? []) {
      openInvoicesBalance += Number(inv.balance_ugx ?? 0);
    }

    return {
      totalCollected,
      channelTotals,
      unmatchedSchoolPayCount: unmatchedSchoolPay ?? 0,
      unmatchedMoMoCount: unmatchedMoMo ?? 0,
      openInvoicesBalance,
      recentTransactions: formattedTransactions,
    };
  } catch (err: unknown) {
    const error = err as Error;
    if (
      (err as { digest?: string })?.digest?.startsWith("NEXT_") ||
      error?.message?.includes("During prerendering") ||
      error?.message?.includes("NEXT_HTTP_ERROR_FALLBACK") ||
      error?.message?.includes("cookies()")
    ) {
      throw err;
    }
    console.error("getPaymentsOverviewData error:", {
      message: error.message,
      code: (err as { code?: string })?.code,
      details: (err as { details?: unknown })?.details,
    });
    return {
      ...emptyResult,
      error: error.message?.includes("missing school_id")
        ? "Your account is not linked to a school."
        : "Failed to load payments.",
    };
  }
}
