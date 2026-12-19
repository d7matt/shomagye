"use client";

export type StudentJoin = {
  full_name?: string | null;
  admission_no?: string | null;
  admission_number?: string | null;
};

export const getStudentInfo = (inv: { students?: StudentJoin | StudentJoin[] | null }) => {
  const student = Array.isArray(inv.students) ? inv.students[0] : inv.students;
  return {
    fullName: student?.full_name?.trim() || "N/A",
    admissionNumber: student?.admission_number?.trim() || student?.admission_no?.trim() || "N/A",
  };
};

export interface FeeInvoice {
  id: string;
  amount_ugx: number;
  balance_ugx: number;
  status: string;
  term_label: string;
  students?: StudentJoin | StudentJoin[] | null;
}
import { useState, useMemo, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { billActiveStudents } from "@/actions/students";
import { createFeeStructure, toggleFeeStructure, FeeStructure, billSelectedStudents } from "@/actions/fees";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { formatUGX } from "@/lib/formatters";
import { StatusBadge } from "@/components/status-badge";

const FeeSchema = z.object({
  name: z.string().min(1, "Name is required"),
  amount_ugx: z.string().min(1, "Amount is required"),
  term_label: z.string().min(1, "Term label is required"),
});

type FeeFormValues = z.infer<typeof FeeSchema>;

export default function FeeManagementClient({ feeStructures, students }: { feeStructures: FeeStructure[], students: Array<{ id: string, full_name: string, admission_number: string }> }) {
  const router = useRouter();
  const [structures, setStructures] = useState(feeStructures);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loadingIds, setLoadingIds] = useState<Record<string, boolean>>({});
  const [billingIds, setBillingIds] = useState<Record<string, boolean>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, string | null>>({});
  const [search, setSearch] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [discount, setDiscount] = useState("");
  const [billingStructure, setBillingStructure] = useState<FeeStructure | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStructures(feeStructures);
  }, [feeStructures]);

  const { register, handleSubmit, reset, formState: { errors: formErrors } } = useForm<FeeFormValues>({
    resolver: zodResolver(FeeSchema),
  });

  const filteredStructures = useMemo(() => {
    return structures.filter((fs) => 
        fs.name.toLowerCase().includes(search.toLowerCase()) || 
        fs.term_label.toLowerCase().includes(search.toLowerCase())
    );
  }, [structures, search]);

  const handleToggle = async (id: string, is_active: boolean) => {
    setLoadingIds(prev => ({ ...prev, [id]: true }));
    setRowErrors(prev => ({ ...prev, [id]: null }));

    const originalStructures = [...structures];
    setStructures(prev => prev.map(fs => fs.id === id ? { ...fs, is_active: !is_active } : fs));

    try {
      const result = await toggleFeeStructure(id, !is_active);
      if (result.error) {
        setRowErrors(prev => ({ ...prev, [id]: result.error || "Failed to toggle status" }));
        setStructures(originalStructures);
      } else {
        router.refresh();
      }
    } catch {
      setRowErrors(prev => ({ ...prev, [id]: "An unexpected error occurred" }));
      setStructures(originalStructures);
    } finally {
      setLoadingIds(prev => ({ ...prev, [id]: false }));
    }
  };

  const handleBill = async (id: string) => {
    setBillingIds(prev => ({ ...prev, [id]: true }));
    setRowErrors(prev => ({ ...prev, [id]: null }));
    try {
        const result = await billActiveStudents(id);
        if (result.error) {
            setRowErrors(prev => ({ ...prev, [id]: result.error || "Failed to bill" }));
        } else {
            setSuccess("Students billed successfully");
            router.refresh();
        }
    } catch {
        setRowErrors(prev => ({ ...prev, [id]: "An unexpected error occurred" }));
    } finally {
        setBillingIds(prev => ({ ...prev, [id]: false }));
    }
  };

  const filteredStudents = useMemo(() => {
    return students.filter((s) => 
        s.full_name.toLowerCase().includes(studentSearch.toLowerCase()) || 
        s.admission_number.toLowerCase().includes(studentSearch.toLowerCase())
    );
  }, [students, studentSearch]);

  const toggleStudent = (id: string) => {
    setSelectedStudentIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
    });
  };

  const toggleAllStudents = () => {
    if (selectedStudentIds.size === filteredStudents.length) {
        setSelectedStudentIds(new Set());
    } else {
        setSelectedStudentIds(new Set(filteredStudents.map(s => s.id)));
    }
  };

  const handleBillSelected = async () => {
    if (!billingStructure) return;
    setBillingIds(prev => ({ ...prev, [billingStructure.id]: true }));
    setError(null);
    setWarning(null);
    setSuccess(null);
    try {
        const result = await billSelectedStudents(billingStructure.id, Array.from(selectedStudentIds), Number(discount));
        if (result.error === "No new invoices created - all selected students already have invoices for this fee structure/term.") {
            setWarning(result.error);
            setBillingStructure(null);
            setSelectedStudentIds(new Set());
            setDiscount("");
        } else if (result.error) {
            setError(result.error);
        } else {
            setSuccess(`Billed ${result.createdCount} students (${result.skippedCount} skipped)`);
            setBillingStructure(null);
            setSelectedStudentIds(new Set());
            setDiscount("");
            router.refresh();
        }
    } catch {
        setError("An unexpected error occurred.");
    } finally {
        setBillingIds(prev => ({ ...prev, [billingStructure.id]: false }));
    }
  };

  const onSubmit: SubmitHandler<FeeFormValues> = (data) => {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const result = await createFeeStructure({
        name: data.name,
        amount_ugx: Number(data.amount_ugx),
        term_label: data.term_label,
        is_active: true,
      });

      if (result.error) {
        setError(result.error);
      } else {
        reset();
        setSuccess("Fee structure created successfully.");
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Create Fee Structure</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start">
            <div className="space-y-2">
              <label className="text-sm font-medium">Fee Name</label>
              <Input {...register("name")} placeholder="e.g. Tuition Fee" />
              {formErrors.name && <p className="text-xs text-destructive">{formErrors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Amount (UGX)</label>
              <Input {...register("amount_ugx")} type="number" placeholder="e.g. 500000" />
              <p className="text-[0.7rem] text-muted-foreground">Enter amount in UGX (e.g. 500,000)</p>
              {formErrors.amount_ugx && <p className="text-xs text-destructive">{formErrors.amount_ugx.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Term</label>
              <Input {...register("term_label")} placeholder="e.g. Term 1 2026" />
              <p className="text-[0.7rem] text-muted-foreground">Format: Term X YYYY</p>
              {formErrors.term_label && <p className="text-xs text-destructive">{formErrors.term_label.message}</p>}
            </div>
            <div className="md:mt-6">
              <Button type="submit" disabled={isPending} className="w-full">
                  {isPending ? "Creating..." : "Create Structure"}
              </Button>
            </div>
            {error && <div className="col-span-full p-3 rounded-md bg-destructive/10 text-destructive text-sm">{error}</div>}
            {warning && <div className="col-span-full p-3 rounded-md bg-amber-500/10 text-amber-700 text-sm">{warning}</div>}
            {success && <div className="col-span-full p-3 rounded-md bg-green-500/10 text-green-700 text-sm">{success}</div>}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Fee Structures</CardTitle>
          <Input 
            className="max-w-xs"
            placeholder="Search structures..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Term</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredStructures.length > 0 ? (
                filteredStructures.map((fs) => (
                    <TableRow key={fs.id}>
                    <TableCell className="font-medium">{fs.name}</TableCell>
                    <TableCell className="tabular-nums">{formatUGX(fs.amount_ugx)}</TableCell>
                    <TableCell>{fs.term_label}</TableCell>
                    <TableCell>
                        <StatusBadge 
                            status={fs.is_active ? "success" : "neutral"} 
                            label={fs.is_active ? "Active" : "Inactive"}
                        />
                    </TableCell>
                    <TableCell>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={loadingIds[fs.id]}
                            onClick={() => handleToggle(fs.id, fs.is_active)}
                        >
                            {loadingIds[fs.id] ? "Updating..." : fs.is_active ? "Deactivate" : "Activate"}
                        </Button>
                        {fs.is_active && (
                            <>
                                <Button
                                    variant="default"
                                    size="sm"
                                    disabled={billingIds[fs.id]}
                                    onClick={() => handleBill(fs.id)}
                                >
                                    {billingIds[fs.id] ? "Billing..." : "Bill All"}
                                </Button>
                                <Button
                                    variant="secondary"
                                    size="sm"
                                    className="ml-2"
                                    onClick={() => setBillingStructure(fs)}
                                >
                                    Bill Students
                                </Button>
                            </>
                        )}
                        {rowErrors[fs.id] && <p className="text-xs text-destructive mt-1">{rowErrors[fs.id]}</p>}
                    </TableCell>
                    </TableRow>
                ))
              ) : (
                  <TableRow>
                      <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                          No fee structures found.
                      </TableCell>
                  </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Bill Students Modal */}
      {billingStructure && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <Card className="w-full max-w-2xl max-h-[80vh] flex flex-col">
                <CardHeader>
                    <CardTitle>Bill Students: {billingStructure.name} ({billingStructure.term_label})</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 overflow-auto">
                    <div className="flex gap-2 mb-4">
                        <Input placeholder="Search students..." value={studentSearch} onChange={e => setStudentSearch(e.target.value)} />
                        <Input type="number" placeholder="Discount (UGX)" value={discount} onChange={e => setDiscount(e.target.value)} />
                    </div>
                    <Button variant="outline" size="sm" onClick={toggleAllStudents} className="mb-2" disabled={filteredStudents.length === 0}>
                        {selectedStudentIds.size === filteredStudents.length && filteredStudents.length > 0 ? "Deselect All" : "Select All Filtered"}
                    </Button>
	                    <div className="border rounded-md max-h-60 overflow-auto">
	                        {filteredStudents.length > 0 ? (
	                            filteredStudents.map(s => (
	                                <div key={s.id} className="flex items-center gap-2 p-2 border-b last:border-b-0">
	                                    <input type="checkbox" checked={selectedStudentIds.has(s.id)} onChange={() => toggleStudent(s.id)} />
	                                    <span>{s.full_name} ({s.admission_number})</span>
	                                </div>
	                            ))
	                        ) : (
	                            <div className="p-4 text-center text-muted-foreground">
                                    {students.length === 0 ? "0 school students loaded." : "No students match your filter."}
                                </div>
	                        )}
	                    </div>
                </CardContent>
                <div className="p-4 border-t flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setBillingStructure(null)}>Cancel</Button>
                    <Button onClick={handleBillSelected} disabled={selectedStudentIds.size === 0 || billingIds[billingStructure.id]}>
                        {billingIds[billingStructure.id] ? "Billing..." : `Bill ${selectedStudentIds.size} Students`}
                    </Button>
                </div>
            </Card>
        </div>
      )}
    </div>
  );
}
