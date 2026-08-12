import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SortDir } from "@/lib/use-sorted-rows";

export function SortHeader({
  label,
  active,
  dir,
  onClick,
  align = "left",
}: {
  label: string;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
  align?: "left" | "right";
}) {
  const Icon = active ? (dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink-primary",
        align === "right" && "ml-auto flex-row-reverse"
      )}
    >
      {label}
      <Icon size={11} className={active ? "text-accent" : "text-ink-muted/60"} />
    </button>
  );
}
