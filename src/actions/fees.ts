"use server";

import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";

const ALLOWED_ROLES = new Set(["bursar", "accountant", "headteacher", "director", "super_admin"]);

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
    return { supabase, actor: null };
  }

  const actor = profile as unknown as FinanceActorProfile;
  if (!actor.school_id) {
    return { supabase, actor: null };
  }

  if (!actor.is_active || !ALLOWED_ROLES.has(actor.role)) {
    return { supabase, actor: null };
  }

  return { supabase, actor };
}

export interface FeeStructure {
  id: string;
  name: string;
  amount_ugx: number;
  term_label: string;
  is_active: boolean;
  school_id: string;
  created_at: string;
  updated_at: string;
}

export async function getFeeStructures() {
  const { supabase, actor } = await requireFinanceActor();
  if (!actor) return [];

  const { data, error } = await supabase
    .from("fee_structures")
    .select("*")
    .eq("school_id", actor.school_id)
    .order("term_label", { ascending: false });

  if (error) throw new Error(error.message);
  return data as unknown as FeeStructure[];
}

const FeeStructureSchema = z.object({
  name: z.string().min(1),
  amount_ugx: z.coerce.number().int().positive(),
  term_label: z.string().min(1),
  is_active: z.boolean().default(true),
});

export async function createFeeStructure(data: z.infer<typeof FeeStructureSchema>) {
  try {
    const { supabase, actor } = await requireFinanceActor();
    if (!actor) return { error: "Unauthorized: Finance access required." };

    const validated = FeeStructureSchema.parse(data);

    const { error } = await supabase
      .from("fee_structures")
      .insert({
        ...validated,
        school_id: actor.school_id,
      });

    if (error) return { error: error.message };
    revalidatePath("/fees");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "An unexpected error occurred." };
  }
}

export async function toggleFeeStructure(id: string, is_active: boolean) {
  try {
    const { supabase, actor } = await requireFinanceActor();
    if (!actor) return { error: "Unauthorized: Finance access required." };

    const { error } = await supabase
      .from("fee_structures")
      .update({ is_active })
      .eq("id", id)
      .eq("school_id", actor.school_id);

    if (error) return { error: error.message };
    revalidatePath("/fees");
    return { success: true, is_active };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "An unexpected error occurred." };
  }
}

export interface FeeInvoiceRow {
  id: string;
  amount_ugx: number;
  balance_ugx: number;
  status: string;
  term_label: string;
  students: {
    full_name: string;
    admission_no: string;
  } | null;
}

interface RawFeeInvoice {
  id: string;
  amount_ugx: number;
  balance_ugx: number;
  status: string;
  term_label: string;
  student_id: string | null;
}

export async function getFeeInvoices(params: { term?: string; status?: string }) {
  const { supabase, actor } = await requireFinanceActor();
  if (!actor) return [];

  let query = supabase
    .from("fee_invoices")
    .select("id, amount_ugx, balance_ugx, status, term_label, student_id")
    .eq("school_id", actor.school_id)
    .order("created_at", { ascending: false });

  if (params.term) query = query.eq("term_label", params.term);
  if (params.status) query = query.eq("status", params.status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const invoices = (data || []) as unknown as RawFeeInvoice[];
  if (invoices.length === 0) return [];

  const studentIds = Array.from(new Set(invoices.map((inv) => inv.student_id).filter(Boolean))) as string[];
  
  const studentsMap = new Map<string, { full_name: string; admission_no: string }>();
  if (studentIds.length > 0) {
    const { data: studentsData } = await supabase
      .from("students")
      .select("id, full_name, admission_no")
      .in("id", studentIds);
    
    if (studentsData) {
      for (const s of studentsData as Array<{ id: string; full_name: string; admission_no: string }>) {
        studentsMap.set(s.id, { full_name: s.full_name, admission_no: s.admission_no });
      }
    }
  }

  return invoices.map((inv) => ({
    id: inv.id,
    amount_ugx: inv.amount_ugx,
    balance_ugx: inv.balance_ugx,
    status: inv.status,
    term_label: inv.term_label,
    students: inv.student_id ? studentsMap.get(inv.student_id) || null : null,
  })) as unknown as FeeInvoiceRow[];
}
