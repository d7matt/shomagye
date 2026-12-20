export interface PayrollCalculation {
  grossPay: number;
  nssfEmployee: number;
  nssfEmployer: number;
  payeTax: number;
  netPay: number;
}

export interface PayrollItemRecord {
  id?: string;
  run_id?: string;
  staff_id: string;
  basic_salary: number;
  allowances: number;
  gross_pay: number;
  nssf_employee: number;
  nssf_employer: number;
  paye_tax: number;
  net_pay: number;
}

export interface PayrollRunRecord {
  id: string;
  school_id: string;
  term: string;
  month_label: string;
  status: 'draft' | 'paid';
  total_gross: number;
  total_nssf_employee: number;
  total_nssf_employer: number;
  total_paye: number;
  total_net: number;
  paid_by?: string | null;
  paid_at?: string | null;
  wallet_id?: string | null;
  payment_method?: string | null;
  created_at?: string;
  items?: PayrollItemRecord[];
}
