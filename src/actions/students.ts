"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireFinanceActor } from "./fees";

const ugandanPhoneRegex = /^07\d{8}$/;

const StudentSchema = z.object({
  full_name: z.string().min(1),
  admission_number: z.string().optional(),
  class_name: z.string().min(1),
  stream: z.string().optional(),
  gender: z.enum(["male", "female"]).default("male"),
  residency: z.enum(["day", "boarding"]),
  guardian_name: z.string().min(1),
  guardian_phone: z.string()
    .transform(val => val.replace(/[\s\-\(\)\+]/g, "").trim())
    .refine(val => ugandanPhoneRegex.test(val), {
      message: "Guardian phone must be a valid Ugandan phone number starting with 07 followed by 8 digits (e.g. 0770000000)"
    }),
  fee_structure_id: z.string().optional(),
  discount_ugx: z.coerce.number().int().default(0),
});

export async function createStudent(data: z.infer<typeof StudentSchema>) {
  try {
    const { supabase, actor } = await requireFinanceActor();
    if (!actor) return { error: "Unauthorized" };

    const validated = StudentSchema.parse(data);
    
    let admission_number = validated.admission_number;
    if (!admission_number) {
        const { count } = await supabase
            .from("students")
            .select("*", { count: "exact", head: true })
            .eq("school_id", actor.school_id);
        const nextNum = (count || 0) + 1;
        admission_number = `SHM-${new Date().getFullYear()}-${String(nextNum).padStart(3, "0")}`;
    }

    const { fee_structure_id, discount_ugx, ...studentData } = validated;

    const { data: student, error: studentError } = await supabase
      .from("students")
      .insert({
        ...studentData,
        school_id: actor.school_id,
        admission_no: admission_number,
        gender: validated.gender || "male",
        residency: validated.residency,
        is_active: true,
      })
      .select()
      .single();

    if (studentError) return { error: studentError.message };

    if (fee_structure_id) {
        const { data: feeStructure } = await supabase
            .from("fee_structures")
            .select("amount_ugx, term_label")
            .eq("id", fee_structure_id)
            .single() as { data: { amount_ugx: number; term_label: string } | null };

        if (feeStructure) {
            const finalDiscount = Math.max(0, discount_ugx ?? 0);
            const balanceUgx = Math.max(0, feeStructure.amount_ugx - finalDiscount);
            await supabase
                .from("fee_invoices")
                .insert({
                    school_id: actor.school_id,
                    student_id: student.id,
                    fee_structure_id: fee_structure_id,
                    term_label: feeStructure.term_label,
                    amount_ugx: feeStructure.amount_ugx,
                    discount_ugx: finalDiscount,
                    amount_paid_ugx: 0,
                    balance_ugx: balanceUgx,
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

export async function updateStudent(id: string, data: {
  full_name?: string;
  admission_number?: string;
  class_name?: string;
  stream?: string;
  gender?: "male" | "female";
  residency?: "day" | "boarding";
  guardian_name?: string;
  guardian_phone?: string;
  is_active?: boolean;
}) {
  try {
    const { supabase, actor } = await requireFinanceActor();
    if (!actor) return { error: "Unauthorized" };

    if (data.guardian_phone) {
        const cleanedPhone = data.guardian_phone.replace(/[\s\-\(\)\+]/g, "").trim();
        if (!/^07\d{8}$/.test(cleanedPhone)) {
            return { error: "Guardian phone must be a valid Ugandan phone number starting with 07 followed by 8 digits (e.g. 0770000000)" };
        }
        data.guardian_phone = cleanedPhone;
    }

    const updatePayload: Record<string, unknown> = { ...data };
    if (updatePayload.admission_number) {
        updatePayload.admission_no = updatePayload.admission_number;
        delete updatePayload.admission_number;
    }

    const { data: student, error: updateError } = await supabase
      .from("students")
      .update(updatePayload)
      .eq("id", id)
      .eq("school_id", actor.school_id)
      .select()
      .single();

    if (updateError) return { error: updateError.message };

    revalidatePath("/students");
    return { success: true, student };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to update student" };
  }
}

export async function toggleStudentActiveStatus(id: string, is_active: boolean) {
  try {
    const { supabase, actor } = await requireFinanceActor();
    if (!actor) return { error: "Unauthorized" };
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", actor.id).single();
    const role = (profile?.role || "").toString().toLowerCase();
    if (!["director", "headteacher"].includes(role)) return { error: "Unauthorized" };

    const { error } = await supabase.from("students").update({ is_active }).eq("id", id).eq("school_id", actor.school_id);
    if (error) return { error: error.message };
    revalidatePath("/students");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to toggle status" };
  }
}

export async function deleteStudent(id: string) {
  try {
    const { supabase, actor } = await requireFinanceActor();
    if (!actor) return { error: "Unauthorized" };
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", actor.id).single();
    if ((profile?.role || "").toString().toLowerCase() !== "director") return { error: "Director only action" };

    const { count: paymentCount } = await supabase.from("fee_payments").select("*", { count: "exact", head: true }).eq("student_id", id);
    const { count: attCount } = await supabase.from("student_attendance").select("*", { count: "exact", head: true }).eq("student_id", id);

    if ((paymentCount || 0) > 0 || (attCount || 0) > 0) {
      return { error: "Cannot delete student with linked payments or attendance records." };
    }

    const { error } = await supabase.from("students").delete().eq("id", id).eq("school_id", actor.school_id);
    if (error) return { error: error.message };
    revalidatePath("/students");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to delete student" };
  }
}

export async function getStudents() {
  try {
    const { supabase, actor } = await requireFinanceActor();
    if (!actor) return [];

    const { data } = await supabase
      .from("students")
      .select("id, full_name, admission_number, is_active, class_name, stream, residency, guardian_name, guardian_phone, gender")
      .eq("school_id", actor.school_id);

    return (data || []).map((s: Record<string, unknown>) => ({
      id: String(s.id),
      full_name: String(s.full_name || "Unknown"),
      admission_number: String(s.admission_number || s.admission_no || "N/A"),
      is_active: Boolean(s.is_active),
      class_name: s.class_name,
      stream: s.stream,
      residency: s.residency,
      guardian_name: s.guardian_name,
      guardian_phone: s.guardian_phone,
      gender: s.gender
    }));
  } catch {
    return [];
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

        const createdIds: string[] = [];
        let skippedCount = 0;

        for (const student of students) {
            const { data: existingInvoice } = await supabase
                .from("fee_invoices")
                .select("id")
                .eq("student_id", student.id)
                .eq("fee_structure_id", feeStructureId)
                .eq("term_label", feeStructure.term_label)
                .single();

            if (existingInvoice) {
                skippedCount++;
            } else {
                const { error: insertError } = await supabase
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

                if (insertError) {
                    revalidatePath("/students");
                    revalidatePath("/fees");
                    revalidatePath("/dashboard");
                    return { error: insertError.message };
                }
                createdIds.push(student.id);
            }
        }

        const createdCount = createdIds.length;
        if (createdCount === 0) {
            revalidatePath("/students");
            revalidatePath("/fees");
            revalidatePath("/dashboard");
            return { error: "No new invoices created - all students already have invoices for this fee structure/term" };
        }

        revalidatePath("/students");
        revalidatePath("/fees");
        revalidatePath("/dashboard");
        return { success: true, createdCount, skippedCount, invoices: createdIds };
    } catch (e) {
        revalidatePath("/students");
        revalidatePath("/fees");
        revalidatePath("/dashboard");
        return { error: e instanceof Error ? e.message : "Failed to bill students" };
    }
}

export interface StudentFeeInvoice {
  id: string;
  school_id: string;
  student_id: string;
  term_label: string;
  amount_ugx: number;
  balance_ugx: number;
  status: string;
  due_date?: string | null;
  created_at: string;
}

export interface StudentFeeInvoicesResult {
  invoices: StudentFeeInvoice[];
  schoolName: string;
  error?: string;
}

export async function getStudentFeeInvoices(studentId: string): Promise<StudentFeeInvoicesResult> {
    try {
        const { supabase, actor } = await requireFinanceActor();
        if (!actor) return { error: "Unauthorized", invoices: [], schoolName: "School" };

        const { data: schoolData } = await supabase
            .from("schools")
            .select("name")
            .eq("id", actor.school_id)
            .single();

        const schoolName = (schoolData as { name: string } | null)?.name || "Shomagye School";

        const { data: invoices, error } = await supabase
            .from("fee_invoices")
            .select("*")
            .eq("school_id", actor.school_id)
            .eq("student_id", studentId)
            .order("created_at", { ascending: false });

        if (error) return { error: error.message, invoices: [], schoolName };

        const invoiceRows = (invoices || []) as unknown as StudentFeeInvoice[];
        return { invoices: invoiceRows, schoolName };
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Failed to load invoices", invoices: [], schoolName: "Shomagye School" };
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
