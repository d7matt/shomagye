import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { gradePrimaryScore, computeLowerSecondaryCBC } from "@/lib/uganda-grading";

interface TokenRecord {
  school_id: string;
  student_id: string;
  is_active: boolean;
}

interface StudentProfile {
  id: string;
  admission_number: string;
  full_name: string;
  class_name: string | null;
  stream: string | null;
  residency: string;
  guardian_name: string | null;
}

interface InvoiceRecord {
  id: string;
  term_label: string;
  amount_ugx: number;
  discount_ugx: number;
  amount_paid_ugx: number;
  balance_ugx: number;
  status: string;
}

interface AttendanceRecord {
  attendance_date: string;
  status: string;
}

interface SettingsRecord {
  min_fee_clearance_pct: number;
  lock_unpaid_report_cards: boolean;
  next_term_begins: string | null;
  headteacher_name: string | null;
}

interface SubjectRecord {
  id: string;
  code: string;
  name: string;
  level: string;
}

interface AssessmentRecord {
  id: string;
  subject_id: string;
  aoi_1: number | null;
  aoi_2: number | null;
  aoi_3: number | null;
  eot_score: number | null;
  teacher_remark: string | null;
}

async function ParentPortalContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await connection();
  const { token } = await params;
  const admin = createAdminClient();

  const { data: rawToken } = await admin
    .from("parent_portal_tokens")
    .select("school_id, student_id, is_active")
    .eq("token", token)
    .eq("is_active", true)
    .maybeSingle();

  const tokenRecord = rawToken as TokenRecord | null;
  if (!tokenRecord) notFound();

  const [schoolRes, studentRes, invoicesRes, attendanceRes, settingsRes, subjectsRes, assessmentsRes] =
    await Promise.all([
      admin.from("schools").select("name").eq("id", tokenRecord.school_id).single(),
      admin
        .from("students")
        .select("id, admission_number, full_name, class_name, stream, residency, guardian_name")
        .eq("id", tokenRecord.student_id)
        .single(),
      admin
        .from("fee_invoices")
        .select("id, term_label, amount_ugx, discount_ugx, amount_paid_ugx, balance_ugx, status")
        .eq("student_id", tokenRecord.student_id)
        .order("created_at", { ascending: false }),
      admin
        .from("student_attendance")
        .select("attendance_date, status")
        .eq("student_id", tokenRecord.student_id)
        .order("attendance_date", { ascending: false })
        .limit(10),
      admin
        .from("school_academic_settings")
        .select("min_fee_clearance_pct, lock_unpaid_report_cards, next_term_begins, headteacher_name")
        .eq("school_id", tokenRecord.school_id)
        .maybeSingle(),
      admin.from("school_subjects").select("id, code, name, level").eq("school_id", tokenRecord.school_id),
      admin.from("academic_assessments").select("*").eq("student_id", tokenRecord.student_id),
    ]);

  const school = schoolRes.data as { name?: string } | null;
  const student = studentRes.data as StudentProfile | null;
  const invoices = (invoicesRes.data as InvoiceRecord[] | null) || [];
  const attendance = (attendanceRes.data as AttendanceRecord[] | null) || [];
  const settings = settingsRes.data as SettingsRecord | null;
  const subjects = (subjectsRes.data as SubjectRecord[] | null) || [];
  const assessments = (assessmentsRes.data as AssessmentRecord[] | null) || [];

  if (!student) notFound();

  const latestInvoice = invoices[0];
  const netBilled = latestInvoice
    ? Math.max(0, Number(latestInvoice.amount_ugx) - Number(latestInvoice.discount_ugx || 0))
    : 0;
  const paid = latestInvoice ? Number(latestInvoice.amount_paid_ugx || 0) : 0;
  const balance = latestInvoice ? Number(latestInvoice.balance_ugx || 0) : 0;
  const clearancePct = netBilled === 0 ? 100 : Math.round((paid / netBilled) * 100);

  const minPct = Number(settings?.min_fee_clearance_pct ?? 75);
  const isReportLocked = (settings?.lock_unpaid_report_cards ?? true) && clearancePct < minPct;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Shomagye Parent Portal
          </p>
          <h1 className="text-2xl font-bold">{school?.name || "Partner School"}</h1>
        </div>
        <Badge variant="secondary">Connected Parent View</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">
            {student.full_name} ({student.admission_number})
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-muted-foreground text-xs">Class</div>
            <div className="font-semibold">
              {student.class_name || "-"} {student.stream || ""}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground text-xs">Section</div>
            <div className="font-semibold capitalize">{student.residency}</div>
          </div>
          <div>
            <div className="text-muted-foreground text-xs">Term Fees Paid</div>
            <div className="font-semibold text-emerald-700">
              USh {paid.toLocaleString()} ({clearancePct}%)
            </div>
          </div>
          <div>
            <div className="text-muted-foreground text-xs">Outstanding Balance</div>
            <div className="font-semibold text-amber-700">USh {balance.toLocaleString()}</div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">School Fees Statement</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">No fee invoices posted yet.</p>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2">Term</th>
                  <th className="py-2">Billed</th>
                  <th className="py-2">Paid</th>
                  <th className="py-2">Balance</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-b">
                    <td className="py-2 font-medium">{inv.term_label}</td>
                    <td className="py-2">USh {Number(inv.amount_ugx).toLocaleString()}</td>
                    <td className="py-2">USh {Number(inv.amount_paid_ugx).toLocaleString()}</td>
                    <td className="py-2 font-semibold">USh {Number(inv.balance_ugx).toLocaleString()}</td>
                    <td className="py-2 capitalize">
                      <Badge variant={inv.status === "paid" ? "secondary" : "outline"}>{inv.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Termly Academic Report Card</CardTitle>
        </CardHeader>
        <CardContent>
          {isReportLocked ? (
            <div className="p-4 rounded-md border border-dashed border-amber-500/60 bg-amber-50/40 text-sm space-y-1">
              <div className="font-semibold">Report Card Locked Pending Fee Clearance</div>
              <p className="text-muted-foreground">
                The school requires at least <strong>{minPct}%</strong> of term fees cleared to view academic
                results. Current clearance: <strong>{clearancePct}%</strong> (Balance:{" "}
                <strong>USh {balance.toLocaleString()}</strong>).
              </p>
            </div>
          ) : assessments.length === 0 ? (
            <p className="text-sm text-muted-foreground">Termly assessment results have not been published yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2">Subject</th>
                    <th className="py-2">Score / CBC Summary</th>
                    <th className="py-2">Grade</th>
                    <th className="py-2">Remark</th>
                  </tr>
                </thead>
                <tbody>
                  {assessments.map((a) => {
                    const sub = subjects.find((s) => s.id === a.subject_id);
                    const isCbc = sub?.level === "lower_secondary_cbc";
                    const cbc = computeLowerSecondaryCBC({
                      aoi1: a.aoi_1,
                      aoi2: a.aoi_2,
                      aoi3: a.aoi_3,
                      eotScore: a.eot_score,
                    });
                    const prim = a.eot_score !== null ? gradePrimaryScore(Number(a.eot_score)) : null;

                    return (
                      <tr key={a.id} className="border-b">
                        <td className="py-2 font-medium">{sub?.name || "Subject"}</td>
                        <td className="py-2">
                          {isCbc
                            ? `AOI Avg: ${cbc.aoiAvg} (${cbc.descriptor}) • Total: ${cbc.total100}%`
                            : `EOT: ${a.eot_score ?? "-"}%`}
                        </td>
                        <td className="py-2 font-bold">{isCbc ? cbc.finalGrade : prim?.grade || "-"}</td>
                        <td className="py-2">{a.teacher_remark || prim?.remark || "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Campus Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          {attendance.length === 0 ? (
            <p className="text-sm text-muted-foreground">No daily roll-call records logged yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {attendance.map((att) => (
                <Badge key={att.attendance_date} variant={att.status === "present" ? "secondary" : "destructive"}>
                  {att.attendance_date}: {att.status}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ParentMagicLinkPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <div className="min-h-screen bg-muted/30 py-8 px-4">
      <Suspense
        fallback={
          <div className="max-w-3xl mx-auto space-y-6">
            <Skeleton className="h-16" />
            <Skeleton className="h-40" />
            <Skeleton className="h-64" />
          </div>
        }
      >
        <ParentPortalContent params={params} />
      </Suspense>
    </div>
  );
}
