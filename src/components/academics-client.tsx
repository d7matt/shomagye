"use client";

import { useState, useTransition } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  seedUgandaSubjectsAction,
  addSubjectAction,
  saveAssessmentRowAction,
  updateAcademicSettingsAction,
} from "@/actions/academics";
import {
  gradePrimaryScore,
  computePrimaryDivision,
  computeLowerSecondaryCBC,
  gradeUACESubject,
  type CurriculumLevel,
} from "@/lib/uganda-grading";

interface StudentRow {
  id: string;
  admission_number: string;
  full_name: string;
  class_name: string | null;
  stream: string | null;
  residency: string;
}

interface SubjectRow {
  id: string;
  code: string;
  name: string;
  level: CurriculumLevel;
  is_compulsory: boolean;
}

interface AssessmentRow {
  id: string;
  student_id: string;
  subject_id: string;
  term: string;
  class_name: string;
  bot_score: number | null;
  mot_score: number | null;
  eot_score: number | null;
  aoi_1: number | null;
  aoi_2: number | null;
  aoi_3: number | null;
  project_score: number | null;
  generic_skill: string | null;
  teacher_remark: string | null;
}

interface InvoiceRow {
  student_id: string;
  term_label: string;
  amount_ugx: number;
  discount_ugx: number;
  amount_paid_ugx: number;
  balance_ugx: number;
}

interface AcademicSettings {
  min_fee_clearance_pct: number;
  lock_unpaid_report_cards: boolean;
  next_term_begins: string | null;
  headteacher_name: string | null;
}

export function AcademicsClient({
  schoolName,
  students,
  subjects,
  assessments,
  invoices,
  settings,
}: {
  schoolName: string;
  students: StudentRow[];
  subjects: SubjectRow[];
  assessments: AssessmentRow[];
  invoices: InvoiceRow[];
  settings: AcademicSettings;
}) {
  const [tab, setTab] = useState<"marks" | "reports" | "subjects">("marks");
  const [term, setTerm] = useState("Term 1 2026");
  const [level, setLevel] = useState<CurriculumLevel>("primary");
  const classes = Array.from(new Set(students.map((s) => s.class_name).filter(Boolean))) as string[];
  const [selectedClass, setSelectedClass] = useState(classes[0] || "P.7");

  const filteredSubjects = subjects.filter((s) => s.level === level);
  const [selectedSubjectId, setSelectedSubjectId] = useState(filteredSubjects[0]?.id || "");
  const [isPending, startTransition] = useTransition();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // New Subject Form State
  const [subCode, setSubCode] = useState("");
  const [subName, setSubName] = useState("");

  // Settings State
  const [minPct, setMinPct] = useState(settings.min_fee_clearance_pct);
  const [lockEnabled, setLockEnabled] = useState(settings.lock_unpaid_report_cards);
  const [nextTerm, setNextTerm] = useState(settings.next_term_begins || "");
  const [htName, setHtName] = useState(settings.headteacher_name || "");
  const [directorOverride, setDirectorOverride] = useState(false);

  // Local draft scores map keyed by `${studentId}_${subjectId}`
  const [drafts, setDrafts] = useState<Record<string, Partial<AssessmentRow>>>({});

  const activeSubjectId =
    filteredSubjects.some((s) => s.id === selectedSubjectId)
      ? selectedSubjectId
      : filteredSubjects[0]?.id || "";

  const classStudents = students.filter((s) => (s.class_name || "") === selectedClass);

  function getRowValues(studentId: string, subjectId: string) {
    const existing = assessments.find(
      (a) => a.student_id === studentId && a.subject_id === subjectId && a.term === term
    );
    const draft = drafts[`${studentId}_${subjectId}`] || {};
    return {
      bot_score: draft.bot_score !== undefined ? draft.bot_score : existing?.bot_score ?? null,
      mot_score: draft.mot_score !== undefined ? draft.mot_score : existing?.mot_score ?? null,
      eot_score: draft.eot_score !== undefined ? draft.eot_score : existing?.eot_score ?? null,
      aoi_1: draft.aoi_1 !== undefined ? draft.aoi_1 : existing?.aoi_1 ?? null,
      aoi_2: draft.aoi_2 !== undefined ? draft.aoi_2 : existing?.aoi_2 ?? null,
      aoi_3: draft.aoi_3 !== undefined ? draft.aoi_3 : existing?.aoi_3 ?? null,
      project_score: draft.project_score !== undefined ? draft.project_score : existing?.project_score ?? null,
      generic_skill: draft.generic_skill !== undefined ? draft.generic_skill : existing?.generic_skill ?? "",
      teacher_remark: draft.teacher_remark !== undefined ? draft.teacher_remark : existing?.teacher_remark ?? "",
    };
  }

  function updateDraft(studentId: string, subjectId: string, patch: Partial<AssessmentRow>) {
    const key = `${studentId}_${subjectId}`;
    setDrafts((prev) => ({ ...prev, [key]: { ...(prev[key] || {}), ...patch } }));
  }

  function handleSaveStudentRow(studentId: string) {
    if (!activeSubjectId) return;
    const vals = getRowValues(studentId, activeSubjectId);
    startTransition(async () => {
      try {
        await saveAssessmentRowAction({
          studentId,
          subjectId: activeSubjectId,
          term,
          className: selectedClass,
          botScore: vals.bot_score,
          motScore: vals.mot_score,
          eotScore: vals.eot_score,
          aoi1: vals.aoi_1,
          aoi2: vals.aoi_2,
          aoi3: vals.aoi_3,
          projectScore: vals.project_score,
          genericSkill: vals.generic_skill || "",
          teacherRemark: vals.teacher_remark || "",
        });
        setStatusMsg("Saved assessment scores.");
      } catch (e: unknown) {
        setStatusMsg(e instanceof Error ? e.message : "Failed to save score");
      }
    });
  }

  function getFeeClearance(studentId: string) {
    const inv = invoices.find((i) => i.student_id === studentId && i.term_label === term);
    if (!inv) return { billed: 0, paid: 0, balance: 0, pct: 100 };
    const netBilled = Math.max(0, Number(inv.amount_ugx) - Number(inv.discount_ugx || 0));
    const paid = Number(inv.amount_paid_ugx || 0);
    const balance = Number(inv.balance_ugx || 0);
    const pct = netBilled === 0 ? 100 : Math.round((paid / netBilled) * 100);
    return { billed: netBilled, paid, balance, pct };
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:hidden">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Subjects</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{subjects.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Learners in {selectedClass}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{classStudents.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Recorded Marks ({term})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {assessments.filter((a) => a.term === term).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Report Card Fee Lock</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {lockEnabled ? `${minPct}% Min Paid` : "Unlocked"}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 print:hidden">
        <div className="flex gap-2">
          <Button variant={tab === "marks" ? "default" : "outline"} onClick={() => setTab("marks")}>
            Marks & CBC AOI Entry
          </Button>
          <Button variant={tab === "reports" ? "default" : "outline"} onClick={() => setTab("reports")}>
            Batch Report Cards
          </Button>
          <Button variant={tab === "subjects" ? "default" : "outline"} onClick={() => setTab("subjects")}>
            Subjects & Fee-Lock Rules
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="border rounded-md px-3 py-1.5 text-sm bg-background"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          >
            <option value="Term 1 2026">Term 1 2026</option>
            <option value="Term 2 2026">Term 2 2026</option>
            <option value="Term 3 2026">Term 3 2026</option>
          </select>

          <select
            className="border rounded-md px-3 py-1.5 text-sm bg-background"
            value={level}
            onChange={(e) => setLevel(e.target.value as CurriculumLevel)}
          >
            <option value="primary">Primary (UNEB D1–F9)</option>
            <option value="lower_secondary_cbc">Lower Secondary CBC (1.0–3.0 AOIs)</option>
            <option value="upper_secondary_uace">Upper Secondary UACE (A–F)</option>
          </select>

          <select
            className="border rounded-md px-3 py-1.5 text-sm bg-background"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
          >
            {classes.length > 0 ? (
              classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))
            ) : (
              <option value="P.7">P.7</option>
            )}
          </select>
        </div>
      </div>

      {statusMsg && (
        <div className="text-sm px-3 py-2 rounded-md bg-muted text-foreground print:hidden">
          {statusMsg}
        </div>
      )}

      {/* TAB 1: MARKS & CBC AOI ENTRY */}
      {tab === "marks" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-lg">
              {level === "lower_secondary_cbc"
                ? "Lower Secondary CBC Assessment (AOIs 1.0–3.0 + EOT)"
                : level === "primary"
                ? "Primary Marks Entry (BOT / MOT / EOT -> UNEB Grade)"
                : "UACE Marks Entry (Summative -> Letter Grade)"}
            </CardTitle>
            <div className="flex items-center gap-2">
              {filteredSubjects.length === 0 ? (
                <Button
                  size="sm"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      await seedUgandaSubjectsAction();
                      setStatusMsg("Seeded standard Ugandan Primary & CBC subjects.");
                    })
                  }
                >
                  Auto-Load Ugandan Subjects
                </Button>
              ) : (
                <select
                  className="border rounded-md px-3 py-1.5 text-sm bg-background"
                  value={activeSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                >
                  {filteredSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            {classStudents.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active students found in {selectedClass}.</p>
            ) : !activeSubjectId ? (
              <p className="text-sm text-muted-foreground">Click &quot;Auto-Load Ugandan Subjects&quot; above first.</p>
            ) : (
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="py-2 pr-3">Adm No</th>
                    <th className="py-2 pr-3">Student Name</th>
                    {level === "lower_secondary_cbc" ? (
                      <>
                        <th className="py-2 px-2">AOI 1 (0–3)</th>
                        <th className="py-2 px-2">AOI 2 (0–3)</th>
                        <th className="py-2 px-2">AOI 3 (0–3)</th>
                        <th className="py-2 px-2">EOT (0–100)</th>
                        <th className="py-2 px-2">Descriptor / Grade</th>
                      </>
                    ) : (
                      <>
                        <th className="py-2 px-2">BOT (0–100)</th>
                        <th className="py-2 px-2">MOT (0–100)</th>
                        <th className="py-2 px-2">EOT (0–100)</th>
                        <th className="py-2 px-2">Grade</th>
                      </>
                    )}
                    <th className="py-2 px-2">Remark</th>
                    <th className="py-2 pl-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {classStudents.map((st) => {
                    const v = getRowValues(st.id, activeSubjectId);
                    const cbc = computeLowerSecondaryCBC({
                      aoi1: v.aoi_1,
                      aoi2: v.aoi_2,
                      aoi3: v.aoi_3,
                      eotScore: v.eot_score,
                    });
                    const prim = gradePrimaryScore(Number(v.eot_score ?? 0));
                    const uace = gradeUACESubject(Number(v.eot_score ?? 0));

                    return (
                      <tr key={st.id} className="border-b">
                        <td className="py-2 pr-3 font-mono text-xs">{st.admission_number}</td>
                        <td className="py-2 pr-3 font-medium">{st.full_name}</td>
                        {level === "lower_secondary_cbc" ? (
                          <>
                            <td className="py-2 px-2">
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                max="3"
                                className="w-20 h-8"
                                value={v.aoi_1 ?? ""}
                                onChange={(e) =>
                                  updateDraft(st.id, activeSubjectId, {
                                    aoi_1: e.target.value === "" ? null : Number(e.target.value),
                                  })
                                }
                              />
                            </td>
                            <td className="py-2 px-2">
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                max="3"
                                className="w-20 h-8"
                                value={v.aoi_2 ?? ""}
                                onChange={(e) =>
                                  updateDraft(st.id, activeSubjectId, {
                                    aoi_2: e.target.value === "" ? null : Number(e.target.value),
                                  })
                                }
                              />
                            </td>
                            <td className="py-2 px-2">
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                max="3"
                                className="w-20 h-8"
                                value={v.aoi_3 ?? ""}
                                onChange={(e) =>
                                  updateDraft(st.id, activeSubjectId, {
                                    aoi_3: e.target.value === "" ? null : Number(e.target.value),
                                  })
                                }
                              />
                            </td>
                            <td className="py-2 px-2">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                className="w-20 h-8"
                                value={v.eot_score ?? ""}
                                onChange={(e) =>
                                  updateDraft(st.id, activeSubjectId, {
                                    eot_score: e.target.value === "" ? null : Number(e.target.value),
                                  })
                                }
                              />
                            </td>
                            <td className="py-2 px-2">
                              <Badge variant="secondary">
                                {cbc.descriptor} ({cbc.aoiAvg}) • Grade {cbc.finalGrade}
                              </Badge>
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="py-2 px-2">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                className="w-20 h-8"
                                value={v.bot_score ?? ""}
                                onChange={(e) =>
                                  updateDraft(st.id, activeSubjectId, {
                                    bot_score: e.target.value === "" ? null : Number(e.target.value),
                                  })
                                }
                              />
                            </td>
                            <td className="py-2 px-2">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                className="w-20 h-8"
                                value={v.mot_score ?? ""}
                                onChange={(e) =>
                                  updateDraft(st.id, activeSubjectId, {
                                    mot_score: e.target.value === "" ? null : Number(e.target.value),
                                  })
                                }
                              />
                            </td>
                            <td className="py-2 px-2">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                className="w-20 h-8"
                                value={v.eot_score ?? ""}
                                onChange={(e) =>
                                  updateDraft(st.id, activeSubjectId, {
                                    eot_score: e.target.value === "" ? null : Number(e.target.value),
                                  })
                                }
                              />
                            </td>
                            <td className="py-2 px-2">
                              <Badge variant="secondary">
                                {level === "primary"
                                  ? `${prim.grade} (${prim.points})`
                                  : `${uace.letter} (${uace.points} pts)`}
                              </Badge>
                            </td>
                          </>
                        )}
                        <td className="py-2 px-2">
                          <Input
                            className="w-40 h-8"
                            placeholder="Comment..."
                            value={v.teacher_remark ?? ""}
                            onChange={(e) =>
                              updateDraft(st.id, activeSubjectId, { teacher_remark: e.target.value })
                            }
                          />
                        </td>
                        <td className="py-2 pl-2 text-right">
                          <Button
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleSaveStudentRow(st.id)}
                          >
                            Save
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 2: FEE-LOCKED BATCH REPORT CARDS */}
      {tab === "reports" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-muted/50 p-4 rounded-lg print:hidden">
            <div className="text-sm">
              <strong>Fee-Balance Lock Active:</strong> Learners below <strong>{minPct}%</strong> paid for{" "}
              <strong>{term}</strong> are locked automatically.
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDirectorOverride((v) => !v)}
              >
                {directorOverride ? "Re-Apply Fee Lock" : "Director Override (Unlock All)"}
              </Button>
              <Button size="sm" onClick={() => window.print()}>
                Print Cleared Report Cards (A4)
              </Button>
            </div>
          </div>

          <div className="space-y-8">
            {classStudents.map((st) => {
              const fee = getFeeClearance(st.id);
              const isLocked = lockEnabled && !directorOverride && fee.pct < minPct;
              const stScores = assessments.filter(
                (a) => a.student_id === st.id && a.term === term
              );

              // Primary aggregate & division calculation
              const primaryPoints = filteredSubjects
                .map((sub) => {
                  const sc = stScores.find((a) => a.subject_id === sub.id);
                  if (!sc || sc.eot_score === null) return null;
                  return {
                    code: sub.code,
                    ...gradePrimaryScore(Number(sc.eot_score)),
                  };
                })
                .filter(Boolean) as Array<{ code: string; grade: string; points: number; remark: string }>;

              const sortedPts = [...primaryPoints].sort((a, b) => a.points - b.points).map((p) => p.points);
              const failedEngMath = primaryPoints.some(
                (p) => (p.code.startsWith("ENG") || p.code.startsWith("MTC")) && p.points === 9
              );
              const division = computePrimaryDivision(sortedPts, failedEngMath);
              const totalAgg = sortedPts.slice(0, 4).reduce((a, b) => a + b, 0);

              if (isLocked) {
                return (
                  <Card key={st.id} className="border-dashed border-amber-500/60 print:hidden">
                    <CardContent className="py-6 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="font-semibold text-base">
                          {st.full_name} ({st.admission_number}) — {st.class_name}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          Report Card Locked: Paid <strong>{fee.pct}%</strong> (USh {fee.paid.toLocaleString()} of USh{" "}
                          {fee.billed.toLocaleString()}). Outstanding Balance:{" "}
                          <strong className="text-foreground">USh {fee.balance.toLocaleString()}</strong>.
                        </p>
                      </div>
                      <Badge variant="outline">Requires {minPct}% Fees Clearance</Badge>
                    </CardContent>
                  </Card>
                );
              }

              return (
                <Card key={st.id} className="break-inside-avoid print:shadow-none print:border-black">
                  <CardHeader className="border-b pb-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h2 className="text-xl font-bold uppercase">{schoolName}</h2>
                        <p className="text-xs text-muted-foreground">
                          TERMLY ACADEMIC PROGRESS REPORT • {term.toUpperCase()}
                        </p>
                      </div>
                      <div className="text-right text-xs">
                        <div>
                          <strong>Adm No:</strong> {st.admission_number}
                        </div>
                        <div>
                          <strong>Class:</strong> {st.class_name} {st.stream || ""} ({st.residency})
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 text-sm">
                      <strong>Learner Name:</strong> {st.full_name}
                    </div>
                  </CardHeader>

                  <CardContent className="pt-4 space-y-4">
                    <table className="w-full text-xs border-collapse border">
                      <thead>
                        <tr className="bg-muted">
                          <th className="border p-2 text-left">Subject</th>
                          {level === "lower_secondary_cbc" ? (
                            <>
                              <th className="border p-2">AOI Avg (3.0)</th>
                              <th className="border p-2">20% SBA</th>
                              <th className="border p-2">80% EOT</th>
                              <th className="border p-2">Total (100)</th>
                              <th className="border p-2">Descriptor</th>
                              <th className="border p-2">Grade</th>
                            </>
                          ) : (
                            <>
                              <th className="border p-2">BOT</th>
                              <th className="border p-2">MOT</th>
                              <th className="border p-2">EOT</th>
                              <th className="border p-2">Grade</th>
                            </>
                          )}
                          <th className="border p-2 text-left">Teacher Remark</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredSubjects.map((sub) => {
                          const sc = stScores.find((a) => a.subject_id === sub.id);
                          const cbc = computeLowerSecondaryCBC({
                            aoi1: sc?.aoi_1,
                            aoi2: sc?.aoi_2,
                            aoi3: sc?.aoi_3,
                            eotScore: sc?.eot_score,
                          });
                          const prim = sc?.eot_score !== null && sc?.eot_score !== undefined
                            ? gradePrimaryScore(Number(sc.eot_score))
                            : null;

                          return (
                            <tr key={sub.id}>
                              <td className="border p-2 font-medium">{sub.name}</td>
                              {level === "lower_secondary_cbc" ? (
                                <>
                                  <td className="border p-2 text-center">{cbc.aoiAvg || "-"}</td>
                                  <td className="border p-2 text-center">{cbc.sba20}</td>
                                  <td className="border p-2 text-center">{cbc.eot80}</td>
                                  <td className="border p-2 text-center font-semibold">{cbc.total100}</td>
                                  <td className="border p-2 text-center">{cbc.descriptor}</td>
                                  <td className="border p-2 text-center font-bold">{cbc.finalGrade}</td>
                                </>
                              ) : (
                                <>
                                  <td className="border p-2 text-center">{sc?.bot_score ?? "-"}</td>
                                  <td className="border p-2 text-center">{sc?.mot_score ?? "-"}</td>
                                  <td className="border p-2 text-center font-semibold">{sc?.eot_score ?? "-"}</td>
                                  <td className="border p-2 text-center font-bold">{prim ? prim.grade : "-"}</td>
                                </>
                              )}
                              <td className="border p-2">{sc?.teacher_remark || prim?.remark || "-"}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    {level === "primary" && primaryPoints.length >= 4 && (
                      <div className="flex gap-6 text-xs font-semibold bg-muted/40 p-2.5 rounded">
                        <span>Best 4 Aggregates: {totalAgg}</span>
                        <span>Result: {division}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2 border-t">
                      <div>
                        <div>
                          <strong>Headteacher:</strong> {htName || "______________________"}
                        </div>
                        <div className="mt-1">
                          <strong>Next Term Begins:</strong> {nextTerm || "To be communicated"}
                        </div>
                      </div>
                      <div className="md:text-right">
                        <div>
                          <strong>Term Fees Paid:</strong> USh {fee.paid.toLocaleString()} ({fee.pct}%)
                        </div>
                        <div className="mt-1">
                          <strong>Carried-Forward Balance:</strong> USh {fee.balance.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SUBJECTS & FEE-LOCK RULES */}
      {tab === "subjects" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Add / Seed Curriculum Subjects</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                variant="outline"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await seedUgandaSubjectsAction();
                    setStatusMsg("Standard Ugandan Primary & Lower Secondary CBC subjects loaded.");
                  })
                }
              >
                Auto-Seed Standard Ugandan Subjects
              </Button>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t">
                <Input
                  placeholder="Code (e.g. AGR-S)"
                  value={subCode}
                  onChange={(e) => setSubCode(e.target.value)}
                />
                <Input
                  className="col-span-2"
                  placeholder="Subject Name (e.g. Agriculture)"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                />
              </div>
              <Button
                disabled={isPending || !subCode || !subName}
                onClick={() =>
                  startTransition(async () => {
                    await addSubjectAction({
                      code: subCode,
                      name: subName,
                      level,
                      isCompulsory: true,
                    });
                    setSubCode("");
                    setSubName("");
                    setStatusMsg("Subject added.");
                  })
                }
              >
                Add Subject to {level}
              </Button>

              <div className="space-y-1 pt-2">
                {filteredSubjects.map((s) => (
                  <div key={s.id} className="flex justify-between text-sm border-b py-1.5">
                    <span>
                      <strong>{s.code}</strong> — {s.name}
                    </span>
                    <Badge variant="outline">{s.level}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Report Card Fee-Balance Lock & Term Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={lockEnabled}
                  onChange={(e) => setLockEnabled(e.target.checked)}
                />
                Lock report cards for learners below minimum fee clearance %
              </label>

              <div>
                <label className="text-xs font-medium">Minimum Fee Clearance Percentage (%)</label>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  value={minPct}
                  onChange={(e) => setMinPct(Number(e.target.value))}
                />
              </div>

              <div>
                <label className="text-xs font-medium">Headteacher Full Name (Printed on Report Cards)</label>
                <Input
                  placeholder="e.g. Mr. Ssemakula David"
                  value={htName}
                  onChange={(e) => setHtName(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-medium">Next Term Reporting Date</label>
                <Input
                  type="date"
                  value={nextTerm}
                  onChange={(e) => setNextTerm(e.target.value)}
                />
              </div>

              <Button
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    await updateAcademicSettingsAction({
                      minFeeClearancePct: minPct,
                      lockUnpaidReportCards: lockEnabled,
                      nextTermBegins: nextTerm,
                      headteacherName: htName,
                    });
                    setStatusMsg("Academic & fee-lock settings updated.");
                  })
                }
              >
                Save Academic Settings
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
