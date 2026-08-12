"use client";

import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Option {
  value: string;
  label: string;
}

export function MultiSelect({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: Option[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const toggle = (value: string) => {
    if (selected.includes(value)) onChange(selected.filter((v) => v !== value));
    else onChange([...selected, value]);
  };

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink-primary",
            selected.length > 0 && "border-accent/60 bg-[color-mix(in_oklab,var(--accent)_8%,var(--surface))] text-ink-primary"
          )}
        >
          {label}
          {selected.length > 0 && (
            <span className="rounded-full bg-accent px-1.5 text-[10px] font-semibold text-accent-ink tabular-nums">
              {selected.length}
            </span>
          )}
          <ChevronDown size={12} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 max-h-72 w-56 overflow-y-auto thin-scroll rounded-md border border-border-strong bg-surface-raised p-1.5 shadow-lg"
        >
          <div className="mb-1 flex items-center justify-between px-1.5 py-1">
            <span className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">{label}</span>
            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="flex items-center gap-0.5 text-[11px] text-ink-muted hover:text-ink-primary"
              >
                <X size={10} /> Clear
              </button>
            )}
          </div>
          {options.length === 0 && <div className="px-2 py-1.5 text-xs text-ink-muted">No options</div>}
          {options.map((opt) => {
            const isSelected = selected.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => toggle(opt.value)}
                className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-ink-primary hover:bg-[color-mix(in_oklab,var(--accent)_8%,transparent)]"
              >
                <span
                  className={cn(
                    "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border border-border-strong",
                    isSelected && "border-accent bg-accent"
                  )}
                >
                  {isSelected && <Check size={10} className="text-accent-ink" strokeWidth={3} />}
                </span>
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
