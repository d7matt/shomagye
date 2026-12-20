"use client";

import { Button } from "@/components/ui/button";
import { formatUGX } from "@/lib/formatters";

interface ProfitLossTabProps {
  currentTerm: string;
  incomeGroups: Record<string, number>;
  expenseGroups: Record<string, number>;
}

export function AccountantProfitLossTab({ currentTerm, incomeGroups, expenseGroups }: ProfitLossTabProps) {
  const totalIncome = Object.values(incomeGroups).reduce((a, b) => a + b, 0);
  const totalExpense = Object.values(expenseGroups).reduce((a, b) => a + b, 0);
  const netSurplus = totalIncome - totalExpense;

  function handleExportCsv() {
    let csv = "Category,Type,Amount (UGX)\n";
    for (const [k, v] of Object.entries(incomeGroups)) {
      csv += `"${k}","Income",${v}\n`;
    }
    for (const [k, v] of Object.entries(expenseGroups)) {
      csv += `"${k}","Expense",${v}\n`;
    }
    csv += `"Total Income","",${totalIncome}\n`;
    csv += `"Total Expenditure","",${totalExpense}\n`;
    csv += `"Net Surplus/Deficit","",${netSurplus}\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Profit_And_Loss_${currentTerm.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Termly Profit & Loss Summary</h2>
          <p className="text-sm text-muted-foreground">{currentTerm} Financial Statement</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportCsv}>Export CSV</Button>
          <Button variant="outline" onClick={handlePrint}>Print Statement</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Income Breakdown */}
        <div className="border rounded-md bg-card p-6 space-y-4">
          <h3 className="font-semibold text-lg border-b pb-2">Income Sources</h3>
          <div className="space-y-2">
            {Object.entries(incomeGroups).map(([source, amount]) => (
              <div key={source} className="flex justify-between text-sm py-1 border-b border-muted/50">
                <span className="text-muted-foreground">{source}</span>
                <span className="font-semibold">{formatUGX(amount)}</span>
              </div>
            ))}
          </div>
          <div className="flex justify-between text-base font-bold pt-2 border-t">
            <span>Total Income</span>
            <span className="text-emerald-600">{formatUGX(totalIncome)}</span>
          </div>
        </div>

        {/* Expense Breakdown */}
        <div className="border rounded-md bg-card p-6 space-y-4">
          <h3 className="font-semibold text-lg border-b pb-2">Expenditure Categories</h3>
          <div className="space-y-2">
            {Object.entries(expenseGroups).length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">No expenses recorded for this term.</p>
            ) : (
              Object.entries(expenseGroups).map(([category, amount]) => (
                <div key={category} className="flex justify-between text-sm py-1 border-b border-muted/50">
                  <span className="text-muted-foreground">{category}</span>
                  <span className="font-semibold">{formatUGX(amount)}</span>
                </div>
              ))
            )}
          </div>
          <div className="flex justify-between text-base font-bold pt-2 border-t">
            <span>Total Expenditure</span>
            <span className="text-destructive">{formatUGX(totalExpense)}</span>
          </div>
        </div>
      </div>

      {/* Net Summary Card */}
      <div className="border rounded-md bg-card p-6 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h4 className="font-semibold text-base">Net Term Result</h4>
          <p className="text-sm text-muted-foreground">Overall financial standing for {currentTerm}</p>
        </div>
        <div className={`text-2xl font-bold ${netSurplus >= 0 ? 'text-emerald-600' : 'text-destructive'}`}>
          {formatUGX(netSurplus)} {netSurplus >= 0 ? '(Surplus)' : '(Deficit)'}
        </div>
      </div>
    </div>
  );
}
