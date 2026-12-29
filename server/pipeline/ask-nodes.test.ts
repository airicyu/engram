import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handlerRunner, type AgentRunner, type AgentTurn } from "../agent/runner.ts";
import { dayToWeekId, weekMonthKey } from "../chain/time.ts";
import { stampInTimezone } from "../vault/memories.ts";
import { runDistillOrchestrated } from "../worker/run.ts";
import { runAsk } from "./ask.ts";
import { chainPath } from "./files.ts";
import { fakeDayAssignReply } from "../test/fake-assign.ts";

async function tempStore(): Promise<{ root: string; memories: string }> {
  const root = await mkdtemp(join(tmpdir(), "engram-ask-nodes-"));
  const memories = join(root, "memories");
  await mkdir(join(memories, "pool"), { recursive: true });
  await mkdir(join(memories, "clarify", "pending"), { recursive: true });
  await mkdir(join(memories, "clarify", "asking"), { recursive: true });
  await mkdir(join(memories, "clarify", "history"), { recursive: true });
  await mkdir(join(memories, "chain", "days"), { recursive: true });
  await mkdir(join(memories, "chain", "weeks"), { recursive: true });
  await mkdir(join(memories, "nodes"), { recursive: true });
  await mkdir(join(memories, "future-sight"), { recursive: true });
  await writeFile(join(root, "workspace.yaml"), "timezone: Asia/Hong_Kong\nmemory_language: zh-Hant\n", "utf8");
  await writeFile(join(memories, "pool", "pending.jsonl"), "", "utf8");
  await writeFile(join(memories, "pool", "archived.jsonl"), "", "utf8");
  return { root, memories };
}

function fakeRunner(handler?: (turn: AgentTurn) => string | Promise<string>): AgentRunner {
  return handlerRunner(async (turn) => {
    if (turn.prompt.includes("# Day assign")) return fakeDayAssignReply(turn.prompt);
    if (handler) return handler(turn);
    if (turn.kind === "clarify-generate") {
      return JSON.stringify({ questions: [], skip_reason: "no askable gap" });
    }
    if (turn.prompt.includes("# Clarify absorb")) {
      return JSON.stringify({ decision: "dismiss", dismissed_because: "no fact" });
    }
    if (turn.prompt.includes("# Day write")) return "## Fictional\n\nA fictional day happened.\n";
    if (turn.prompt.includes("# Week, month, or year write")) {
      return "## Fictional block\n\nA fictional rollup.\n";
    }
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    if (turn.prompt.includes("# Future-sight rewrite")) {
      return JSON.stringify({ outcome: "drop", sentence: "Fictional plan dropped." });
    }
    if (turn.kind === "ask") return "fictional answer";
    return JSON.stringify({ events: [{ raw: "fictional ingest" }] });
  });
}

async function seedPool(memories: string, raw: string): Promise<void> {
  await writeFile(
    join(memories, "pool", "pending.jsonl"),
    `${JSON.stringify({ id: "evt_20261222_aaaaaa", ts: "2026-12-22T10:00:00+08:00", raw })}\n`,
    "utf8",
  );
}

test("ask prepends the open-week sentence when the current week file is open", async () => {
  const { root, memories } = await tempStore();
  try {
    const today = stampInTimezone("Asia/Hong_Kong").ts.slice(0, 10);
    const weekId = dayToWeekId(today);
    await mkdir(join(memories, "chain", "weeks", weekMonthKey(weekId)), { recursive: true });
    await writeFile(chainPath(memories, "week", weekId), "---\nopen: true\n---\n\n## Open week\n", "utf8");
    const text = await runAsk({
      memoriesRoot: memories,
      runner: fakeRunner(),
      onLog: () => {},
      question: "這週記得什麼",
    });
    expect(text.startsWith("本週週記是本週至今的短稿，不是已收成的週記。")).toBe(true);
    expect(text).toContain("fictional answer");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("ask leaves the fake reply unchanged when the current week is missing or not open", async () => {
  const { root, memories } = await tempStore();
  try {
    const missing = await runAsk({
      memoriesRoot: memories,
      runner: fakeRunner(),
      onLog: () => {},
      question: "這週記得什麼",
    });
    expect(missing).toBe("fictional answer");

    const today = stampInTimezone("Asia/Hong_Kong").ts.slice(0, 10);
    const weekId = dayToWeekId(today);
    await mkdir(join(memories, "chain", "weeks", weekMonthKey(weekId)), { recursive: true });
    await writeFile(chainPath(memories, "week", weekId), "## Closed week\n\nA finished week.\n", "utf8");
    const closed = await runAsk({
      memoriesRoot: memories,
      runner: fakeRunner(),
      onLog: () => {},
      question: "這週記得什麼",
    });
    expect(closed).toBe("fictional answer");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("distill deletes an existing node rewritten to empty sections even when delete is empty", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Node rewrite")) {
      return JSON.stringify({
        nodes: [
          {
            id: "fict-a",
            markdown: "# Fictional\n\n## Identity\n\n## Relation\n\n## Standing facts\n\n## Current situation\n",
          },
        ],
        delete: [],
      });
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Day write")) return "## Fictional\n\nMet Fictional.\n";
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    return JSON.stringify({ nodes: [], delete: [] });
  });
  try {
    await mkdir(join(memories, "nodes", "fict-a"), { recursive: true });
    await writeFile(
      join(memories, "nodes", "fict-a", "fict-a.md"),
      "# Fictional\n\n## Standing facts\n\n- Still true.\n\n## Current situation\n\nHere.\n",
      "utf8",
    );
    await seedPool(memories, "met Fictional");
    await runDistillOrchestrated(() => {}, runner, memories);
    await expect(readFile(join(memories, "nodes", "fict-a", "fict-a.md"), "utf8")).rejects.toThrow();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("distill keeps a this-batch node-create whose fake reply leaves sections empty", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Node rewrite")) {
      return JSON.stringify({
        nodes: [
          {
            id: "fict-new",
            markdown: "# Fictional\n\n## Identity\n\n## Relation\n\n## Standing facts\n\n## Current situation\n",
          },
        ],
        delete: [],
      });
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Day write")) return "## Fictional\n\nMet Fictional.\n";
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    return JSON.stringify({ nodes: [], delete: [] });
  });
  try {
    await seedPool(memories, "met [@Fictional](node-create:fict-new)");
    await runDistillOrchestrated(() => {}, runner, memories);
    const node = await readFile(join(memories, "nodes", "fict-new", "fict-new.md"), "utf8");
    expect(node).toContain("# Fictional");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("distill fails when a new node H1 equals an existing node H1", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Node rewrite")) {
      return JSON.stringify({
        nodes: [{ id: "fict-b", markdown: "# Fictional\n\n## Standing facts\n\n- New.\n" }],
        delete: [],
      });
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Day write")) return "## Other\n\nA fictional day happened.\n";
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    return JSON.stringify({ nodes: [], delete: [] });
  });
  try {
    await mkdir(join(memories, "nodes", "fict-a"), { recursive: true });
    await writeFile(join(memories, "nodes", "fict-a", "fict-a.md"), "# Fictional\n", "utf8");
    await seedPool(memories, "fictional pool line");
    await expect(runDistillOrchestrated(() => {}, runner, memories)).rejects.toThrow(/node identity collision/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("distill fails when a new node H1 equals an existing alias differing only by case", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Node rewrite")) {
      return JSON.stringify({
        nodes: [{ id: "fict-b", markdown: "# fictional\n\n## Standing facts\n\n- New.\n" }],
        delete: [],
      });
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Day write")) return "## Other\n\nA fictional day happened.\n";
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    return JSON.stringify({ nodes: [], delete: [] });
  });
  try {
    await mkdir(join(memories, "nodes", "fict-a"), { recursive: true });
    await writeFile(
      join(memories, "nodes", "fict-a", "fict-a.md"),
      "---\naliases:\n  - Fictional\n---\n\n# Other fictional\n",
      "utf8",
    );
    await seedPool(memories, "fictional pool line");
    await expect(runDistillOrchestrated(() => {}, runner, memories)).rejects.toThrow(/node identity collision/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("nodes.md leaves empty-node delete to the program", async () => {
  const md = await readFile(join(import.meta.dir, "../../.agents/skills/engram-distill/nodes.md"), "utf8");
  expect(md).not.toContain("delete` is only for a node");
  expect(md).toContain("program deletes an eligible empty node");
});
