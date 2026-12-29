import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handlerRunner, type AgentTurn } from "../agent/runner.ts";
import { dayToWeekId } from "../chain/time.ts";
import { runDistillOrchestrated } from "../worker/run.ts";
import { chainPath } from "./files.ts";
import { parseDayAssignReply } from "./distill-assign.ts";

test("parseDayAssignReply requires every event id and a valid day", () => {
  expect(
    parseDayAssignReply(
      JSON.stringify({ events: [{ id: "evt_a", days: ["2026-03-20", "2026-03-20"] }] }),
      ["evt_a"],
    ),
  ).toEqual([{ id: "evt_a", days: ["2026-03-20"] }]);
  expect(() => parseDayAssignReply(JSON.stringify({ events: [] }), ["evt_a"])).toThrow(/missing event/);
  expect(() =>
    parseDayAssignReply(JSON.stringify({ events: [{ id: "evt_a", days: ["20/3"] }] }), ["evt_a"]),
  ).toThrow(/invalid day/);
});

async function tempStore(): Promise<{ root: string; memories: string }> {
  const root = await mkdtemp(join(tmpdir(), "engram-assign-"));
  const memories = join(root, "memories");
  await mkdir(join(memories, "pool"), { recursive: true });
  await mkdir(join(memories, "clarify", "pending"), { recursive: true });
  await mkdir(join(memories, "clarify", "asking"), { recursive: true });
  await mkdir(join(memories, "clarify", "history"), { recursive: true });
  await mkdir(join(memories, "chain", "days"), { recursive: true });
  await mkdir(join(memories, "nodes"), { recursive: true });
  await mkdir(join(memories, "future-sight"), { recursive: true });
  await writeFile(join(root, "workspace.yaml"), "timezone: Asia/Hong_Kong\nmemory_language: zh-Hant\n", "utf8");
  await writeFile(join(memories, "pool", "pending.jsonl"), "", "utf8");
  await writeFile(join(memories, "pool", "archived.jsonl"), "", "utf8");
  return { root, memories };
}

function backfillRunner(day: string) {
  return handlerRunner((turn: AgentTurn) => {
    if (turn.prompt.includes("# Day assign")) {
      return JSON.stringify({ events: [{ id: "evt_20261229_aaaaaa", days: [day] }] });
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "no gap" });
    if (turn.prompt.includes("# Day write")) return "## Fictional\n\nA fictional backfill happened.\n";
    if (turn.prompt.includes("# Week, month, or year write")) {
      return "## Fictional block\n\nA fictional rollup.\n";
    }
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
}

test("backfill writes the assigned day and rewrites ended parents, not the send day", async () => {
  const { root, memories } = await tempStore();
  const day = "2020-11-02";
  const runner = backfillRunner(day);
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({
        id: "evt_20261229_aaaaaa",
        ts: "2026-12-29T18:00:00+08:00",
        raw: "2/11 fictional backfill note",
      })}\n`,
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    const written = await readFile(chainPath(memories, "day", day), "utf8");
    expect(written).toContain("## Fictional");
    await expect(readFile(chainPath(memories, "day", "2026-12-29"), "utf8")).rejects.toThrow();
    const weekId = dayToWeekId(day);
    const week = await readFile(chainPath(memories, "week", weekId), "utf8");
    expect(week).toContain("## Fictional block");
    expect(week).not.toContain("open: true");
    const month = await readFile(chainPath(memories, "month", "2020-11"), "utf8");
    expect(month).toContain("## Fictional block");
    const year = await readFile(chainPath(memories, "year", "2020"), "utf8");
    expect(year).toContain("## Fictional block");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("backfill into the current month writes the day and does not write an open month", async () => {
  const { root, memories } = await tempStore();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hong_Kong" }).format(new Date());
  const day = `${today.slice(0, 8)}01`;
  if (day === today) return;
  const runner = handlerRunner((turn: AgentTurn) => {
    if (turn.prompt.includes("# Day assign")) {
      return JSON.stringify({ events: [{ id: "evt_20261229_bbbbbb", days: [day] }] });
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "no gap" });
    if (turn.prompt.includes("# Day write")) return "## Fictional\n\nA fictional backfill happened.\n";
    if (turn.prompt.includes("# Week, month, or year write")) {
      return "## Fictional block\n\nA fictional rollup.\n";
    }
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({
        id: "evt_20261229_bbbbbb",
        ts: `${today}T18:00:00+08:00`,
        raw: "1st fictional backfill note",
      })}\n`,
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    expect(await readFile(chainPath(memories, "day", day), "utf8")).toContain("## Fictional");
    await expect(readFile(chainPath(memories, "month", today.slice(0, 7)), "utf8")).rejects.toThrow();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
