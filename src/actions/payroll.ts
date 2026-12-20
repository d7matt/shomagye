"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { calculateUgandaPayroll } from "@/lib/uganda-payroll";
import type { PayrollRunRecord, PayrollItemRecord } from "@/types/payroll";

const ALLOWED_ROLES = ["director", "headteacher", "bursar", "accountant", "super_admin"];
const DIRECTOR_ROLES = ["director", "super_admin"];

async function requirePayrollActor() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase.from("profiles").select("school_id, role").eq("id", user.id).single();
  const typedProfile = profile as { school_id?: string; role?: string } | null;
  if (!typedProfile || !typedProfile.school_id || !ALLOWED_ROLES.includes(typedProfile.role || "")) {
    throw new Error("Unauthorized");
  }

  return { supabase, school_id: typedProfile.school_id as string, user_id: user.id, role: typedProfile.role as string };
}

export async function getPayrollWorkspace(term: string, monthLabel: string) {
  try {
    const { supabase, school_id, role } = await requirePayrollActor();

    const [staffRes, runRes, walletsRes, invoicesRes, expensesRes, incomeRes] = await Promise.all([
      supabase.from("staff_members").select("*").eq("school_id", school_id).eq("status", "active"),
      supabase.from("payroll_runs").select("*, items:payroll_items(*)").eq("school_id", school_id).eq("term", term).eq("month_label", monthLabel).maybeSingle(),
      supabase.from("finance_wallets").select("*").eq("school_id", school_id),
      supabase.from("fee_invoices").select("term_label").eq("school_id", school_id),
      supabase.from("school_expenses").select("term").eq("school_id", school_id),
      supabase.from("income_entries").select("term").eq("school_id", school_id),
    ]);

    const termsSet = new Set<string>();
    (invoicesRes.data || []).forEach((i: Record<string, unknown>) => { if (typeof i.term_label === 'string') termsSet.add(i.term_label); });
    (expensesRes.data || []).forEach((e: Record<string, unknown>) => { if (typeof e.term === 'string') termsSet.add(e.term); });
    (incomeRes.data || []).forEach((inc: Record<string, unknown>) => { if (typeof inc.term === 'string') termsSet.add(inc.term); });
    termsSet.add(term);
    const availableTerms = Array.from(termsSet).sort().reverse();

    return {
      ok: true,
      staff: staffRes.data || [],
      payrollRun: (runRes.data as unknown as PayrollRunRecord) || null,
      wallets: walletsRes.data || [],
      availableTerms,
      userRole: role,
    };
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function saveDraftPayrollRun({
  term,
  monthLabel,
  items,
}: {
  term: string;
  monthLabel: string;
  items: Array<{ staff_id: string; basic_salary: number; allowances: number }>;
}) {
  try {
    const { supabase, school_id } = await requirePayrollActor();
    if (!term || !monthLabel) return { error: "Term and month label are required" };

    let totalGross = 0;
    let totalNssfEmployee = 0;
    let totalNssfEmployer = 0;
    let totalPaye = 0;
    let totalNet = 0;

    const computedItems: PayrollItemRecord[] = items.map((item) => {
      const calc = calculateUgandaPayroll(item.basic_salary, item.allowances);
      totalGross += calc.grossPay;
      totalNssfEmployee += calc.nssfEmployee;
      totalNssfEmployer += calc.nssfEmployer;
      totalPaye += calc.payeTax;
      totalNet += calc.netPay;

      return {
        staff_id: item.staff_id,
        basic_salary: Number(item.basic_salary || 0),
        allowances: Number(item.allowances || 0),
        gross_pay: calc.grossPay,
        nssf_employee: calc.nssfEmployee,
        nssf_employer: calc.nssfEmployer,
        paye_tax: calc.payeTax,
        net_pay: calc.netPay,
      };
    });

    // Check existing run
    const { data: existingRun } = await supabase
      .from("payroll_runs")
      .select("id, status")
      .eq("school_id", school_id)
      .eq("term", term)
      .eq("month_label", monthLabel)
      .maybeSingle();

    if (existingRun && existingRun.status === 'paid') {
      return { error: "Cannot modify a payroll run that has already been paid." };
    }

    let runId = existingRun?.id;

    if (runId) {
      const { error: updateRunErr } = await supabase.from("payroll_runs").update({
        status: 'draft',
        total_gross: totalGross,
        total_nssf_employee: totalNssfEmployee,
        total_nssf_employer: totalNssfEmployer,
        total_paye: totalPaye,
        total_net: totalNet,
      }).eq("id", runId);
      if (updateRunErr) return { error: updateRunErr.message };

      // Replace items
      await supabase.from("payroll_items").delete().eq("run_id", runId);
    } else {
      const { data: newRun, error: insertRunErr } = await supabase.from("payroll_runs").insert({
        school_id,
        term,
        month_label: monthLabel,
        status: 'draft',
        total_gross: totalGross,
        total_nssf_employee: totalNssfEmployee,
        total_nssf_employer: totalNssfEmployer,
        total_paye: totalPaye,
        total_net: totalNet,
      }).select("id").single();

      if (insertRunErr || !newRun) return { error: insertRunErr?.message || "Failed to create payroll run" };
      runId = newRun.id;
    }

    const itemsWithRunId = computedItems.map((item) => ({
      ...item,
      run_id: runId,
    }));

    const { error: insertItemsErr } = await supabase.from("payroll_items").insert(itemsWithRunId);
    if (insertItemsErr) return { error: insertItemsErr.message };

    revalidatePath("/accountant");
  revalidatePath("/dashboard");
    return { ok: true, runId };
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function postAndMarkPayrollPaid({
  runId,
  walletId,
  paymentMethod,
}: {
  runId: string;
  walletId: string;
  paymentMethod: string;
}) {
  try {
    const { supabase, school_id, role } = await requirePayrollActor();

    if (!DIRECTOR_ROLES.includes(role)) {
      return { ok: false, error: "Requires Director sign-off" };
    }

    if (!runId || !walletId || !paymentMethod) {
      return { error: "Missing required payment parameters" };
    }

    const { data: runData, error: runErr } = await supabase
      .from("payroll_runs")
      .select("*, items:payroll_items(*)")
      .eq("id", runId)
      .eq("school_id", school_id)
      .single();

    if (runErr || !runData) return { error: "Payroll run not found" };
    const run = runData as unknown as PayrollRunRecord & { month_label: string };

    if (run.status === 'paid') {
      return { error: "Payroll run is already paid" };
    }

    const totalGross = Number(run.total_gross || 0);
    const totalNssfEmployer = Number(run.total_nssf_employer || 0);
    const totalDeductionFromWallet = totalGross + totalNssfEmployer;

    const { data: walletData, error: walletErr } = await supabase
      .from("finance_wallets")
      .select("balance")
      .eq("id", walletId)
      .single();

    if (walletErr || !walletData) return { error: "Wallet not found" };
    const walletBalance = Number(walletData.balance || 0);

    if (walletBalance < totalDeductionFromWallet) {
      return { error: `Insufficient funds in selected wallet. Required: UGX ${totalDeductionFromWallet.toLocaleString()}, Available: UGX ${walletBalance.toLocaleString()}` };
    }

    const { error: rpcErr } = await supabase.rpc("post_payroll_run_paid", {
    p_run_id: runId,
    p_wallet_id: walletId,
    p_payment_method: paymentMethod,
  });

  if (rpcErr) {
    return { ok: false, error: rpcErr.message || "Failed to post payroll run" };
  }

  revalidatePath("/accountant");
  revalidatePath("/dashboard");
    return { ok: true };
  } catch (e: unknown) {
    return { ok: false, error: e instanceof Error ? e.message : "Unexpected error" };
  }
}




