"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireFinanceActor } from "./fees";

const StudentSchema = z.object({
  full_name: z.string().min(1),
  admission_number: z.string().optional(),
  class_name: z.string().min(1),
  stream: z.string().optional(),
  gender: z.enum(["male", "female"]).default("male"),
  residency: z.enum(["day", "boarding"]),
  guardian_name: z.string().min(1),
  guardian_phone: z.string().min(1),
  fee_structure_id: z.string().optional(),
  discount_ugx: z.coerce.number().int().default(0),
});

export async function createStudent(data: z.infer<typeof StudentSchema>) {
  try {
    const { supabase, actor } = await requireFinanceActor();
    if (!actor) return { error: "Unauthorized" };

    const validated = StudentSchema.parse(data);
    
    // Auto-generate admission_number if empty
    let admission_number = validated.admission_number;
    if (!admission_number) {
        const { count } = await supabase
            .from("students")
            .select("*", { count: "exact", head: true })
            .eq("school_id", actor.school_id);
        const nextNum = (count || 0) + 1;
        admission_number = `SHM-${new Date().getFullYear()}-${String(nextNum).padStart(3, "0")}`;
    }

    const { data: student, error: studentError } = await supabase
      .from("students")
      .insert({
        ...validated,
        school_id: actor.school_id,
        admission_number,
        gender: validated.gender || "male",
        residency: validated.residency,
        is_active: true,
      })
      .select()
      .single();

    if (studentError) return { error: studentError.message };

    // Auto-bill if fee_structure_id is provided
    if (validated.fee_structure_id) {
        const { data: feeStructure } = await supabase
            .from("fee_structures")
            .select("amount_ugx, term_label")
            .eq("id", validated.fee_structure_id)
            .single() as { data: { amount_ugx: number; term_label: string } | null };

        if (feeStructure) {
            await supabase
                .from("fee_invoices")
                .insert({
                    school_id: actor.school_id,
                    student_id: student.id,
                    fee_structure_id: validated.fee_structure_id,
                    term_label: feeStructure.term_label,
                    amount_ugx: feeStructure.amount_ugx,
                    discount_ugx: validated.discount_ugx,
                    amount_paid_ugx: 0,
                    balance_ugx: feeStructure.amount_ugx - validated.discount_ugx,
                    status: "pending",
                });
        }
    }

    revalidatePath("/students");
    return { success: true, student };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to create student" };
  }
}

export async function bulkImportStudents(students: Array<Record<string, unknown>>) {
    try {
        const { supabase, actor } = await requireFinanceActor();
        if (!actor) return { error: "Unauthorized" };

        const { error } = await supabase
            .from("students")
            .insert(students.map(s => ({
                ...s,
                school_id: actor.school_id,
                is_active: true,
            })));

        if (error) return { error: error.message };

        revalidatePath("/students");
        return { success: true };
    } catch {
        return { error: "Failed to import students" };
    }
}

export async function billActiveStudents(feeStructureId: string) {
    try {
        const { supabase, actor } = await requireFinanceActor();
        if (!actor) return { error: "Unauthorized" };

        const { data: feeStructure } = await supabase
            .from("fee_structures")
            .select("amount_ugx, term_label")
            .eq("id", feeStructureId)
            .single() as { data: { amount_ugx: number; term_label: string } | null };

        if (!feeStructure) return { error: "Fee structure not found" };

        const { data: students } = await supabase
            .from("students")
            .select("id")
            .eq("school_id", actor.school_id)
            .eq("is_active", true) as { data: Array<{ id: string }> | null };

        if (!students) return { error: "No students found" };

        // For each student, check if they have an invoice for this term_label and fee_structure_id
        for (const student of students) {
            const { data: existingInvoice } = await supabase
                .from("fee_invoices")
                .select("id")
                .eq("student_id", student.id)
                .eq("fee_structure_id", feeStructureId)
                .eq("term_label", feeStructure.term_label)
                .single();

            if (!existingInvoice) {
                await supabase
                    .from("fee_invoices")
                    .insert({
                        school_id: actor.school_id,
                        student_id: student.id,
                        fee_structure_id: feeStructureId,
                        term_label: feeStructure.term_label,
                        amount_ugx: feeStructure.amount_ugx,
                        discount_ugx: 0,
                        amount_paid_ugx: 0,
                        balance_ugx: feeStructure.amount_ugx,
                        status: "pending",
                    });
            }
        }

        revalidatePath("/students");
        revalidatePath("/fees");
        return { success: true };
    } catch {
        return { error: "Failed to bill students" };
    }
}

export async function recordFeePayment(
    fee_invoice_id: string,
    amount_ugx: number,
    method: string,
    external_ref?: string,
    payer_phone?: string,
    notes?: string
) {
    try {
        const { supabase, actor } = await requireFinanceActor();
        if (!actor) return { error: "Unauthorized" };

        const { error } = await supabase.rpc("record_fee_payment", {
            p_school_id: actor.school_id,
            p_fee_invoice_id: fee_invoice_id,
            p_amount_ugx: amount_ugx,
            p_method: method,
            p_external_ref: external_ref || null,
            p_payer_phone: payer_phone || null,
            p_notes: notes || null,
            p_recorded_by: actor.id,
        });

        if (error) return { error: error.message };

        revalidatePath("/students");
        revalidatePath("/fees");
        revalidatePath("/bursar/payments");
        revalidatePath("/dashboard");

        return { success: true };
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Failed to record payment" };
    }
}
