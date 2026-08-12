import { ArrowDown, ArrowRight, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Trend } from "@/lib/metrics";

export function DeltaPill({ delta, trend }: { delta: number | null; trend: Trend }) {
  if (delta === null) {
    return <span className="text-xs text-ink-muted">No prior-period data</span>;
  }
  const Icon = trend === "up" ? ArrowUp : trend === "down" ? ArrowDown : ArrowRight;
  const color =
    trend === "up" ? "text-[var(--delta-good)]" : trend === "down" ? "text-[var(--delta-bad)]" : "text-ink-muted";
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium tabular-nums", color)}>
      <Icon size={12} strokeWidth={2.5} />
      {Math.abs(delta).toFixed(1)}%
    </span>
  );
}
