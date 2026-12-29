/**
 * Canned no-tool runner for CLI tests. Production CLI does not load this unless
 * ENGRAM_TEST_FAKE_RUNNER=1.
 */

import { handlerRunner, type AgentRunner, type AgentTurn } from "../server/agent/runner.ts";

export const fakeCliRunner: AgentRunner = handlerRunner((turn: AgentTurn) => {
  if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "none" });
  if (turn.kind === "ask") return "cli ask answer";
  if (turn.kind === "ingest") return JSON.stringify({ events: [{ raw: "cli ingest" }] });
  if (turn.kind === "node-merge") return "# Main\n\n## Identity\n\nMerged.\n";
  if (turn.prompt.includes("# Day assign")) {
    const events: Array<{ id: string; days: string[] }> = [];
    for (const line of turn.prompt.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("{")) continue;
      try {
        const row = JSON.parse(trimmed) as { id?: unknown; ts?: unknown };
        if (typeof row.id !== "string" || typeof row.ts !== "string" || row.ts.length < 10) continue;
        events.push({ id: row.id, days: [row.ts.slice(0, 10)] });
      } catch {
        continue;
      }
    }
    return JSON.stringify({ events });
  }
  if (turn.prompt.includes("# Day write")) return "## Fictional\n\nA fictional day happened.\n";
  if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
  if (turn.prompt.includes("# Future-sight rewrite")) {
    return JSON.stringify({ outcome: "drop", sentence: "Fictional plan dropped." });
  }
  if (turn.prompt.includes("# Clarify absorb")) {
    return JSON.stringify({ decision: "dismiss", dismissed_because: "no fact" });
  }
  return "## Fictional block\n\nA fictional rollup.\n";
});
