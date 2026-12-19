import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatUGX } from "@/lib/formatters";

interface FeesKpiStripProps {
  totalStructures: number;
  activeStructures: number;
  totalBilled: number;
  outstandingBalance: number;
}

export function FeesKpiStrip({
  totalStructures,
  activeStructures,
  totalBilled,
  outstandingBalance,
}: FeesKpiStripProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground truncate">Active Structures</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{activeStructures}</div>
        </CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground truncate">Total Structures</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalStructures}</div>
        </CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground truncate">Total Billed</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold tabular-nums truncate">{formatUGX(totalBilled)}</div>
        </CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground truncate">Outstanding Balance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold tabular-nums truncate">{formatUGX(outstandingBalance)}</div>
        </CardContent>
      </Card>
    </div>
  );
}
