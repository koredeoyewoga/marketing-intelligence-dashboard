"use client";

import { useState } from "react";
import { Bot, Send, User } from "lucide-react";
import { useDataset } from "@/components/providers/dataset-provider";
import { useFilters } from "@/store/use-filters";
import { answerQuestion, PRESET_QUESTIONS } from "@/lib/ai-analyst";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

interface Message {
  role: "user" | "assistant";
  text: string;
}

export default function AiAnalystPage() {
  const dataset = useDataset();
  const filters = useFilters();
  const [messages, setMessages] = useState<Message[]>([]);

  function ask(questionId: string, question: string) {
    const answer = answerQuestion(dataset, filters, questionId);
    setMessages((m) => [...m, { role: "user", text: question }, { role: "assistant", text: answer }]);
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-lg font-semibold text-ink-primary">AI Marketing Analyst</h1>
        <p className="text-sm text-ink-muted">{filters.from} → {filters.to}</p>
      </div>

      <Card className="border-accent/30 bg-[color-mix(in_oklab,var(--accent)_5%,var(--surface-raised))] p-4 text-xs text-ink-secondary">
        This panel answers from the same computed rows the rest of the dashboard uses — it never fabricates a number. Today it runs a fixed
        rule per question rather than a live model; the swap-in point for a real Claude API call is documented in <code>src/lib/ai-analyst.ts</code>.
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Ask about this period</CardTitle>
            <CardDescription>Pick a question — answers reference the actual channel, campaign, and programme numbers</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {PRESET_QUESTIONS.map((q) => (
              <button
                key={q.id}
                onClick={() => ask(q.id, q.question)}
                className="rounded-full border border-border-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-accent/50 hover:text-ink-primary"
              >
                {q.question}
              </button>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-4">
            {messages.length === 0 && (
              <div className="flex items-center gap-2 text-sm text-ink-muted">
                <Bot size={16} /> Pick a question above to get started.
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-page text-ink-secondary">
                  {m.role === "user" ? <User size={13} /> : <Bot size={13} className="text-accent" />}
                </span>
                <p className="text-sm leading-relaxed text-ink-secondary">{m.text}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center gap-2 rounded-md border border-border-strong bg-surface px-3 py-2 text-xs text-ink-muted">
        <Send size={13} />
        Free-text questions require a live model connection — not wired up in this build. Use the preset questions above.
      </div>
    </div>
  );
}
