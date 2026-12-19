"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { formatUGX } from "@/lib/formatters";
import Link from "next/link";
import { createStudent, updateStudent, getStudentFeeInvoices, recordFeePayment, toggleStudentActiveStatus, deleteStudent } from "@/actions/students";
import { createClient } from "@/lib/supabase/client";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

export interface Student {
  id: string;
  admission_number: string;
  full_name: string;
  residency: string;
  gender?: string | null;
  class_name?: string | null;
  stream?: string | null;
  guardian_name?: string | null;
  guardian_phone?: string | null;
  is_active: boolean;
  lin?: string | null;
  schoolpay_code?: string | null;
  created_at: string;
}

export interface FeeInvoice {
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

export interface PaymentReceiptDetails {
  schoolName: string;
  studentName: string;
  admissionNo: string | null;
  amountPaid: number;
  remainingBalance: number;
  method: string;
  date: string;
}

const StudentFormSchema = z.object({
  full_name: z.string().min(1, "Full name is required"),
  admission_number: z.string().optional(),
  class_name: z.string().min(1, "Class name is required"),
  stream: z.string().optional(),
  gender: z.enum(["male", "female"]),
  residency: z.enum(["day", "boarding"]),
  guardian_name: z.string().min(1, "Guardian name is required"),
  guardian_phone: z.string()
    .min(1, "Guardian phone is required")
    .transform(val => val.replace(/[\s\-\(\)\+]/g, "").trim())
    .refine(val => /^07\d{8}$/.test(val), {
      message: "Phone must be exactly 10 digits starting with 07 (e.g. 0770000000)"
    }),
  discount_ugx: z.string().optional(),
});

type StudentFormValues = z.infer<typeof StudentFormSchema>;

export function StudentsClient({ 
  initialStudents, 
  kpis 
}: { 
  initialStudents: Student[];
  kpis: { total: number; day: number; boarding: number };
}) {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [kpiCounts, setKpiCounts] = useState(kpis);
  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [paymentStudent, setPaymentStudent] = useState<Student | null>(null);
  const [studentInvoices, setStudentInvoices] = useState<FeeInvoice[]>([]);
  const [schoolName, setSchoolName] = useState<string>("School");
  const [loadingInvoices, setLoadingInvoices] = useState(false);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>("");
  const [paymentAmount, setPaymentAmount] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const [externalRef, setExternalRef] = useState<string>("");
  const [payerPhone, setPayerPhone] = useState<string>("");
  const [paymentNotes, setPaymentNotes] = useState<string>("");
  const [showInactive, setShowInactive] = useState(false);
  const [currentUserRole, setCurrentUserRole] = useState<string>("");
  const [whatsappNotices, setWhatsappNotices] = useState<Record<string, string>>({});
  const [paymentResult, setPaymentResult] = useState<{ success: boolean; receiptId?: string; details?: PaymentReceiptDetails } | null>(null);

  useEffect(() => {
    async function getRole() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
        if (data) setCurrentUserRole(String(data.role || ""));
      }
    }
    getRole();
  }, []);

  const handleOpenPayment = async (student: Student, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedStudent(null);
    setPaymentStudent(student);
    setPaymentResult(null);
    setError(null);
    setSuccess(null);
    setSelectedInvoiceId("");
    setPaymentAmount("");
    setPaymentMethod("cash");
    setExternalRef("");
    setPayerPhone(student.guardian_phone || "");
    setPaymentNotes("");
    setLoadingInvoices(true);

    const res = await getStudentFeeInvoices(student.id);
    setStudentInvoices(res.invoices);
    setSchoolName(res.schoolName);
    setLoadingInvoices(false);

    const unpaid = res.invoices.filter((inv: FeeInvoice) => Number(inv.balance_ugx) > 0);
    if (unpaid.length > 0) {
      setSelectedInvoiceId(unpaid[0].id);
      setPaymentAmount(String(unpaid[0].balance_ugx));
    }
  };

  const handleWhatsAppReminder = async (student: Student, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const normalized = normalizeUgandanPhone(student.guardian_phone);
    if (!normalized) {
      setWhatsappNotices(prev => ({
        ...prev,
        [student.id]: "Missing or invalid guardian phone number (must be 10 digits starting with 07)."
      }));
      return;
    }
    setWhatsappNotices(prev => {
      const copy = { ...prev };
      delete copy[student.id];
      return copy;
    });

    const res = await getStudentFeeInvoices(student.id);
    const invoices = res.invoices;
    let billed = 0;
    let paid = 0;
    let balance = 0;
    let termLabel = "Current Term";

    if (invoices.length > 0) {
      const latest = invoices[0];
      billed = Number(latest.amount_ugx || 0);
      balance = Number(latest.balance_ugx || 0);
      paid = billed - balance;
      termLabel = latest.term_label || "Current Term";
    }

    const text = encodeURIComponent(
      `Hello from ${res.schoolName},\n\n` +
      `Fee reminder for student: ${student.full_name} (Admission No: ${student.admission_number || 'N/A'}).\n` +
      `Term: ${termLabel}\n` +
      `Billed: UGX ${billed.toLocaleString()}\n` +
      `Paid: UGX ${paid.toLocaleString()}\n` +
      `Balance: UGX ${balance.toLocaleString()}\n\n` +
      `Please clear the balance at your earliest convenience. Thank you!`
    );

    window.open(`https://wa.me/${normalized}?text=${text}`, "_blank", "noopener,noreferrer");
  };

  function normalizeUgandanPhone(phone?: string | null): string | null {
    if (!phone) return null;
    const cleaned = phone.replace(/[\s\-\(\)\+]/g, "").trim();
    if (/^07\d{8}$/.test(cleaned)) {
      return "256" + cleaned.slice(1);
    }
    if (/^2567\d{8}$/.test(cleaned)) {
      return cleaned;
    }
    return null;
  }

  const handleRecordPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentStudent || !selectedInvoiceId) return;
    setError(null);
    setSuccess(null);

    const amt = Number(paymentAmount);
    if (isNaN(amt) || amt <= 0) {
      setError("Please enter a valid payment amount.");
      return;
    }

    startTransition(async () => {
      const receiptId = `RCP-${Math.floor(100000 + Math.random() * 900000)}`;
      const res = await recordFeePayment(
        selectedInvoiceId,
        amt,
        paymentMethod,
        externalRef || undefined,
        payerPhone || undefined,
        paymentNotes || undefined
      );

      if (res.error) {
        setError(res.error);
      } else {
        setSuccess("Payment recorded successfully!");
        router.refresh();

        const targetInvoice = studentInvoices.find((i: FeeInvoice) => i.id === selectedInvoiceId);
        const remainingBalance = Math.max(0, Number(targetInvoice?.balance_ugx || 0) - amt);

        setPaymentResult({
          success: true,
          receiptId,
          details: {
            schoolName,
            studentName: paymentStudent.full_name,
            admissionNo: paymentStudent.admission_number,
            amountPaid: amt,
            remainingBalance,
            method: paymentMethod,
            date: new Date().toLocaleDateString(),
          }
        });
      }
    });
  };

  const { register, handleSubmit, reset, formState: { errors: formErrors }, setValue } = useForm<StudentFormValues>({
    resolver: zodResolver(StudentFormSchema),
    defaultValues: {
      gender: "male",
      residency: "day",
      discount_ugx: "0",
      admission_number: "",
      stream: "",
    }
  });

  useEffect(() => {
    if (editingStudent) {
        setValue("full_name", editingStudent.full_name);
        setValue("admission_number", editingStudent.admission_number || "");
        setValue("class_name", editingStudent.class_name || "");
        setValue("stream", editingStudent.stream || "");
        setValue("gender", (editingStudent.gender === "female" ? "female" : "male") as "male" | "female");
        setValue("residency", (editingStudent.residency === "boarding" ? "boarding" : "day") as "day" | "boarding");
        setValue("guardian_name", editingStudent.guardian_name || "");
        setValue("guardian_phone", editingStudent.guardian_phone || "");
    } else {
        reset();
    }
  }, [editingStudent, setValue, reset]);

  const onSubmit: SubmitHandler<StudentFormValues> = (data) => {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const payload = {
        ...data,
        guardian_phone: data.guardian_phone.replace(/[\s\-\(\)\+]/g, "").trim(),
      };

      if (editingStudent) {
        // Only include fields that have changed
        const updatePayload: Parameters<typeof updateStudent>[1] = {};
        if (data.full_name !== editingStudent.full_name) updatePayload.full_name = data.full_name;
        if (data.class_name !== editingStudent.class_name) updatePayload.class_name = data.class_name;
        if (data.stream !== editingStudent.stream) updatePayload.stream = data.stream;
        if (data.gender !== editingStudent.gender) updatePayload.gender = data.gender as "male" | "female";
        if (data.residency !== editingStudent.residency) updatePayload.residency = data.residency as "day" | "boarding";
        if (data.guardian_name !== editingStudent.guardian_name) updatePayload.guardian_name = data.guardian_name;
        if (payload.guardian_phone !== editingStudent.guardian_phone) updatePayload.guardian_phone = payload.guardian_phone;

        const result = await updateStudent(editingStudent.id, updatePayload);
        if (result.error) {
          setError(result.error);
        } else {
          setSuccess("Student updated successfully.");
          setStudents(prev => prev.map(s => s.id === editingStudent.id ? { ...s, ...result.student } : s));
          setEditingStudent(null);
          router.refresh();
        }
      } else {
        const result = await createStudent({ ...payload, discount_ugx: Number(data.discount_ugx || 0) });
        if (result.error) {
          setError(result.error);
        } else {
          reset();
          setSuccess("Student created successfully.");
          if (result.student) {
            const newStudent = result.student as unknown as Student;
            setStudents(prev => [newStudent, ...prev]);
            setKpiCounts(prev => ({
              total: prev.total + 1,
              day: newStudent.residency === 'day' ? prev.day + 1 : prev.day,
              boarding: newStudent.residency === 'boarding' ? prev.boarding + 1 : prev.boarding,
            }));
          }
          router.refresh();
        }
      }
    });
  };

  const filtered = students.filter(s => {
    const matchesSearch = s.full_name.toLowerCase().includes(search.toLowerCase()) || 
           (s.admission_number || "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus = showInactive ? true : s.is_active;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 max-w-full overflow-x-hidden">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card><CardContent className="p-4">Total: {kpiCounts.total}</CardContent></Card>
        <Card><CardContent className="p-4">Day: {kpiCounts.day}</CardContent></Card>
        <Card><CardContent className="p-4">Boarding: {kpiCounts.boarding}</CardContent></Card>
        <Card><CardContent className="p-4">Balances: {formatUGX(0)}</CardContent></Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-2 justify-between items-start sm:items-center">
        <Input 
          placeholder="Search students..." 
          value={search} 
          onChange={(e) => setSearch(e.target.value)} 
          className="max-w-sm"
        />
        <div className="flex gap-2 items-center">
          {currentUserRole === 'director' && (
            <div className="flex items-center gap-2">
              <span className="text-sm">Show Inactive</span>
              <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
            </div>
          )}
          <Button 
            onClick={() => setShowAddForm(prev => !prev)}
            disabled={isPending}
          >
            {showAddForm ? "Cancel" : "Add Student"}
          </Button>
        </div>
      </div>

      {(showAddForm || editingStudent) && (
        <Card>
          <CardHeader>
            <CardTitle>{editingStudent ? "Edit Student" : "Add New Student"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
              <div className="space-y-2">
                <label className="text-sm font-medium">Full Name</label>
                <Input {...register("full_name")} placeholder="e.g. John Doe" />
                {formErrors.full_name && <p className="text-xs text-destructive">{formErrors.full_name.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Admission Number (Optional)</label>
                <Input {...register("admission_number")} placeholder="e.g. SHM-2026-001 (auto if empty)" />
                {formErrors.admission_number && <p className="text-xs text-destructive">{formErrors.admission_number.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Class Name</label>
                <Input {...register("class_name")} placeholder="e.g. Senior 1" />
                {formErrors.class_name && <p className="text-xs text-destructive">{formErrors.class_name.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Stream (Optional)</label>
                <Input {...register("stream")} placeholder="e.g. East" />
                {formErrors.stream && <p className="text-xs text-destructive">{formErrors.stream.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Gender</label>
                <select 
                  {...register("gender")}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
                {formErrors.gender && <p className="text-xs text-destructive">{formErrors.gender.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Residency</label>
                <select 
                  {...register("residency")}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="day">Day</option>
                  <option value="boarding">Boarding</option>
                </select>
                {formErrors.residency && <p className="text-xs text-destructive">{formErrors.residency.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Guardian Name</label>
                <Input {...register("guardian_name")} placeholder="e.g. Jane Doe" />
                {formErrors.guardian_name && <p className="text-xs text-destructive">{formErrors.guardian_name.message}</p>}
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Guardian Phone</label>
                <Input {...register("guardian_phone")} placeholder="e.g. 0770000000" />
                {formErrors.guardian_phone && <p className="text-xs text-destructive">{formErrors.guardian_phone.message}</p>}
              </div>

              {!editingStudent && (
                <div className="space-y-2">
                    <label className="text-sm font-medium">Discount (UGX)</label>
                    <Input {...register("discount_ugx")} type="number" placeholder="0" />
                    {formErrors.discount_ugx && <p className="text-xs text-destructive">{formErrors.discount_ugx.message}</p>}
                </div>
              )}

              <div className="col-span-full md:mt-2">
                <Button type="submit" disabled={isPending} className="w-full md:w-auto">
                  {isPending ? "Saving..." : (editingStudent ? "Update Student" : "Create Student")}
                </Button>
                {editingStudent && (
                    <Button type="button" variant="outline" onClick={() => setEditingStudent(null)} className="ml-2 w-full md:w-auto">
                        Cancel Edit
                    </Button>
                )}
              </div>

              {error && <div className="col-span-full p-3 rounded-md bg-destructive/10 text-destructive text-sm">{error}</div>}
              {success && <div className="col-span-full p-3 rounded-md bg-green-500/10 text-green-700 text-sm">{success}</div>}
            </form>
          </CardContent>
        </Card>
      )}

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Admission No</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Residency</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length > 0 ? (
              filtered.map(student => (
                <TableRow key={student.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setSelectedStudent(student)}>
                  <TableCell>{student.admission_number}</TableCell>
                  <TableCell>{student.full_name}</TableCell>
                  <TableCell className="capitalize">{student.residency}</TableCell>
                  <TableCell>
                    <StatusBadge 
                      status={student.is_active ? 'success' : 'neutral'} 
                      label={student.is_active ? 'Active' : 'Inactive'} 
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setEditingStudent(student); }}>Edit</Button>
                        <Button variant="ghost" size="sm" onClick={(e) => handleOpenPayment(student, e)}>Record Payment</Button>
                        <Button variant="ghost" size="sm" onClick={(e) => handleWhatsAppReminder(student, e)}>WhatsApp Reminder</Button>
                      </div>
                      {whatsappNotices[student.id] && (
                        <span className="text-xs text-destructive">{whatsappNotices[student.id]}</span>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                  No students found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSelectedStudent(null)}>
          <div className="bg-background rounded-lg shadow-lg w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Student Details</h2>
              <Button variant="ghost" onClick={() => setSelectedStudent(null)}>Close</Button>
            </div>
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-medium text-muted-foreground">Full Name</h4>
                <p className="text-lg">{selectedStudent.full_name}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Admission No</h4>
                  <p>{selectedStudent.admission_number}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Class/Stream</h4>
                  <p>{selectedStudent.class_name} {selectedStudent.stream}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Residency</h4>
                  <p className="capitalize">{selectedStudent.residency}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground">Gender</h4>
                  <p className="capitalize">{selectedStudent.gender || 'N/A'}</p>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-medium text-muted-foreground">Guardian Details</h4>
                <p>{selectedStudent.guardian_name}</p>
                <p>{selectedStudent.guardian_phone}</p>
              </div>
              <div className="space-y-4">
                <div className="flex gap-2 flex-wrap">
                  <Button onClick={() => { setSelectedStudent(null); setEditingStudent(selectedStudent); }}>Edit</Button>
                  <Button variant="outline" onClick={(e) => handleOpenPayment(selectedStudent, e)}>Record Payment</Button>
                  {(currentUserRole === 'director' || currentUserRole === 'headteacher') && (
                    <Button variant="outline" onClick={async () => {
                      const res = await toggleStudentActiveStatus(selectedStudent.id, !selectedStudent.is_active);
                      if (res.success) window.location.reload();
                    }}>
                      {selectedStudent.is_active ? 'Deactivate' : 'Reactivate'}
                    </Button>
                  )}
                  {currentUserRole === 'director' && (
                    <Button variant="destructive" onClick={async () => {
                      if (confirm("Hard delete student?")) {
                        const res = await deleteStudent(selectedStudent.id);
                        if (res.error) alert(res.error);
                        else window.location.reload();
                      }
                    }}>Delete</Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {paymentStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setPaymentStudent(null)}>
          <div className="bg-background rounded-lg shadow-lg w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Record Payment: {paymentStudent.full_name}</h2>
              <Button variant="ghost" onClick={() => setPaymentStudent(null)}>Close</Button>
            </div>

            {paymentResult?.success && paymentResult.details ? (
              <div className="space-y-6">
                <div id="printable-receipt" className="border p-6 rounded-lg space-y-4 bg-white text-black shadow-sm">
                  <div className="text-center border-b pb-4">
                    <h3 className="text-xl font-bold">{paymentResult.details.schoolName}</h3>
                    <p className="text-sm text-gray-600">Official Fee Payment Receipt</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><span className="font-semibold">Receipt ID:</span> {paymentResult.receiptId}</div>
                    <div><span className="font-semibold">Date:</span> {paymentResult.details.date}</div>
                    <div><span className="font-semibold">Student Name:</span> {paymentResult.details.studentName}</div>
                    <div><span className="font-semibold">Admission No:</span> {paymentResult.details.admissionNo || 'N/A'}</div>
                    <div><span className="font-semibold">Method:</span> <span className="capitalize">{paymentResult.details.method}</span></div>
                    <div><span className="font-semibold">Amount Paid:</span> UGX {paymentResult.details.amountPaid.toLocaleString()}</div>
                    <div className="col-span-2"><span className="font-semibold">Remaining Balance:</span> UGX {paymentResult.details.remainingBalance.toLocaleString()}</div>
                  </div>
                  <div className="text-center text-xs text-gray-500 pt-4 border-t">
                    Thank you for your payment!
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button onClick={() => window.print()} variant="default">Print Receipt</Button>
                  <Button onClick={() => setPaymentStudent(null)} variant="outline">Done</Button>
                </div>
              </div>
            ) : loadingInvoices ? (
              <div className="py-8 text-center text-muted-foreground">Loading fee invoices...</div>
            ) : studentInvoices.filter((inv: FeeInvoice) => Number(inv.balance_ugx) > 0).length === 0 ? (
              <div className="p-6 rounded-md bg-muted text-center space-y-3">
                <p className="text-sm text-muted-foreground">This student has no unpaid or partial fee invoices.</p>
                <Link href="/fees" className="text-sm text-primary underline block font-medium">
                  Go to /fees to manage or create fee invoices
                </Link>
                <div className="pt-2">
                  <Button variant="outline" onClick={() => setPaymentStudent(null)}>Close</Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRecordPaymentSubmit} className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Select Unpaid/Partial Invoice</label>
                  <select 
                    className="w-full mt-1 border rounded-md px-3 py-2 text-sm bg-background"
                    value={selectedInvoiceId}
                    onChange={(e) => {
                      setSelectedInvoiceId(e.target.value);
                      const inv = studentInvoices.find((i: FeeInvoice) => i.id === e.target.value);
                      if (inv) setPaymentAmount(String(inv.balance_ugx));
                    }}
                  >
                    {studentInvoices.filter((inv: FeeInvoice) => Number(inv.balance_ugx) > 0).map((inv: FeeInvoice) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.term_label} - Billed: UGX {Number(inv.amount_ugx).toLocaleString()} (Balance: UGX {Number(inv.balance_ugx).toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium">Amount Paid (UGX)</label>
                  <Input 
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    required
                    min={1}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Payment Method</label>
                  <select 
                    className="w-full mt-1 border rounded-md px-3 py-2 text-sm bg-background capitalize"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                  >
                    <option value="cash">Cash</option>
                    <option value="momo_pay">Mobile Money (MoMo)</option>
                    <option value="bank">Bank Deposit</option>
                    <option value="schoolpay">SchoolPay</option>
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium">External Reference / Transaction ID (Optional)</label>
                  <Input 
                    value={externalRef}
                    onChange={(e) => setExternalRef(e.target.value)}
                    placeholder="e.g. TXN123456"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Payer Phone (Optional)</label>
                  <Input 
                    value={payerPhone}
                    onChange={(e) => setPayerPhone(e.target.value)}
                    placeholder="07XXXXXXXX"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium">Notes (Optional)</label>
                  <Input 
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    placeholder="Additional notes"
                  />
                </div>

                {error && <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm">{error}</div>}
                {success && <div className="p-3 rounded-md bg-green-500/10 text-green-700 text-sm">{success}</div>}

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setPaymentStudent(null)}>Cancel</Button>
                  <Button type="submit" disabled={isPending}>{isPending ? "Recording..." : "Record Payment"}</Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
