import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderZoneFile } from "../future-sight/index.ts";
import { handlerRunner, type AgentSessionKind } from "../agent/runner.ts";
import { runDistillOrchestrated } from "./run.ts";

test("distill calls the runner zero times, distill-only, or distill plus clarify-generate", async () => {
  const root = await mkdtemp(join(tmpdir(), "engram-runner-"));
  const memories = join(root, "memories");
  await mkdir(join(memories, "pool"), { recursive: true });
  await mkdir(join(memories, "clarify", "pending"), { recursive: true });
  await mkdir(join(memories, "clarify", "asking"), { recursive: true });
  await mkdir(join(memories, "clarify", "history"), { recursive: true });
  await writeFile(join(root, "workspace.yaml"), "timezone: Asia/Hong_Kong\nmemory_language: zh-Hant\n", "utf8");
  const kinds: AgentSessionKind[] = [];
  const runner = handlerRunner((turn) => {
    kinds.push(turn.kind);
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "nothing to ask" });
    if (turn.prompt.includes("# Future-sight rewrite")) {
      return JSON.stringify({ outcome: "drop", sentence: "Fictional plan dropped." });
    }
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
    return "## Fictional block\n\nA fictional rollup.\n";
  });
  const log = () => {};
  try {
    await runDistillOrchestrated(log, runner, memories);
    expect(kinds).toEqual([]);

    await mkdir(join(memories, "future-sight"), { recursive: true });
    await writeFile(
      join(memories, "future-sight", "upcoming.md"),
      renderZoneFile(
        "upcoming",
        [
          {
            id: "fs-past",
            anchor_start: "2020-01-01",
            anchor_end: "2020-01-02",
            content: "fictional expired anchor",
          },
        ],
        "2026-01-01T00:00:00+08:00",
      ),
      "utf8",
    );
    kinds.length = 0;
    await runDistillOrchestrated(log, runner, memories);
    expect(kinds.length).toBeGreaterThan(0);
    expect(kinds.every((k) => k === "distill")).toBe(true);

    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20261222_aaaaaa", ts: "2026-12-22T10:00:00+08:00", raw: "fictional" })}\n`,
      "utf8",
    );
    kinds.length = 0;
    await runDistillOrchestrated(log, runner, memories);
    expect(kinds.includes("distill")).toBe(true);
    expect(kinds.at(-1)).toBe("clarify-generate");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
