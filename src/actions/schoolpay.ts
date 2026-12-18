"use server";

import { revalidatePath } from "next/cache";
import { parseSchoolpayCsv, type SchoolpayCsvError } from "@/lib/schoolpay/csv";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_ROLES = new Set([
  "bursar",
  "accountant",
  "headteacher",
  "director",
  "super_admin",
]);

interface ActorProfile {
  id: string;
  school_id: string;
  role: string;
  is_active: boolean;
}

async function requireFinanceActor() {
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

  const actor = profile as unknown as ActorProfile;
  if (!actor.is_active || !ALLOWED_ROLES.has(actor.role)) {
    throw new Error("Forbidden: Insufficient permissions for SchoolPay reconciliation.");
  }

  return { supabase, actor };
}

export interface ImportSchoolpayResult {
  ok: boolean;
  error?: string;
  batchId?: string;
  totalRows: number;
  matchedRows: number;
  unmatchedRows: number;
  duplicateRows: number;
  parseErrors: SchoolpayCsvError[];
}

export async function importSchoolpayCsv(formData: FormData): Promise<ImportSchoolpayResult> {
  try {
    const { supabase, actor } = await requireFinanceActor();
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return {
        ok: false,
        error: "Please select a non-empty CSV file.",
        totalRows: 0,
        matchedRows: 0,
        unmatchedRows: 0,
        duplicateRows: 0,
        parseErrors: [],
      };
    }

    const csvText = await file.text();
    const { rows, errors } = parseSchoolpayCsv(csvText);

    if (rows.length === 0) {
      return {
        ok: false,
        error: errors[0]?.message ?? "No valid rows found in CSV.",
        totalRows: 0,
        matchedRows: 0,
        unmatchedRows: 0,
        duplicateRows: 0,
        parseErrors: errors,
      };
    }

    const codes = Array.from(new Set(rows.map((r) => r.studentPaymentCode)));
    const { data: students } = await supabase
      .from("students")
      .select("id, admission_no")
      .eq("school_id", actor.school_id)
      .in("admission_no", codes);

    const studentByCode = new Map<string, string>();
    for (const s of (students ?? []) as Array<{ id: string; admission_no: string }>) {
      studentByCode.set(s.admission_no, s.id);
    }

    const { data: batch, error: batchError } = await supabase
      .from("schoolpay_import_batches")
      .insert({
        school_id: actor.school_id,
        source: "csv_import",
        file_name: file.name,
        uploaded_by: actor.id,
        total_rows: rows.length,
        matched_rows: 0,
        unmatched_rows: 0,
      })
      .select("id")
      .single();

    if (batchError || !batch) {
      return {
        ok: false,
        error: batchError?.message ?? "Failed to create import batch.",
        totalRows: rows.length,
        matchedRows: 0,
        unmatchedRows: 0,
        duplicateRows: 0,
        parseErrors: errors,
      };
    }

    const batchId = (batch as { id: string }).id;
    let matchedRows = 0;
    let unmatchedRows = 0;
    let duplicateRows = 0;

    for (const row of rows) {
      const studentId = studentByCode.get(row.studentPaymentCode) ?? null;
      const reconciliationStatus = studentId ? "matched" : "unmatched";

      const { error: insertError } = await supabase.from("schoolpay_transactions").insert({
        school_id: actor.school_id,
        batch_id: batchId,
        schoolpay_receipt_no: row.schoolpayReceiptNo,
        student_payment_code: row.studentPaymentCode,
        student_id: studentId,
        amount_ugx: row.amountUgx,
        payment_channel: row.paymentChannel,
        paid_at: row.paidAt,
        reconciliation_status: reconciliationStatus,
        raw_payload: row.raw,
      });

      if (insertError) {
        if (insertError.code === "23505") {
          duplicateRows++;
          continue;
        }
        return {
          ok: false,
          error: insertError.message,
          batchId,
          totalRows: rows.length,
          matchedRows,
          unmatchedRows,
          duplicateRows,
          parseErrors: errors,
        };
      }

      if (studentId) {
        matchedRows++;
      } else {
        unmatchedRows++;
      }
    }

    await supabase
      .from("schoolpay_import_batches")
      .update({
        matched_rows: matchedRows,
        unmatched_rows: unmatchedRows,
      })
      .eq("id", batchId);

    revalidatePath("/bursar/payments/schoolpay-import");

    return {
      ok: true,
      batchId,
      totalRows: rows.length,
      matchedRows,
      unmatchedRows,
      duplicateRows,
      parseErrors: errors,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to import SchoolPay CSV.",
      totalRows: 0,
      matchedRows: 0,
      unmatchedRows: 0,
      duplicateRows: 0,
      parseErrors: [],
    };
  }
}

export async function matchSchoolpayTransaction(
  txId: string,
  studentId: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase, actor } = await requireFinanceActor();

    const { data: txData, error: txError } = await supabase
      .from("schoolpay_transactions")
      .select("id, school_id, schoolpay_receipt_no, amount_ugx, reconciliation_status, ledger_entry_id")
      .eq("id", txId)
      .eq("school_id", actor.school_id)
      .single();

    if (txError || !txData) {
      return { ok: false, error: "SchoolPay transaction not found." };
    }

    const tx = txData as {
      id: string;
      school_id: string;
      schoolpay_receipt_no: string;
      amount_ugx: number;
      reconciliation_status: string;  ledger_entry_id?: string | null;
    };

    if (tx.reconciliation_status === "matched" || tx.ledger_entry_id) {
      return { ok: false, error: "Transaction is already matched." };
    }

    const { data: openInvoices } = await supabase
      .from("fee_invoices")
      .select("id, balance_ugx")
      .eq("school_id", actor.school_id)
      .eq("student_id", studentId)
      .in("status", ["pending", "partial"])
      .gt("balance_ugx", 0)
      .order("created_at", { ascending: true })
      .limit(1);

    const targetInvoice = (openInvoices?.[0] ?? null) as { id: string; balance_ugx: number } | null;

    const { data: ledgerEntry, error: ledgerError } = await supabase
      .from("ledger_entries")
      .insert({
        school_id: actor.school_id,
        student_id: studentId,
        invoice_id: targetInvoice?.id ?? null,
        channel: "schoolpay",
        direction: "credit",
        amount_ugx: tx.amount_ugx,
        reference: tx.schoolpay_receipt_no,
        recorded_by: actor.id,
      })
      .select("id")
      .single();

    if (ledgerError || !ledgerEntry) {
      return { ok: false, error: ledgerError?.message ?? "Failed to record ledger credit." };
    }

    if (targetInvoice) {
      const nextBalance = Math.max(0, Number(targetInvoice.balance_ugx) - Number(tx.amount_ugx));
      const nextStatus = nextBalance === 0 ? "paid" : "partial";
      await supabase
        .from("fee_invoices")
        .update({ balance_ugx: nextBalance, status: nextStatus })
        .eq("id", targetInvoice.id);
    }

    const { error: updateTxError } = await supabase
      .from("schoolpay_transactions")
      .update({
        student_id: studentId,
        reconciliation_status: "matched",
        ledger_entry_id: (ledgerEntry as { id: string }).id,
      })
      .eq("id", tx.id);

    if (updateTxError) {
      return { ok: false, error: updateTxError.message };
    }

    revalidatePath("/bursar/payments/schoolpay-import");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to match transaction.",
    };
  }
}

export interface UnmatchedTransactionItem {
  id: string;
  schoolpay_receipt_no: string;
  student_payment_code: string;
  amount_ugx: number;
  payment_channel: string | null;
  paid_at: string;
}

export interface StudentOption {
  id: string;
  admission_no: string;
  full_name: string;
  class_level: string;
}

export async function getSchoolpayImportData(): Promise<{
  unmatched: UnmatchedTransactionItem[];
  students: StudentOption[];
  error?: string;
}> {
  try {
    const { supabase, actor } = await requireFinanceActor();

    const [{ data: unmatched }, { data: students }] = await Promise.all([
      supabase
        .from("schoolpay_transactions")
        .select("id, schoolpay_receipt_no, student_payment_code, amount_ugx, payment_channel, paid_at")
        .eq("school_id", actor.school_id)
        .eq("reconciliation_status", "unmatched")
        .order("paid_at", { ascending: false })
        .limit(50),
      supabase
        .from("students")
        .select("id, admission_no, full_name, class_level")
        .eq("school_id", actor.school_id)
        .order("full_name", { ascending: true })
        .limit(200),
    ]);

    return {
      unmatched: (unmatched ?? []) as UnmatchedTransactionItem[],
      students: (students ?? []) as StudentOption[],
    };
  } catch (err) {
    return {
      unmatched: [],
      students: [],
      error: err instanceof Error ? err.message : "Failed to load SchoolPay data.",
    };
  }
}
