import { PayrollCalculation } from "@/types/payroll";

export function calculateUgandaPayroll(basicSalary: number, allowances: number): PayrollCalculation {
  const grossPay = Number(basicSalary || 0) + Number(allowances || 0);

  let payeTax = 0;
  if (grossPay <= 235_000) {
    payeTax = 0;
  } else if (grossPay <= 335_000) {
    payeTax = (grossPay - 235_000) * 0.10;
  } else if (grossPay <= 410_000) {
    payeTax = 10_000 + (grossPay - 335_000) * 0.20;
  } else if (grossPay <= 10_000_000) {
    payeTax = 25_000 + (grossPay - 410_000) * 0.30;
  } else {
    payeTax = 25_000 + (grossPay - 410_000) * 0.30 + (grossPay - 10_000_000) * 0.10;
  }

  const nssfEmployee = Math.round(grossPay * 0.05);
  const nssfEmployer = Math.round(grossPay * 0.10);
  const roundedPaye = Math.round(payeTax);
  const netPay = Math.round(grossPay - nssfEmployee - roundedPaye);

  return {
    grossPay,
    nssfEmployee,
    nssfEmployer,
    payeTax: roundedPaye,
    netPay,
  };
}
