import { Lightbulb, TrendingDown, TrendingUp } from "lucide-react";
import type { Insight } from "@/lib/insights";

const ICONS = { positive: TrendingUp, watch: TrendingDown, neutral: Lightbulb };
const COLORS = { positive: "text-status-good", watch: "text-[var(--status-serious)]", neutral: "text-accent" };

export function InsightList({ insights }: { insights: Insight[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {insights.map((insight) => {
        const Icon = ICONS[insight.tone];
        return (
          <li key={insight.id} className="flex items-start gap-2.5">
            <Icon size={15} className={`mt-0.5 shrink-0 ${COLORS[insight.tone]}`} />
            <span className="text-sm leading-snug text-ink-secondary">{insight.text}</span>
          </li>
        );
      })}
    </ul>
  );
}
