import { formatNumber, formatPercent } from "@/lib/format";
import type { FunnelStage } from "@/lib/metrics";

const SEQUENTIAL_STEPS = [
  "var(--seq-250)",
  "var(--seq-300)",
  "var(--seq-350)",
  "var(--seq-400)",
  "var(--seq-450)",
  "var(--seq-500)",
  "var(--seq-600)",
];

export function FunnelBars({ stages, onSelect }: { stages: FunnelStage[]; onSelect?: (stage: FunnelStage) => void }) {
  const max = Math.max(...stages.map((s) => s.value), 1);
  return (
    <div className="flex flex-col gap-2">
      {stages.map((stage, i) => {
        const widthPct = Math.max((stage.value / max) * 100, 2);
        const color = SEQUENTIAL_STEPS[Math.min(i, SEQUENTIAL_STEPS.length - 1)];
        return (
          <button
            key={stage.key}
            type="button"
            onClick={() => onSelect?.(stage)}
            className="group grid grid-cols-[160px_1fr_auto] items-center gap-3 rounded-md px-1 py-1 text-left transition-colors hover:bg-page"
          >
            <span className="text-xs font-medium text-ink-secondary">{stage.label}</span>
            <span className="h-7 rounded-sm bg-page">
              <span
                className="block h-7 rounded-sm transition-[width]"
                style={{ width: `${widthPct}%`, background: color }}
              />
            </span>
            <span className="flex items-baseline gap-2 text-right tabular-nums">
              <span className="text-sm font-semibold text-ink-primary">{formatNumber(stage.value)}</span>
              <span className="w-14 text-xs text-ink-muted">
                {stage.conversionFromPrevious === null ? "" : formatPercent(stage.conversionFromPrevious)}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
