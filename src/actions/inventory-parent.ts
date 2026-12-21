"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

import { assertRole } from "@/lib/auth/guards";
async function getSchoolContext() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data: profile } = await supabase
    .from("profiles")
    .select("school_id, role")
    .eq("id", user.id)
    .single();

  if (!profile?.school_id) throw new Error("School profile not found");
  return { supabase, schoolId: profile.school_id as string };
}

export async function addStoreItemAction(payload: {
  name: string;
  category: "Kitchen & Food" | "Stationery & Exams" | "Uniforms & Sports" | "Maintenance & Lab";
  unit: string;
  initialQty: number;
  reorderLevel: number;
  unitCostUgx: number;
}) {
  await assertRole(["super_admin", "director", "headteacher", "accountant", "procurement"]);
  const { supabase, schoolId } = await getSchoolContext();
  const { error } = await supabase.from("store_items").insert({
    school_id: schoolId,
    name: payload.name.trim(),
    category: payload.category,
    unit: payload.unit.trim(),
    current_qty: payload.initialQty,
    reorder_level: payload.reorderLevel,
    unit_cost_ugx: payload.unitCostUgx,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/inventory");
}

export async function recordStoreMovementAction(payload: {
  itemId: string;
  movementType: "in" | "out";
  quantity: number;
  issuedToOrSource: string;
  notes?: string;
}) {
  await assertRole(["super_admin", "director", "headteacher", "accountant", "procurement"]);
  const { supabase, schoolId } = await getSchoolContext();

  const { data: item, error: fetchErr } = await supabase
    .from("store_items")
    .select("current_qty")
    .eq("id", payload.itemId)
    .eq("school_id", schoolId)
    .single();

  if (fetchErr || !item) throw new Error("Store item not found");

  const current = Number(item.current_qty);
  const nextQty =
    payload.movementType === "in" ? current + payload.quantity : current - payload.quantity;

  if (nextQty < 0) {
    throw new Error(`Insufficient stock. Available quantity is ${current}.`);
  }

  const { error: moveErr } = await supabase.from("store_movements").insert({
    school_id: schoolId,
    item_id: payload.itemId,
    movement_type: payload.movementType,
    quantity: payload.quantity,
    issued_to_or_source: payload.issuedToOrSource.trim(),
    notes: payload.notes?.trim() || null,
  });
  if (moveErr) throw new Error(moveErr.message);

  const { error: updErr } = await supabase
    .from("store_items")
    .update({ current_qty: nextQty, updated_at: new Date().toISOString() })
    .eq("id", payload.itemId)
    .eq("school_id", schoolId);

  if (updErr) throw new Error(updErr.message);
  revalidatePath("/inventory");
}

export async function generateParentLinkAction(studentId: string) {
  await assertRole(["super_admin", "director", "headteacher", "bursar"]);
  const { supabase, schoolId } = await getSchoolContext();

  const { data: existing } = await supabase
    .from("parent_portal_tokens")
    .select("token")
    .eq("school_id", schoolId)
    .eq("student_id", studentId)
    .maybeSingle();

  if (existing?.token) return existing.token as string;

  const { data: created, error } = await supabase
    .from("parent_portal_tokens")
    .insert({ school_id: schoolId, student_id: studentId })
    .select("token")
    .single();

  if (error || !created) throw new Error(error?.message || "Failed to generate parent link");
  revalidatePath("/inventory");
  return created.token as string;
}

