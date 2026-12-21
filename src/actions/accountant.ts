"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import type { Wallet, SchoolExpense, NonFeeIncome } from "@/types/accountant";

const ALLOWED_ROLES = ["director", "headteacher", "bursar", "accountant", "super_admin"];

async function requireFinanceActor() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase.from("profiles").select("school_id, role").eq("id", user.id).single();
  const typedProfile = profile as { school_id?: string; role?: string } | null;
  if (!typedProfile || !typedProfile.school_id || !ALLOWED_ROLES.includes(typedProfile.role || "")) {
    throw new Error("Unauthorized");
  }
  
  return { supabase, school_id: typedProfile.school_id as string, user_id: user.id };
}

export async function ensureDefaultWallets(schoolId: string) {
  const supabase = await createClient();
  const wallets = ['Cash at Office', 'Bank Account', 'MTN MoMo Wallet', 'Airtel Money'];
  
  for (const name of wallets) {
    await supabase.from("finance_wallets").upsert({
      school_id: schoolId,
      name,
      balance: 0
    }, { onConflict: 'school_id, name' });
  }
}

export async function recordSchoolExpense(data: { amount: number, category: string, payment_method: string, wallet_id: string, term: string, description?: string }) {
  try {
    const { supabase, school_id, user_id } = await requireFinanceActor();
    if (!data.amount || data.amount <= 0) return { error: "Amount must be greater than 0" };
    if (!data.wallet_id) return { error: "Wallet is required" };
    if (!data.category) return { error: "Category is required" };
    if (!data.term) return { error: "Term is required" };

    const { error: insertError } = await supabase.from("school_expenses").insert({
      school_id,
      amount: data.amount,
      category: data.category,
      payment_method: data.payment_method,
      wallet_id: data.wallet_id,
      term: data.term,
      description: data.description || "",
      recorded_by: user_id
    });
  if (insertError) return { error: insertError.message };

  const { error: rpcErr } = await supabase.rpc("adjust_finance_wallet_balance", {
    p_wallet_id: data.wallet_id,
    p_delta: -Math.abs(data.amount),
  });
  if (rpcErr) return { error: rpcErr.message || "Failed to debit wallet" };

    revalidatePath("/accountant");
  revalidatePath("/dashboard");
    return { ok: true };
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function recordNonFeeIncome(data: { amount: number, category: string, income_source: 'Uniforms' | 'School Van' | 'Admission Forms' | 'Canteen/Hall Hire', description?: string, received_at?: string, term: string, wallet_id: string }) {
  try {
    const { supabase, school_id, user_id } = await requireFinanceActor();
    if (!data.amount || data.amount <= 0) return { error: "Amount must be greater than 0" };
    if (!data.wallet_id) return { error: "Wallet is required" };
    if (!data.income_source) return { error: "Income source is required" };
    if (!data.term) return { error: "Term is required" };

    const { error: insertError } = await supabase.from("income_entries").insert({
      school_id,
      amount: data.amount,
      category: data.category || data.income_source,
      income_source: data.income_source,
      description: data.description || "",
      received_at: data.received_at || new Date().toISOString().split('T')[0],
      term: data.term,
      wallet_id: data.wallet_id,
      recorded_by: user_id
    });
  if (insertError) return { error: insertError.message };

  const { error: rpcErr } = await supabase.rpc("adjust_finance_wallet_balance", {
    p_wallet_id: data.wallet_id,
    p_delta: Math.abs(data.amount),
  });
  if (rpcErr) return { error: rpcErr.message || "Failed to credit wallet" };

    revalidatePath("/accountant");
  revalidatePath("/dashboard");
    return { ok: true };
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function reverseLedgerEntry({ kind, id, reason }: { kind: 'expense' | 'income', id: string, reason: string }) {
  try {
    const { supabase, school_id } = await requireFinanceActor();
    if (!reason || reason.trim() === "") return { error: "Reversal reason is required" };

    if (kind === 'expense') {
      const { data: expenseData } = await supabase.from("school_expenses").select("*").eq("id", id).eq("school_id", school_id).single();
      const expense = expenseData as SchoolExpense | null;
      if (!expense) return { error: "Expense entry not found" };
      if (expense.is_reversed) return { error: "Entry is already reversed" };

      const { error: updateExp } = await supabase.from("school_expenses").update({
        is_reversed: true,
        reversal_reason: reason
      }).eq("id", id);
      if (updateExp) return { error: updateExp.message };

      const { error: rpcErr } = await supabase.rpc("adjust_finance_wallet_balance", {
        p_wallet_id: expense.wallet_id,
        p_delta: Math.abs(expense.amount),
      });
      if (rpcErr) return { error: rpcErr.message || "Failed to restore wallet balance" };

    } else {
      const { data: incomeData } = await supabase.from("income_entries").select("*").eq("id", id).eq("school_id", school_id).single();
      const income = incomeData as NonFeeIncome | null;
      if (!income) return { error: "Income entry not found" };
      if (income.is_reversed) return { error: "Entry is already reversed" };

      const { error: updateInc } = await supabase.from("income_entries").update({
        is_reversed: true,
        reversal_reason: reason
      }).eq("id", id);
      if (updateInc) return { error: updateInc.message };

      const { error: rpcErr } = await supabase.rpc("adjust_finance_wallet_balance", {
        p_wallet_id: income.wallet_id,
        p_delta: -Math.abs(income.amount),
      });
      if (rpcErr) return { error: rpcErr.message || "Failed to reverse wallet balance" };
    }

    revalidatePath("/accountant");
  revalidatePath("/dashboard");
    return { ok: true };
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function getAccountantLedger(term?: string) {
  const { supabase, school_id } = await requireFinanceActor();
  await ensureDefaultWallets(school_id);

  const [invoicesRes, expensesRes, incomeRes, walletsRes] = await Promise.all([
    supabase.from("fee_invoices").select("term_label").eq("school_id", school_id),
    supabase.from("school_expenses").select("term").eq("school_id", school_id),
    supabase.from("income_entries").select("term").eq("school_id", school_id),
    supabase.from("finance_wallets").select("*").eq("school_id", school_id)
  ]);

  const termsSet = new Set<string>();
  (invoicesRes.data || []).forEach((item: Record<string, unknown>) => {
    if (typeof item.term_label === 'string') termsSet.add(item.term_label);
  });
  (expensesRes.data || []).forEach((item: Record<string, unknown>) => {
    if (typeof item.term === 'string') termsSet.add(item.term);
  });
  (incomeRes.data || []).forEach((item: Record<string, unknown>) => {
    if (typeof item.term === 'string') termsSet.add(item.term);
  });

  const availableTerms = Array.from(termsSet).sort().reverse();
  const currentTerm = term || availableTerms[0] || "Term 1 2026";

  const [termExpenses, termIncome, termPayments] = await Promise.all([
    supabase.from("school_expenses").select("*").eq("school_id", school_id).eq("term", currentTerm).order("created_at", { ascending: false }),
    supabase.from("income_entries").select("*").eq("school_id", school_id).eq("term", currentTerm).order("created_at", { ascending: false }),
    supabase.from("fee_payments").select("*").eq("school_id", school_id).eq("term_label", currentTerm)
  ]);

  const expenses = (termExpenses.data || []) as unknown as SchoolExpense[];
  const incomeEntries = (termIncome.data || []) as unknown as NonFeeIncome[];
  const payments = termPayments.data || [];
  const wallets = (walletsRes.data || []) as unknown as Wallet[];

  const totalTuitionIncome = payments
    .filter((p: Record<string, unknown>) => !p.is_reversed)
    .reduce((sum: number, p: Record<string, unknown>) => sum + (Number(p.amount_ugx) || 0), 0);

  const totalNonFeeIncome = incomeEntries
    .filter((i) => !i.is_reversed)
    .reduce((sum, i) => sum + (Number(i.amount) || 0), 0);

  const totalIncome = totalTuitionIncome + totalNonFeeIncome;

  const totalExpenditure = expenses
    .filter((e) => !e.is_reversed)
    .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  const netSurplusDeficit = totalIncome - totalExpenditure;

  const incomeGroups: Record<string, number> = {
    "Tuition Fees": totalTuitionIncome,
    "Uniforms": 0,
    "School Van": 0,
    "Admission Forms": 0,
    "Canteen/Hall Hire": 0,
  };

  incomeEntries.filter((i) => !i.is_reversed).forEach((i) => {
    const src = i.income_source || "Other";
    incomeGroups[src] = (incomeGroups[src] || 0) + Number(i.amount);
  });

  const expenseGroups: Record<string, number> = {};
  expenses.filter((e) => !e.is_reversed).forEach((e) => {
    const cat = e.category || "General";
    expenseGroups[cat] = (expenseGroups[cat] || 0) + Number(e.amount);
  });

  const combinedEntries = [
    ...payments.map((p: Record<string, unknown>) => ({
      id: String(p.id || ''),
      kind: 'tuition' as const,
      title: `Tuition Fee Collection`,
      category: 'Tuition Fees',
      amount: Number(p.amount_ugx || 0),
      direction: 'credit' as const,
      date: String(p.created_at || ''),
      payment_method: String(p.channel || 'bank'),
      is_reversed: Boolean(p.is_reversed),
      reversal_reason: (p.reversal_reason as string) || null,
      term: String(p.term_label || currentTerm),
    })),
    ...incomeEntries.map((i) => ({
      id: i.id,
      kind: 'income' as const,
      title: i.description || i.income_source,
      category: i.category,
      amount: Number(i.amount),
      direction: 'credit' as const,
      date: i.created_at,
      payment_method: 'bank',
      is_reversed: Boolean(i.is_reversed),
      reversal_reason: i.reversal_reason || null,
      term: i.term,
    })),
    ...expenses.map((e) => ({
      id: e.id,
      kind: 'expense' as const,
      title: e.description || e.category,
      category: e.category,
      amount: Number(e.amount),
      direction: 'debit' as const,
      date: e.created_at,
      payment_method: e.payment_method,
      is_reversed: Boolean(e.is_reversed),
      reversal_reason: e.reversal_reason || null,
      term: e.term,
    }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return {
    availableTerms,
    currentTerm,
    kpis: {
      totalIncome,
      totalExpenditure,
      netSurplusDeficit,
      wallets,
    },
    pl: {
      incomeGroups,
      expenseGroups,
    },
    combinedEntries,
  };
}

