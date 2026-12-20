import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatUGX } from "@/lib/formatters";
import type { Wallet } from "@/types/accountant";

interface AccountantKpiProps {
  totalIncome: number;
  totalExpenditure: number;
  netSurplusDeficit: number;
  wallets: Wallet[];
}

export function AccountantKpiStrip({ totalIncome, totalExpenditure, netSurplusDeficit, wallets }: AccountantKpiProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">Total Income</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{formatUGX(totalIncome)}</div>
          <p className="text-xs text-muted-foreground mt-1">Tuition fees & non-fee income</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">Total Expenditure</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-destructive">{formatUGX(totalExpenditure)}</div>
          <p className="text-xs text-muted-foreground mt-1">Active school expenses</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">Net Term Surplus / Deficit</CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`text-2xl font-bold ${netSurplusDeficit >= 0 ? 'text-emerald-600' : 'text-destructive'}`}>
            {formatUGX(netSurplusDeficit)}
          </div>
          <p className="text-xs text-muted-foreground mt-1">Income minus expenditure</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">Wallet Balances</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {wallets.length === 0 ? (
            <p className="text-xs text-muted-foreground">No wallets found</p>
          ) : (
            wallets.map((w) => (
              <div key={w.id} className="flex justify-between text-xs">
                <span className="text-muted-foreground truncate max-w-[120px]">{w.name}</span>
                <span className="font-semibold">{formatUGX(w.balance)}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
