"use client";

import { useState } from "react";
import { AccountantKpiStrip } from "@/components/accountant/accountant-kpi-strip";
import { AccountantLedgerTab } from "@/components/accountant/accountant-ledger-tab";
import { AccountantProfitLossTab } from "@/components/accountant/accountant-profit-loss-tab";
import { AccountantProcurementTab } from "@/components/accountant/accountant-procurement-tab";
import { AccountantPayrollTab } from "@/components/accountant/accountant-payroll-tab";
import type { Wallet } from "@/types/accountant";
import type { Procurement } from "@/types/procurement";

interface EntryItem {
  id: string;
  kind: 'tuition' | 'income' | 'expense';
  title: string;
  category: string;
  amount: number;
  direction: 'credit' | 'debit';
  date: string;
  payment_method: string;
  is_reversed: boolean;
  reversal_reason: string | null;
  term: string;
}

interface AccountantDashboardClientProps {
  availableTerms: string[];
  initialTerm: string;
  kpis: {
    totalIncome: number;
    totalExpenditure: number;
    netSurplusDeficit: number;
    wallets: Wallet[];
  };
  pl: {
    incomeGroups: Record<string, number>;
    expenseGroups: Record<string, number>;
  };
  combinedEntries: EntryItem[];
  procurements: Procurement[];
  userRole: string;
}

export function AccountantDashboardClient({
  availableTerms,
  initialTerm,
  kpis,
  pl,
  combinedEntries,
  procurements,
  userRole,
}: AccountantDashboardClientProps) {
  const [selectedTerm, setSelectedTerm] = useState(initialTerm);
  const [activeTab, setActiveTab] = useState<'ledger' | 'pl' | 'procurement' | 'payroll'>('ledger');

  function handleTermChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const term = e.target.value;
    setSelectedTerm(term);
    const url = new URL(window.location.href);
    url.searchParams.set("term", term);
    window.location.href = url.toString();
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Accountant Portal</h1>
          <p className="text-muted-foreground">Manage school wallets, income, expenses, and financial statements.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">Term:</span>
          <select
            value={selectedTerm}
            onChange={handleTermChange}
            className="border rounded-md px-3 py-1.5 text-sm bg-background font-medium"
          >
            {availableTerms.length === 0 ? (
              <option value={initialTerm}>{initialTerm}</option>
            ) : (
              availableTerms.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      <AccountantKpiStrip
        totalIncome={kpis.totalIncome}
        totalExpenditure={kpis.totalExpenditure}
        netSurplusDeficit={kpis.netSurplusDeficit}
        wallets={kpis.wallets}
      />

      {/* Tabs navigation */}
      <div className="flex border-b gap-6">
        <button
          onClick={() => setActiveTab('ledger')}
          className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
            activeTab === 'ledger'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Income & Expenses Ledger
        </button>
        <button
          onClick={() => setActiveTab('pl')}
          className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
            activeTab === 'pl'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Termly Profit & Loss Summary
        </button>
        <button
          onClick={() => setActiveTab('procurement')}
          className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
            activeTab === 'procurement'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Procurement & LPOs
        </button>
        <button
          onClick={() => setActiveTab('payroll')}
          className={`pb-3 text-sm font-medium transition-colors border-b-2 -mb-px ${
            activeTab === 'payroll'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Payroll & Payslips
        </button>
      </div>

      {activeTab === 'ledger' ? (
        <AccountantLedgerTab
          wallets={kpis.wallets}
          currentTerm={selectedTerm}
          entries={combinedEntries}
        />
      ) : activeTab === 'pl' ? (
        <AccountantProfitLossTab
          currentTerm={selectedTerm}
          incomeGroups={pl.incomeGroups}
          expenseGroups={pl.expenseGroups}
        />
      ) : activeTab === 'procurement' ? (
        <AccountantProcurementTab
          procurements={procurements}
          wallets={kpis.wallets}
          currentTerm={selectedTerm}
          userRole={userRole}
        />
      ) : (
        <AccountantPayrollTab
          initialTerm={selectedTerm}
          availableTerms={availableTerms}
          userRole={userRole}
        />
      )}
    </div>
  );
}
