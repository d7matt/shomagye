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
  const { supabase, actor } = await requireFinanceActor();
  if (!actor) throw new Error("Unauthorized: Finance access required.");

  const validated = FeeStructureSchema.parse(data);

  const { error } = await supabase
    .from("fee_structures")
    .insert({
      ...validated,
      school_id: actor.school_id,
    });

  if (error) throw new Error(error.message);
  revalidatePath("/fees");
  return { success: true };
}

export async function toggleFeeStructure(id: string, is_active: boolean) {
  const { supabase, actor } = await requireFinanceActor();
  if (!actor) throw new Error("Unauthorized: Finance access required.");

  const { error } = await supabase
    .from("fee_structures")
    .update({ is_active })
    .eq("id", id)
    .eq("school_id", actor.school_id);

  if (error) throw new Error(error.message);
  revalidatePath("/fees");
  return { success: true };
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

export async function getFeeInvoices(params: { term?: string; status?: string }) {
  const { supabase, actor } = await requireFinanceActor();
  if (!actor) return [];

  let query = supabase
    .from("fee_invoices")
    .select("id, amount_ugx, balance_ugx, status, term_label, students(full_name, admission_no)")
    .eq("school_id", actor.school_id)
    .order("created_at", { ascending: false });

  if (params.term) query = query.eq("term_label", params.term);
  if (params.status) query = query.eq("status", params.status);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data as unknown as FeeInvoiceRow[];
}
