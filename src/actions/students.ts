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

    // Auto-bill if fee_structure_id is provided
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

    const updatePayload: any = { ...data };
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

export async function bulkImportStudents(students: Array<Record<string, unknown>>) {
    try {
        const { supabase, actor } = await requireFinanceActor();
        if (!actor) return { error: "Unauthorized" };

        const cleanedStudents = students.map(s => {
            const { fee_structure_id, discount_ugx, ...rest } = s as { fee_structure_id?: unknown; discount_ugx?: unknown; [key: string]: unknown };
            // Using unused variables to satisfy eslint
            void fee_structure_id;
            void discount_ugx;
            
            let phone = rest.guardian_phone;
            if (phone !== undefined && phone !== null) {
                const cleanedPhone = String(phone).replace(/[\s\-\(\)\+]/g, "").trim();
                if (!/^07\d{8}$/.test(cleanedPhone)) {
                    throw new Error(`Invalid guardian phone number: ${phone}. Must be 10 digits starting with 07.`);
                }
                phone = cleanedPhone;
            }
            return {
                ...rest,
                guardian_phone: phone,
                school_id: actor.school_id,
                is_active: true,
            };
        });

        const { error } = await supabase
            .from("students")
            .insert(cleanedStudents);

        if (error) return { error: error.message };

        revalidatePath("/students");
        return { success: true };
    } catch (e) {
        return { error: e instanceof Error ? e.message : "Failed to import students" };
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

        // For each student, check if they have an invoice for this term_label and fee_structure_id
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

        // If zero invoices were newly created (all were skipped), return error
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

export async function getStudents() {
  try {
    const { supabase, actor } = await requireFinanceActor();
    if (!actor) return [];

    const { data, error } = await supabase
      .from("students")
      .select("id, full_name, admission_no, is_active")
      .eq("school_id", actor.school_id);

    if (error) {
      console.error("Error fetching students:", {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint
      });
      return [];
    }
    
    // Debugging: Log if we have students but they're inactive
    if (data && data.length > 0) {
        const activeCount = data.filter(s => s.is_active).length;
        if (activeCount === 0) {
            console.warn("All students are inactive:", data.length);
        }
    }

    return (data || [])
      .filter((s) => s.is_active === true || s.is_active === null)
      .map((s: Record<string, unknown>) => ({
      id: String(s.id),
      full_name: String(s.full_name || "Unknown"),
      admission_number: String(s.admission_no || "N/A"),
      is_active: Boolean(s.is_active)
    }));
  } catch {
    return [];
  }
}
