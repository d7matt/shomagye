"use client";

// Remove unused Skeleton import
import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createFeeStructure, toggleFeeStructure, FeeStructure } from "@/actions/fees";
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

export default function FeeManagementClient({ feeStructures }: { feeStructures: FeeStructure[] }) {
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FeeFormValues>({
    resolver: zodResolver(FeeSchema),
  });

  const filteredStructures = useMemo(() => {
    return feeStructures.filter((fs) => 
        fs.name.toLowerCase().includes(search.toLowerCase()) || 
        fs.term_label.toLowerCase().includes(search.toLowerCase())
    );
  }, [feeStructures, search]);

  const onSubmit: SubmitHandler<FeeFormValues> = async (data) => {
    setLoading(true);
    try {
      await createFeeStructure({
        name: data.name,
        amount_ugx: Number(data.amount_ugx),
        term_label: data.term_label,
        is_active: true,
      });
      reset();
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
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
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Amount (UGX)</label>
              <Input {...register("amount_ugx")} type="number" placeholder="e.g. 500000" />
              <p className="text-[0.7rem] text-muted-foreground">Enter amount in UGX (e.g. 500,000)</p>
              {errors.amount_ugx && <p className="text-xs text-destructive">{errors.amount_ugx.message}</p>}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Term</label>
              <Input {...register("term_label")} placeholder="e.g. Term 1 2026" />
              <p className="text-[0.7rem] text-muted-foreground">Format: Term X YYYY</p>
              {errors.term_label && <p className="text-xs text-destructive">{errors.term_label.message}</p>}
            </div>
            <div className="md:mt-6">
              <Button disabled={loading} className="w-full">
                  {loading ? "Creating..." : "Create Structure"}
              </Button>
            </div>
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
                        onClick={() => toggleFeeStructure(fs.id, !fs.is_active)}
                        >
                        {fs.is_active ? "Deactivate" : "Activate"}
                        </Button>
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
    </div>
  );
}
