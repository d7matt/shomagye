"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { formatUGX } from "@/lib/formatters";
import { createStudent, updateStudent } from "@/actions/students";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

export interface Student {
  id: string;
  admission_number: string;
  full_name: string;
  residency: string;
  gender?: string;
  class_name?: string;
  stream?: string;
  guardian_name?: string;
  guardian_phone?: string;
  is_active: boolean;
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
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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
        setValue("admission_number", editingStudent.admission_number);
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
        discount_ugx: Number(data.discount_ugx || 0),
      };

      if (editingStudent) {
        const result = await updateStudent(editingStudent.id, payload);
        if (result.error) {
          setError(result.error);
        } else {
          setSuccess("Student updated successfully.");
          setStudents(prev => prev.map(s => s.id === editingStudent.id ? { ...s, ...result.student } : s));
          setEditingStudent(null);
          router.refresh();
        }
      } else {
        const result = await createStudent(payload);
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

  const filtered = students.filter(s => 
    s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    s.admission_number?.toLowerCase().includes(search.toLowerCase())
  );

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
        <Button 
          onClick={() => setShowAddForm(prev => !prev)}
          disabled={isPending}
        >
          {showAddForm ? "Cancel" : "Add Student"}
        </Button>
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

              <div className="space-y-2">
                <label className="text-sm font-medium">Discount (UGX)</label>
                <Input {...register("discount_ugx")} type="number" placeholder="0" />
                {formErrors.discount_ugx && <p className="text-xs text-destructive">{formErrors.discount_ugx.message}</p>}
              </div>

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
                <TableRow key={student.id}>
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
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setEditingStudent(student)}>Edit</Button>
                      <Button variant="ghost" size="sm" onClick={() => alert("Record Payment Coming Soon")}>Record Payment</Button>
                      <Button variant="ghost" size="sm" onClick={() => alert("WhatsApp Reminder Coming Soon")}>WhatsApp Reminder</Button>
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
    </div>
  );
}
