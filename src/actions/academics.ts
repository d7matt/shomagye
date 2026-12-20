"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { CurriculumLevel } from "@/lib/uganda-grading";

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
  return { supabase, schoolId: profile.school_id as string, role: profile.role as string };
}

export async function seedUgandaSubjectsAction() {
  const { supabase, schoolId } = await getSchoolContext();

  const defaults: Array<{ code: string; name: string; level: CurriculumLevel; is_compulsory: boolean }> = [
    { code: "ENG-P", name: "English Language", level: "primary", is_compulsory: true },
    { code: "MTC-P", name: "Mathematics", level: "primary", is_compulsory: true },
    { code: "SCI-P", name: "Integrated Science", level: "primary", is_compulsory: true },
    { code: "SST-P", name: "Social Studies & RE", level: "primary", is_compulsory: true },
    { code: "ENG-S", name: "English Language", level: "lower_secondary_cbc", is_compulsory: true },
    { code: "MTC-S", name: "Mathematics", level: "lower_secondary_cbc", is_compulsory: true },
    { code: "PHY-S", name: "Physics", level: "lower_secondary_cbc", is_compulsory: true },
    { code: "CHE-S", name: "Chemistry", level: "lower_secondary_cbc", is_compulsory: true },
    { code: "BIO-S", name: "Biology", level: "lower_secondary_cbc", is_compulsory: true },
    { code: "HIS-S", name: "History & Political Education", level: "lower_secondary_cbc", is_compulsory: true },
    { code: "GEO-S", name: "Geography", level: "lower_secondary_cbc", is_compulsory: true },
    { code: "ICT-S", name: "ICT / Computer Studies", level: "lower_secondary_cbc", is_compulsory: false },
  ];

  const rows = defaults.map((d) => ({ ...d, school_id: schoolId }));
  const { error } = await supabase
    .from("school_subjects")
    .upsert(rows, { onConflict: "school_id,code,level", ignoreDuplicates: true });

  if (error) throw new Error(error.message);
  revalidatePath("/academics");
}

export async function addSubjectAction(formData: {
  code: string;
  name: string;
  level: CurriculumLevel;
  isCompulsory: boolean;
}) {
  const { supabase, schoolId } = await getSchoolContext();
  const { error } = await supabase.from("school_subjects").insert({
    school_id: schoolId,
    code: formData.code.trim().toUpperCase(),
    name: formData.name.trim(),
    level: formData.level,
    is_compulsory: formData.isCompulsory,
  });
  if (error) throw new Error(error.message);
  revalidatePath("/academics");
}

export async function saveAssessmentRowAction(payload: {
  studentId: string;
  subjectId: string;
  term: string;
  className: string;
  botScore?: number | null;
  motScore?: number | null;
  eotScore?: number | null;
  aoi1?: number | null;
  aoi2?: number | null;
  aoi3?: number | null;
  projectScore?: number | null;
  genericSkill?: string;
  teacherRemark?: string;
}) {
  const { supabase, schoolId } = await getSchoolContext();

  const { error } = await supabase.from("academic_assessments").upsert(
    {
      school_id: schoolId,
      student_id: payload.studentId,
      subject_id: payload.subjectId,
      term: payload.term,
      class_name: payload.className,
      bot_score: payload.botScore ?? null,
      mot_score: payload.motScore ?? null,
      eot_score: payload.eotScore ?? null,
      aoi_1: payload.aoi1 ?? null,
      aoi_2: payload.aoi2 ?? null,
      aoi_3: payload.aoi3 ?? null,
      project_score: payload.projectScore ?? null,
      generic_skill: payload.genericSkill || null,
      teacher_remark: payload.teacherRemark || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "school_id,student_id,subject_id,term" }
  );

  if (error) throw new Error(error.message);
  revalidatePath("/academics");
}

export async function updateAcademicSettingsAction(payload: {
  minFeeClearancePct: number;
  lockUnpaidReportCards: boolean;
  nextTermBegins: string;
  headteacherName: string;
}) {
  const { supabase, schoolId, role } = await getSchoolContext();
  if (!["director", "headteacher", "dos", "super_admin"].includes(role)) {
    throw new Error("Only Director or Headteacher can update report card lock rules.");
  }

  const { error } = await supabase.from("school_academic_settings").upsert({
    school_id: schoolId,
    min_fee_clearance_pct: payload.minFeeClearancePct,
    lock_unpaid_report_cards: payload.lockUnpaidReportCards,
    next_term_begins: payload.nextTermBegins || null,
    headteacher_name: payload.headteacherName || null,
    updated_at: new Date().toISOString(),
  });

  if (error) throw new Error(error.message);
  revalidatePath("/academics");
}
