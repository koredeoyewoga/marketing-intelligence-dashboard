import { Card } from "@/components/ui/card";
import { DeltaPill } from "@/components/ui/delta-pill";
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import type { Kpi } from "@/lib/metrics";

function formatValue(kpi: Kpi): string {
  if (kpi.current === null) return "—";
  if (kpi.format === "currency") return formatCurrency(kpi.current);
  if (kpi.format === "percent") return formatPercent(kpi.current);
  return formatNumber(kpi.current);
}

function formatPrevious(kpi: Kpi): string | null {
  if (kpi.previous === null) return null;
  if (kpi.format === "currency") return formatCurrency(kpi.previous);
  if (kpi.format === "percent") return formatPercent(kpi.previous);
  return formatNumber(kpi.previous);
}

export function KpiCard({ label, kpi }: { label: string; kpi: Kpi }) {
  return (
    <Card className="p-4">
      <div className="text-xs font-medium text-ink-muted">{label}</div>
      <div className="mt-1.5 text-2xl font-semibold tabular-nums text-ink-primary">{formatValue(kpi)}</div>
      <div className="mt-1.5 flex items-center gap-1.5">
        <DeltaPill delta={kpi.delta} trend={kpi.trend} />
        {formatPrevious(kpi) && <span className="text-xs text-ink-muted">vs {formatPrevious(kpi)} prior period</span>}
      </div>
    </Card>
  );
}
