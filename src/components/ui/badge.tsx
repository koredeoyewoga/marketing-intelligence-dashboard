import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

type Tone = "good" | "warning" | "serious" | "critical" | "neutral" | "accent";

const TONE_CLASSES: Record<Tone, string> = {
  good: "bg-[color-mix(in_oklab,var(--status-good)_14%,transparent)] text-status-good",
  warning: "bg-[color-mix(in_oklab,var(--status-warning)_18%,transparent)] text-[var(--status-warning)]",
  serious: "bg-[color-mix(in_oklab,var(--status-serious)_16%,transparent)] text-[var(--status-serious)]",
  critical: "bg-[color-mix(in_oklab,var(--status-critical)_14%,transparent)] text-status-critical",
  neutral: "bg-[color-mix(in_oklab,var(--ink-muted)_14%,transparent)] text-ink-secondary",
  accent: "bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] text-accent",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        TONE_CLASSES[tone],
        className
      )}
      {...props}
    />
  );
}
