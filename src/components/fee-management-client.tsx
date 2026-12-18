"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createFeeStructure, toggleFeeStructure, FeeStructure } from "@/actions/fees";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const FeeSchema = z.object({
  name: z.string().min(1),
  amount_ugx: z.string().min(1),
  term_label: z.string().min(1),
});

type FeeFormValues = z.infer<typeof FeeSchema>;

export default function FeeManagementClient({ feeStructures }: { feeStructures: FeeStructure[] }) {
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, reset } = useForm<FeeFormValues>({
    resolver: zodResolver(FeeSchema),
  });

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
          <form onSubmit={handleSubmit(onSubmit)} className="flex gap-4">
            <Input {...register("name")} placeholder="Fee Name" />
            <Input {...register("amount_ugx")} type="number" placeholder="Amount (UGX)" />
            <Input {...register("term_label")} placeholder="Term (e.g. Term 1 2026)" />
            <Button disabled={loading}>Create</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fee Structures</CardTitle>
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
              {feeStructures.map((fs) => (
                <TableRow key={fs.id}>
                  <TableCell>{fs.name}</TableCell>
                  <TableCell>{fs.amount_ugx.toLocaleString()}</TableCell>
                  <TableCell>{fs.term_label}</TableCell>
                  <TableCell>{fs.is_active ? "Active" : "Inactive"}</TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      onClick={() => toggleFeeStructure(fs.id, !fs.is_active)}
                    >
                      {fs.is_active ? "Deactivate" : "Activate"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
