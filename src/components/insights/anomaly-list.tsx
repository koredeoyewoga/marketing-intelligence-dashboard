import { AlertTriangle, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Anomaly } from "@/lib/insights";

const SEVERITY_TONE = { warning: "warning", serious: "serious", critical: "critical" } as const;

export function AnomalyList({ anomalies }: { anomalies: Anomaly[] }) {
  if (anomalies.length === 0) {
    return (
      <div className="flex items-center gap-2 text-sm text-ink-secondary">
        <ShieldCheck size={16} className="text-status-good" />
        No anomalies detected — all monitored metrics are within normal range for this period.
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-3">
      {anomalies.map((a) => (
        <li key={a.id} className="flex items-start gap-2.5">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-[var(--status-serious)]" />
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-ink-primary">{a.title}</span>
              <Badge tone={SEVERITY_TONE[a.severity]}>{a.severity}</Badge>
            </div>
            <p className="mt-0.5 text-sm leading-snug text-ink-secondary">{a.description}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
