import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handlerRunner, type AgentRunner, type AgentTurn } from "../agent/runner.ts";
import { renderZoneFile } from "../future-sight/index.ts";
import { chainPath } from "./files.ts";
import { runDistillOrchestrated } from "../worker/run.ts";
import { fakeDayAssignReply } from "../test/fake-assign.ts";

async function tempStore(): Promise<{ root: string; memories: string }> {
  const root = await mkdtemp(join(tmpdir(), "engram-day-"));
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
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
}

test("pool day rewrite turns create tokens into wikilinks and appends missing embeds", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Day write")) {
      return "## Fictional\n\nMet [@Fictional](node-create:fict-new).\n";
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({
        id: "evt_20260321_aaaaaa",
        ts: "2026-03-21T10:00:00+08:00",
        raw: "Met [@Fictional](node-create:fict-new). ![[_attachments/uploads/2026-03-21/photo.jpg]]",
      })}\n`,
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    const day = await readFile(chainPath(memories, "day", "2026-03-21"), "utf8");
    expect(day).toContain("[[nodes/fict-new/fict-new|Fictional]]");
    expect(day).toContain("![[_attachments/uploads/2026-03-21/photo.jpg]]");
    expect(day).not.toContain("node-create:");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("clarify day rewrite turns create tokens into wikilinks", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Clarify absorb")) {
      return JSON.stringify({
        decision: "absorb",
        writes: [
          {
            kind: "day",
            id: "2026-03-21",
            markdown: "## Fictional\n\nMet [@Fictional](node-create:fict-new).\n",
          },
        ],
      });
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
  try {
    await writeFile(
      join(memories, "clarify", "pending", "cla_20260321_aaaaaa.md"),
      "---\nid: cla_20260321_aaaaaa\nts: 2026-03-21T10:00:00+08:00\n---\n\nFictional answer.\n",
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    const day = await readFile(chainPath(memories, "day", "2026-03-21"), "utf8");
    expect(day).toContain("[[nodes/fict-new/fict-new|Fictional]]");
    expect(day).not.toContain("node-create:");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("future-sight day rewrite turns create tokens into wikilinks", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Future-sight rewrite")) {
      return JSON.stringify({
        outcome: "drop",
        sentence: "Fictional meet [@Fictional](node-create:fict-new).",
      });
    }
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
  try {
    await writeFile(
      join(memories, "future-sight", "upcoming.md"),
      renderZoneFile(
        "upcoming",
        [{ id: "fs-past", anchor_start: "2020-01-01", anchor_end: "2020-01-02", content: "fictional expired anchor" }],
        "2026-01-01T00:00:00+08:00",
      ),
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hong_Kong" }).format(new Date());
    const day = await readFile(chainPath(memories, "day", today), "utf8");
    expect(day).toContain("[[nodes/fict-new/fict-new|Fictional]]");
    expect(day).not.toContain("node-create:");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("disk check fails when a rewritten day still contains an illegal create token", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Day write")) {
      return "## Fictional\n\nMet [@x](node-create:bad id).\n";
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20260321_bbbbbb", ts: "2026-03-21T10:00:00+08:00", raw: "fictional pool line" })}\n`,
      "utf8",
    );
    await expect(runDistillOrchestrated(() => {}, runner, memories)).rejects.toThrow(/node-create/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("disk check fails when a pool-day file is missing a required embed", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({
        id: "evt_20260321_cccccc",
        ts: "2026-03-21T10:00:00+08:00",
        raw: "fictional photo ![[_attachments/uploads/2026-03-21/photo.jpg]]",
      })}\n`,
      "utf8",
    );
    await expect(
      runDistillOrchestrated(() => {}, runner, memories, async () => {
        await writeFile(chainPath(memories, "day", "2026-03-21"), "## Fictional\n\nA fictional day happened.\n", "utf8");
      }),
    ).rejects.toThrow(/missing embed/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
