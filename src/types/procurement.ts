import { z } from "zod";

export const ProcurementStatusSchema = z.enum(['pending_approval', 'approved', 'rejected', 'delivered_paid']);
export type ProcurementStatus = z.infer<typeof ProcurementStatusSchema>;

export interface ProcurementItem {
  id: string;
  procurement_id: string;
  item_name: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total_price: number;
}

export interface Procurement {
  id: string;
  school_id: string;
  lpo_number: string;
  department: string;
  supplier_name: string;
  supplier_phone?: string;
  term: string;
  notes?: string;
  total_amount: number;
  status: ProcurementStatus;
  requested_by_name: string;
  requested_by_id: string;
  approved_by_name?: string;
  approved_at?: string;
  rejection_reason?: string;
  created_at: string;
  items?: ProcurementItem[];
}
