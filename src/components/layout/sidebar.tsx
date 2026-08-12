"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Filter as FunnelIcon,
  Radio,
  Megaphone,
  GraduationCap,
  FileText,
  ClipboardList,
  Waypoints,
  TrendingUp,
  Lightbulb,
  ShieldAlert,
  Bot,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Executive Overview", icon: LayoutDashboard },
  { href: "/funnel", label: "Marketing Funnel", icon: FunnelIcon },
  { href: "/channels", label: "Channel Performance", icon: Radio },
  { href: "/campaigns", label: "Campaign Performance", icon: Megaphone },
  { href: "/programmes", label: "Programme Performance", icon: GraduationCap },
  { href: "/landing-pages", label: "Landing Pages", icon: FileText },
  { href: "/forms", label: "Form Performance", icon: ClipboardList },
  { href: "/attribution", label: "Attribution", icon: Waypoints },
  { href: "/trends", label: "Trend Analysis", icon: TrendingUp },
  { href: "/insights", label: "Insights & Alerts", icon: Lightbulb },
  { href: "/ai-analyst", label: "AI Marketing Analyst", icon: Bot },
] as const;

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="flex h-full w-60 shrink-0 flex-col border-r border-border bg-surface">
      <div className="flex items-center gap-2 px-4 py-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-accent-ink">
          <LayoutDashboard size={16} />
        </div>
        <div>
          <div className="text-sm font-semibold text-ink-primary leading-tight">Marketing Command Centre</div>
          <div className="text-[11px] text-ink-muted leading-tight">Executive Intelligence</div>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 px-2 py-2">
        {NAV.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-ink-secondary transition-colors hover:bg-page hover:text-ink-primary",
                active && "bg-[color-mix(in_oklab,var(--accent)_10%,transparent)] font-medium text-accent"
              )}
            >
              <Icon size={16} strokeWidth={active ? 2.3 : 2} />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-border px-2 py-2">
        <Link
          href="/data-quality"
          className={cn(
            "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-ink-secondary transition-colors hover:bg-page hover:text-ink-primary",
            pathname === "/data-quality" && "bg-[color-mix(in_oklab,var(--accent)_10%,transparent)] font-medium text-accent"
          )}
        >
          <ShieldAlert size={16} />
          Data Quality Monitor
        </Link>
      </div>
    </aside>
  );
}
