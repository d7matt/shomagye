import { z } from "zod";

export const PaymentMethodSchema = z.enum(['cash', 'bank', 'momo', 'airtel']);
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export interface Wallet {
  id: string;
  school_id: string;
  name: string;
  balance: number;
}

export interface SchoolExpense {
  id: string;
  school_id: string;
  amount: number;
  category: string;
  payment_method: PaymentMethod;
  wallet_id: string;
  term: string;
  description?: string;
  recorded_by: string;
  created_at: string;
  is_reversed: boolean;
  reversal_reason?: string | null;
}

export interface NonFeeIncome {
  id: string;
  school_id: string;
  amount: number;
  category: string;
  income_source: 'Uniforms' | 'School Van' | 'Admission Forms' | 'Canteen/Hall Hire';
  description?: string;
  received_at: string;
  term: string;
  wallet_id: string;
  recorded_by: string;
  created_at: string;
  is_reversed: boolean;
  reversal_reason?: string | null;
}
