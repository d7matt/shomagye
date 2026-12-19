"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
// formatUGX is kept if needed later, or used in table
import { formatUGX } from "@/lib/formatters";

interface Student {
  id: string;
  admission_number: string;
  full_name: string;
  residency: string;
  is_active: boolean;
}

export function StudentsClient({ 
  initialStudents, 
  kpis 
}: { 
  initialStudents: Student[];
  kpis: { total: number; day: number; boarding: number };
}) {
  const [search, setSearch] = useState("");
  
  const filtered = initialStudents.filter(s => 
    s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    s.admission_number?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardContent className="p-4">Total: {kpis.total}</CardContent></Card>
        <Card><CardContent className="p-4">Day: {kpis.day}</CardContent></Card>
        <Card><CardContent className="p-4">Boarding: {kpis.boarding}</CardContent></Card>
        <Card><CardContent className="p-4">Balances: {formatUGX(0)}</CardContent></Card>
      </div>

      <div className="flex gap-2">
        <Input 
          placeholder="Search students..." 
          value={search} 
          onChange={(e) => setSearch(e.target.value)} 
          className="max-w-sm"
        />
        <Button>Add Student</Button>
      </div>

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
          {filtered.map(student => (
            <TableRow key={student.id}>
              <TableCell>{student.admission_number}</TableCell>
              <TableCell>{student.full_name}</TableCell>
              <TableCell>{student.residency}</TableCell>
              <TableCell>
                <StatusBadge 
                  status={student.is_active ? 'success' : 'neutral'} 
                  label={student.is_active ? 'Active' : 'Inactive'} 
                />
              </TableCell>
              <TableCell>
                <Button variant="ghost" size="sm">Edit</Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
