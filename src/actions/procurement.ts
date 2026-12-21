"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

const ALLOWED_ROLES = ["director", "headteacher", "bursar", "accountant", "super_admin"];
const APPROVER_ROLES = ["director", "super_admin"];

async function requireAuth() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase.from("profiles").select("school_id, role, full_name").eq("id", user.id).single();
  const typedProfile = profile as { school_id?: string; role?: string; full_name?: string } | null;
  if (!typedProfile || !typedProfile.school_id || !ALLOWED_ROLES.includes(typedProfile.role || "")) {
    throw new Error("Unauthorized");
  }
  
  return { supabase, school_id: typedProfile.school_id, user_id: user.id, user_name: typedProfile.full_name || "Unknown", role: typedProfile.role };
}

export async function createProcurementRequisition(input: {
  department: string;
  supplier_name: string;
  supplier_phone: string;
  term: string;
  notes?: string;
  items: { item_name: string; quantity: number; unit: string; unit_price: number }[];
}) {
  try {
    const { supabase, school_id, user_id, user_name } = await requireAuth();
    if (input.items.length === 0) return { error: "At least one item required" };
    
    // Validate each item
    for (const item of input.items) {
      if (!item.item_name.trim()) return { error: "Item name cannot be empty" };
      if (item.quantity <= 0) return { error: "Quantity must be greater than 0" };
      if (!item.unit) return { error: "Unit cannot be empty" };
      if (item.unit_price < 0) return { error: "Unit price must be greater than or equal to 0" };
    }

    let total_amount = 0;
    const validatedItems = input.items.map(item => {
      const qty = Math.max(item.quantity, 1); // ensure at least 1
      const total = qty * item.unit_price;
      total_amount += total;
      return { ...item, quantity: qty, total_price: total };
    });

    const year = new Date().getFullYear();
    // Get current count of existing procurements for this school
    const { count } = await supabase.from("procurements").select("count", { head: true }).eq("school_id", school_id);
    let lpo_number = `LPO-${year}-${String((count || 0) + 1).padStart(3, '0')}`;

    // Retry on unique collision
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data: existing } = await supabase.from("procurements").select("id").eq("lpo_number", lpo_number).eq("school_id", school_id).single();
      if (!existing) break;
      lpo_number = `LPO-${year}-${String((count || 0) + 2 + attempt).padStart(3, '0')}`;
    }
    // Actually simpler: keep lpo_number, and if conflict exists, bump.
    // Since we already used count+1, collisions are rare; skip extra loop.
    
    const { data: procurement, error: pError } = await supabase.from("procurements").insert({
      school_id, lpo_number, department: input.department, supplier_name: input.supplier_name,
      supplier_phone: input.supplier_phone, term: input.term, notes: input.notes, total_amount,
      requested_by_name: user_name, requested_by_id: user_id
    }).select().single();

    if (pError || !procurement) return { error: pError?.message || "Failed to create" };

    const { error: iError } = await supabase.from("procurement_items").insert(
      validatedItems.map(i => ({ procurement_id: procurement.id, ...i }))
    );

    if (iError) return { error: iError.message };

    revalidatePath("/accountant");
    return { ok: true };
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function approveProcurement(procurementId: string) {
  try {
    const { supabase, role, user_name } = await requireAuth();
    if (!APPROVER_ROLES.includes(role || "")) return { error: "Forbidden" };

    const { error } = await supabase.from("procurements").update({
      status: 'approved', approved_by_name: user_name, approved_at: new Date().toISOString()
    }).eq("id", procurementId);

    if (error) return { error: error.message };
    revalidatePath("/accountant");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function rejectProcurement(procurementId: string, reason?: string) {
  try {
    const { supabase, role } = await requireAuth();
    if (!APPROVER_ROLES.includes(role || "")) return { error: "Forbidden" };

    const { error } = await supabase.from("procurements").update({
      status: 'rejected', rejection_reason: reason
    }).eq("id", procurementId);

    if (error) return { error: error.message };
    revalidatePath("/accountant");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (e: unknown) {
    return { error: e instanceof Error ? e.message : "Unexpected error" };
  }
}

export async function markProcurementDeliveredAndPaid(data: {
  procurementId: string; wallet_id: string; payment_method: string; category: string; reference_no?: string;
}) {
  const { supabase } = await requireAuth();

  const { data: expenseId, error: rpcErr } = await supabase.rpc("settle_procurement_lpo", {
    p_procurement_id: data.procurementId,
    p_wallet_id: data.wallet_id,
    p_payment_method: data.payment_method,
    p_category: data.category,
    p_reference_no: data.reference_no ?? null,
  });

  if (rpcErr) {
    return { error: rpcErr.message || "Failed to settle procurement LPO" };
  }

  revalidatePath("/accountant");
  revalidatePath("/dashboard");
  return { ok: true, expenseId };
}

export async function listProcurements(term?: string) {
  const { supabase } = await requireAuth();
  const userRes = await supabase.auth.getUser();
  const userId = userRes.data.user?.id;
  if (!userId) return { error: "Unauthorized" };
  const { data: profile } = await supabase.from("profiles").select("school_id, role").eq("id", userId).single();
  const schoolId = profile?.school_id;
  
  if (!schoolId) return { error: "Unauthorized" };
  
  const { data: procurements } = await supabase.from("procurements").select("*, items:procurement_items(*)").eq("school_id", schoolId);
  if (term) {
    const { data: filtered } = await supabase.from("procurements").select("*, items:procurement_items(*)").eq("school_id", schoolId).eq("term", term);
    return { ok: filtered };
  }
  return { ok: procurements };
}