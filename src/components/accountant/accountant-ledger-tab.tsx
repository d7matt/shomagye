"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { recordSchoolExpense, recordNonFeeIncome, reverseLedgerEntry } from "@/actions/accountant";
import { formatUGX } from "@/lib/formatters";
import type { Wallet } from "@/types/accountant";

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

interface AccountantLedgerTabProps {
  wallets: Wallet[];
  currentTerm: string;
  entries: EntryItem[];
}

const EXPENSE_CATEGORIES = [
  "Staff Salaries & Allowances",
  "Utilities (Power, Water)",
  "Maintenance & Repairs",
  "Teaching & Learning Materials",
  "Food & Catering",
  "Transport & Fuel",
  "Administration & Office Supplies",
  "Miscellaneous"
];

export function AccountantLedgerTab({ wallets, currentTerm, entries }: AccountantLedgerTabProps) {
  const [activeModal, setActiveModal] = useState<'none' | 'expense' | 'income' | 'reverse'>('none');
  const [selectedEntry, setSelectedEntry] = useState<EntryItem | null>(null);
  
  // Form states
  const [amount, setAmount] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const [walletId, setWalletId] = useState<string>(wallets[0]?.id || "");
  const [incomeSource, setIncomeSource] = useState<'Uniforms' | 'School Van' | 'Admission Forms' | 'Canteen/Hall Hire'>('Uniforms');
  const [description, setDescription] = useState<string>("");
  const [reversalReason, setReversalReason] = useState<string>("");
  
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleExpenseSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await recordSchoolExpense({
      amount: Number(amount),
      category,
      payment_method: paymentMethod,
      wallet_id: walletId,
      term: currentTerm,
      description
    });
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else {
      setActiveModal('none');
      setAmount("");
      setDescription("");
      window.location.reload();
    }
  }

  async function handleIncomeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await recordNonFeeIncome({
      amount: Number(amount),
      category: incomeSource,
      income_source: incomeSource,
      wallet_id: walletId,
      term: currentTerm,
      description
    });
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else {
      setActiveModal('none');
      setAmount("");
      setDescription("");
      window.location.reload();
    }
  }

  async function handleReverseSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEntry) return;
    setError(null);
    setLoading(true);
    const kind = selectedEntry.kind === 'expense' ? 'expense' : 'income';
    const res = await reverseLedgerEntry({
      kind,
      id: selectedEntry.id,
      reason: reversalReason
    });
    setLoading(false);
    if (res.error) {
      setError(res.error);
    } else {
      setActiveModal('none');
      setSelectedEntry(null);
      setReversalReason("");
      window.location.reload();
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h2 className="text-xl font-semibold tracking-tight">Income & Expenses Ledger</h2>
        <div className="flex gap-2">
          <Button onClick={() => { setActiveModal('income'); setWalletId(wallets[0]?.id || ""); setError(null); }}>Record Non-Fee Income</Button>
          <Button variant="outline" onClick={() => { setActiveModal('expense'); setWalletId(wallets[0]?.id || ""); setCategory(EXPENSE_CATEGORIES[0]); setError(null); }}>Record Expense</Button>
        </div>
      </div>

      <div className="border rounded-md bg-card overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-muted text-muted-foreground uppercase text-xs">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Type / Category</th>
              <th className="p-3">Description / Title</th>
              <th className="p-3">Method</th>
              <th className="p-3 text-right">Amount (UGX)</th>
              <th className="p-3 text-center">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {entries.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-muted-foreground">No ledger entries found for this term.</td>
              </tr>
            ) : (
              entries.map((item) => (
                <tr key={item.id} className={item.is_reversed ? "opacity-60 bg-muted/30" : ""}>
                  <td className="p-3 whitespace-nowrap">{new Date(item.date).toLocaleDateString()}</td>
                  <td className="p-3 whitespace-nowrap font-medium">
                    <span className={`px-2 py-0.5 rounded text-xs mr-2 ${
                      item.kind === 'tuition' ? 'bg-blue-100 text-blue-800' :
                      item.kind === 'income' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {item.kind === 'tuition' ? 'Tuition Fee' : item.kind === 'income' ? 'Non-Fee Income' : 'Expense'}
                    </span>
                    {item.category}
                  </td>
                  <td className="p-3">{item.title}</td>
                  <td className="p-3 uppercase text-xs text-muted-foreground">{item.payment_method}</td>
                  <td className={`p-3 text-right font-bold ${item.direction === 'credit' ? 'text-emerald-600' : 'text-destructive'}`}>
                    {item.direction === 'credit' ? '+' : '-'}{formatUGX(item.amount)}
                  </td>
                  <td className="p-3 text-center">
                    {item.is_reversed ? (
                      <span className="px-2 py-0.5 rounded text-xs bg-red-100 text-red-800" title={item.reversal_reason || ''}>Reversed</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded text-xs bg-emerald-100 text-emerald-800">Active</span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    {(item.kind === 'income' || item.kind === 'expense') && !item.is_reversed && (
                      <Button size="sm" variant="outline" onClick={() => { setSelectedEntry(item); setActiveModal('reverse'); setError(null); }}>
                        Reverse Entry
                      </Button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Record Expense Modal */}
      {activeModal === 'expense' && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-background rounded-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-semibold">Record School Expense</h3>
            {error && <div className="p-3 rounded bg-destructive/10 text-destructive text-sm">{error}</div>}
            <form onSubmit={handleExpenseSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full mt-1 border rounded p-2 text-sm bg-background">
                  {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Amount (UGX)</label>
                <input type="number" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full mt-1 border rounded p-2 text-sm" placeholder="e.g. 150000" />
              </div>
              <div>
                <label className="text-sm font-medium">Payment Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full mt-1 border rounded p-2 text-sm bg-background">
                  <option value="cash">Cash</option>
                  <option value="bank">Bank</option>
                  <option value="momo">MTN MoMo</option>
                  <option value="airtel">Airtel Money</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Source Wallet</label>
                <select value={walletId} onChange={(e) => setWalletId(e.target.value)} className="w-full mt-1 border rounded p-2 text-sm bg-background">
                  {wallets.map(w => <option key={w.id} value={w.id}>{w.name} (Balance: {formatUGX(w.balance)})</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Description / Payee</label>
                <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full mt-1 border rounded p-2 text-sm" placeholder="e.g. Electricity bill for Feb" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setActiveModal('none')}>Cancel</Button>
                <Button type="submit" disabled={loading}>Record Expense</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Non-Fee Income Modal */}
      {activeModal === 'income' && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-background rounded-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-semibold">Record Non-Fee Income</h3>
            {error && <div className="p-3 rounded bg-destructive/10 text-destructive text-sm">{error}</div>}
            <form onSubmit={handleIncomeSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Income Source</label>
                <select value={incomeSource} onChange={(e) => setIncomeSource(e.target.value as 'Uniforms' | 'School Van' | 'Admission Forms' | 'Canteen/Hall Hire')} className="w-full mt-1 border rounded p-2 text-sm bg-background">
                  <option value="Uniforms">Uniforms</option>
                  <option value="School Van">School Van</option>
                  <option value="Admission Forms">Admission Forms</option>
                  <option value="Canteen/Hall Hire">Canteen/Hall Hire</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Amount (UGX)</label>
                <input type="number" required min="1" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full mt-1 border rounded p-2 text-sm" placeholder="e.g. 500000" />
              </div>
              <div>
                <label className="text-sm font-medium">Target Wallet</label>
                <select value={walletId} onChange={(e) => setWalletId(e.target.value)} className="w-full mt-1 border rounded p-2 text-sm bg-background">
                  {wallets.map(w => <option key={w.id} value={w.id}>{w.name} (Balance: {formatUGX(w.balance)})</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Description / Reference</label>
                <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full mt-1 border rounded p-2 text-sm" placeholder="e.g. 10 sets of school uniforms sold" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setActiveModal('none')}>Cancel</Button>
                <Button type="submit" disabled={loading}>Record Income</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reverse Entry Modal */}
      {activeModal === 'reverse' && selectedEntry && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-background rounded-lg max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-semibold text-destructive">Reverse Entry</h3>
            <p className="text-sm text-muted-foreground">
              You are about to reverse <strong>{selectedEntry.title}</strong> ({formatUGX(selectedEntry.amount)}). This action cannot be undone.
            </p>
            {error && <div className="p-3 rounded bg-destructive/10 text-destructive text-sm">{error}</div>}
            <form onSubmit={handleReverseSubmit} className="space-y-4">
              <div>
                <label className="text-sm font-medium">Reason for Reversal (Required)</label>
                <textarea required rows={3} value={reversalReason} onChange={(e) => setReversalReason(e.target.value)} className="w-full mt-1 border rounded p-2 text-sm" placeholder="Provide audit justification..." />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setActiveModal('none')}>Cancel</Button>
                <Button type="submit" variant="destructive" disabled={loading}>Confirm Reversal</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
