"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Sidebar } from "./sidebar";
import { FilterBar } from "@/components/filters/filter-bar";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-page">
      <div className="hidden lg:block">
        <Sidebar />
      </div>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close navigation"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative h-full w-64 max-w-[80vw]">
            <Sidebar />
            <button
              onClick={() => setMobileNavOpen(false)}
              className="absolute right-2 top-4 rounded-md p-1.5 text-ink-muted hover:bg-page hover:text-ink-primary"
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b border-border px-3 py-2 lg:hidden">
          <button
            onClick={() => setMobileNavOpen(true)}
            className="rounded-md p-1.5 text-ink-secondary hover:bg-page hover:text-ink-primary"
            aria-label="Open navigation"
          >
            <Menu size={18} />
          </button>
          <span className="text-sm font-semibold text-ink-primary">Marketing Command Centre</span>
        </div>
        <FilterBar />
        <main className="flex-1 overflow-y-auto thin-scroll px-4 py-5 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
