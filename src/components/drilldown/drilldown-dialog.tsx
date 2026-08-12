"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { Contact, Dataset } from "@/lib/types";
import { CHANNEL_LABELS } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

const LIFECYCLE_TONE: Record<string, "neutral" | "accent" | "good"> = {
  subscriber: "neutral",
  lead: "neutral",
  mql: "accent",
  sql: "accent",
  opportunity: "good",
  customer: "good",
};

export function DrilldownDialog({
  open,
  onOpenChange,
  title,
  description,
  contacts,
  dataset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  contacts: Contact[];
  dataset: Dataset;
}) {
  const landingPagesById = new Map(dataset.landingPages.map((l) => [l.id, l.name]));
  const programmesById = new Map(dataset.programmes.map((p) => [p.id, p.name]));
  const campaignsById = new Map(dataset.campaigns.map((c) => [c.id, c.name]));
  const shown = contacts.slice(0, 50);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[80vh] w-[min(920px,92vw)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-lg border border-border-strong bg-surface-raised shadow-2xl">
          <div className="flex items-start justify-between border-b border-border px-5 py-4">
            <div>
              <Dialog.Title className="text-sm font-semibold text-ink-primary">{title}</Dialog.Title>
              <Dialog.Description className="mt-0.5 text-xs text-ink-muted">{description}</Dialog.Description>
            </div>
            <Dialog.Close className="rounded-md p-1 text-ink-muted hover:bg-page hover:text-ink-primary">
              <X size={16} />
            </Dialog.Close>
          </div>
          <div className="overflow-auto thin-scroll">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-surface-raised text-ink-muted">
                <tr className="border-b border-border">
                  <th className="px-4 py-2 font-medium">Created</th>
                  <th className="px-4 py-2 font-medium">Channel</th>
                  <th className="px-4 py-2 font-medium">Campaign</th>
                  <th className="px-4 py-2 font-medium">Programme</th>
                  <th className="px-4 py-2 font-medium">Landing Page</th>
                  <th className="px-4 py-2 font-medium">Lifecycle</th>
                  <th className="px-4 py-2 font-medium">Country</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((c) => (
                  <tr key={c.id} className="border-b border-border/60 text-ink-secondary hover:bg-page">
                    <td className="whitespace-nowrap px-4 py-2 tabular-nums">{c.createDate}</td>
                    <td className="whitespace-nowrap px-4 py-2">
                      {c.latestSource === "unknown" ? "Unknown" : CHANNEL_LABELS[c.latestSource]}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2">{c.latestCampaignId ? (campaignsById.get(c.latestCampaignId) ?? "—") : "—"}</td>
                    <td className="whitespace-nowrap px-4 py-2">{c.programmeId ? (programmesById.get(c.programmeId) ?? "—") : "—"}</td>
                    <td className="whitespace-nowrap px-4 py-2">{c.landingPageId ? (landingPagesById.get(c.landingPageId) ?? "—") : "(not set)"}</td>
                    <td className="whitespace-nowrap px-4 py-2">
                      {c.lifecycleStage ? (
                        <Badge tone={LIFECYCLE_TONE[c.lifecycleStage]}>{c.lifecycleStage}</Badge>
                      ) : (
                        <Badge tone="warning">missing</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2">{c.country}</td>
                  </tr>
                ))}
                {shown.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-6 text-center text-ink-muted">
                      No underlying records for this selection.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-border px-5 py-2.5 text-xs text-ink-muted">
            Showing {shown.length} of {contacts.length} record{contacts.length === 1 ? "" : "s"}
            {contacts.length > 50 ? " (capped at 50 — narrow the filters for a full list)" : ""}.
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
