"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_ROLES = new Set([
  "bursar",
  "accountant",
  "headteacher",
  "director",
  "super_admin",
]);

export interface FinanceActorProfile {
  id: string;
  school_id: string;
  role: string;
  is_active: boolean;
}

export interface MomoQueueTransactionItem {
  id: string;
  provider: "mtn_momo" | "airtel_money" | string;
  merchant_code: string;
  external_ref: string;
  payer_phone: string | null;
  amount_ugx: number;
  status: string;
  paid_at: string | null;
  created_at: string;
  student_id: string | null;
  ledger_entry_id: string | null;
}

export interface StudentLookupOption {
  id: string;
  admission_no: string;
  full_name: string;
  class_level: string;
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
    throw new Error("Unauthorized: Profile not found.");
  }

  const actor = profile as unknown as FinanceActorProfile;
  if (!actor.is_active || !ALLOWED_ROLES.has(actor.role)) {
    throw new Error("Forbidden: Insufficient permissions for MoMo operations.");
  }

  return { supabase, actor };
}

export async function getMomoQueueData(): Promise<{
  unmatched: MomoQueueTransactionItem[];
  students: StudentLookupOption[];
  error?: string;
}> {
  try {
    const { supabase, actor } = await requireFinanceActor();

    const [{ data: unmatched, error: txError }, { data: students, error: studentError }] =
      await Promise.all([
        supabase
          .from("momo_transactions")
          .select(
            "id, provider, merchant_code, external_ref, payer_phone, amount_ugx, status, paid_at, created_at, student_id, ledger_entry_id",
          )
          .eq("school_id", actor.school_id)
          .is("ledger_entry_id", null)
          .neq("status", "failed")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("students")
          .select("id, admission_no, full_name, class_level")
          .eq("school_id", actor.school_id)
          .order("full_name", { ascending: true })
          .limit(200),
      ]);

    if (txError) {
      return { unmatched: [], students: [], error: txError.message };
    }
    if (studentError) {
      return { unmatched: [], students: [], error: studentError.message };
    }

    return {
      unmatched: (unmatched ?? []) as MomoQueueTransactionItem[],
      students: (students ?? []) as StudentLookupOption[],
    };
  } catch (err) {
    return {
      unmatched: [],
      students: [],
      error: err instanceof Error ? err.message : "Failed to load MoMo queue data.",
    };
  }
}

export async function matchMomoTransaction(
  txId: string,
  studentId: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase, actor } = await requireFinanceActor();

    // Verify student belongs to this school
    const { data: student, error: studentError } = await supabase
      .from("students")
      .select("id, admission_no")
      .eq("id", studentId)
      .eq("school_id", actor.school_id)
      .single();

    if (studentError || !student) {
      return { ok: false, error: "Student not found in this school." };
    }

    // Compare-and-swap check: ensure status !== 'matched' and ledger_entry_id IS NULL
    const { data: txData, error: txError } = await supabase
      .from("momo_transactions")
      .select("id, school_id, external_ref, amount_ugx, status, ledger_entry_id")
      .eq("id", txId)
      .eq("school_id", actor.school_id)
      .single();

    if (txError || !txData) {
      return { ok: false, error: "MoMo transaction not found." };
    }

    const tx = txData as {
      id: string;
      school_id: string;
      external_ref: string;
      amount_ugx: number;
      status: string;
      ledger_entry_id?: string | null;
    };

    if (tx.status === "matched" || tx.ledger_entry_id) {
      return { ok: false, error: "Transaction is already matched." };
    }

    // Find oldest open fee invoice for student
    const { data: openInvoices } = await supabase
      .from("fee_invoices")
      .select("id, balance_ugx")
      .eq("school_id", actor.school_id)
      .eq("student_id", studentId)
      .in("status", ["pending", "partial"])
      .gt("balance_ugx", 0)
      .order("created_at", { ascending: true })
      .limit(1);

    const targetInvoice = (openInvoices?.[0] ?? null) as {
      id: string;
      balance_ugx: number;
    } | null;

    // Insert credit ledger entry (channel: 'momo_pay')
    const { data: ledgerEntry, error: ledgerError } = await supabase
      .from("ledger_entries")
      .insert({
        school_id: actor.school_id,
        student_id: studentId,
        invoice_id: targetInvoice?.id ?? null,
        channel: "momo_pay",
        direction: "credit",
        amount_ugx: tx.amount_ugx,
        reference: tx.external_ref,
        recorded_by: actor.id,
      })
      .select("id")
      .single();

    if (ledgerError || !ledgerEntry) {
      return {
        ok: false,
        error: ledgerError?.message ?? "Failed to record ledger credit.",
      };
    }

    // Clamp oldest open invoice balance at 0 and update status
    if (targetInvoice) {
      const nextBalance = Math.max(
        0,
        Number(targetInvoice.balance_ugx) - Number(tx.amount_ugx),
      );
      const nextStatus = nextBalance === 0 ? "paid" : "partial";

      await supabase
        .from("fee_invoices")
        .update({ balance_ugx: nextBalance, status: nextStatus })
        .eq("id", targetInvoice.id);
    }

    // Link ledger_entry_id and student_id, and update status to matched
    const { error: updateTxError } = await supabase
      .from("momo_transactions")
      .update({
        student_id: studentId,
        status: "matched",
        ledger_entry_id: (ledgerEntry as { id: string }).id,
      })
      .eq("id", tx.id)
      .is("ledger_entry_id", null);

    if (updateTxError) {
      return { ok: false, error: updateTxError.message };
    }

    revalidatePath("/bursar/payments");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to match MoMo transaction.",
    };
  }
}
