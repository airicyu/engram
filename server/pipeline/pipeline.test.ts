import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handlerRunner, type AgentRunner, type AgentTurn } from "../agent/runner.ts";
import { renderZoneFile } from "../future-sight/index.ts";
import { runAsk } from "./ask.ts";
import { runIngest } from "./ingest.ts";
import { runNodeDelete, runNodeMerge } from "./node.ts";
import { chainPath } from "./files.ts";
import { runDistillOrchestrated } from "../worker/run.ts";
import { fakeDayAssignReply } from "../test/fake-assign.ts";

async function tempStore(): Promise<{ root: string; memories: string }> {
  const root = await mkdtemp(join(tmpdir(), "engram-pipe-"));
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

function fakeRunner(handler?: (turn: AgentTurn) => string | Promise<string>): AgentRunner & { calls: AgentTurn[] } {
  const calls: AgentTurn[] = [];
  const runner = handlerRunner(async (turn) => {
    calls.push(turn);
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
    if (turn.kind === "ingest") return JSON.stringify({ events: [{ raw: "fictional event", note: "n" }] });
    if (turn.kind === "node-merge") return "# Merged\n\n## Identity\n\nFictional merge.\n";
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
  return Object.assign(runner, { calls });
}

test("empty distill with empty endedOpenChain makes zero model calls", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    await runDistillOrchestrated(() => {}, runner, memories);
    expect(runner.calls).toEqual([]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("empty distill with ended open week rewrites that week and skips Session B", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    await mkdir(join(memories, "chain", "weeks", "2019-12"), { recursive: true });
    await writeFile(
      join(memories, "chain", "weeks", "2019-12", "2020-W01-1230.md"),
      "---\nopen: true\n---\n\n## Old week\n\nStill marked open.\n",
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    expect(runner.calls.length).toBeGreaterThan(0);
    expect(runner.calls.every((c) => c.kind === "distill")).toBe(true);
    const week = await readFile(join(memories, "chain", "weeks", "2019-12", "2020-W01-1230.md"), "utf8");
    expect(week).toContain("## Fictional block");
    expect(week).not.toContain("open: true");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("pool distill writes the day, archives, and runs clarify-generate", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20261222_aaaaaa", ts: "2026-12-22T10:00:00+08:00", raw: "fictional pool line" })}\n`,
      "utf8",
    );
    const result = await runDistillOrchestrated(() => {}, runner, memories);
    expect(runner.calls.some((c) => c.kind === "clarify-generate")).toBe(true);
    expect(result.clarifySkipReason).toBe("no askable gap");
    const day = await readFile(chainPath(memories, "day", "2026-12-22"), "utf8");
    expect(day).toContain("## Fictional");
    expect((await readFile(join(memories, "pool", "pending.jsonl"), "utf8")).trim()).toBe("");
    expect(await readFile(join(memories, "pool", "archived.jsonl"), "utf8")).toContain("fictional pool line");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("future-sight-only drop writes today and skips clarify-generate", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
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
    expect(runner.calls.every((c) => c.kind === "distill")).toBe(true);
    expect(runner.calls.some((c) => c.kind === "clarify-generate")).toBe(false);
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Hong_Kong" }).format(new Date());
    const day = await readFile(chainPath(memories, "day", today), "utf8");
    expect(day).toContain("Fictional plan dropped.");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("disk check fails when the day file disappears before the check", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20261222_bbbbbb", ts: "2026-12-22T10:00:00+08:00", raw: "fictional pool line" })}\n`,
      "utf8",
    );
    await expect(
      runDistillOrchestrated(() => {}, runner, memories, async () => {
        await rm(chainPath(memories, "day", "2026-12-22"));
      }),
    ).rejects.toThrow(/missing day 2026-12-22/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("disk check fails when a clarify file is still pending or an ended week stays open", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    await writeFile(
      join(memories, "clarify", "pending", "cla_20261222_aaaaaa.md"),
      "---\nid: cla_20261222_aaaaaa\nts: 2026-12-22T10:00:00+08:00\n---\n\nFictional question?\n",
      "utf8",
    );
    await expect(
      runDistillOrchestrated(() => {}, runner, memories, async () => {
        await writeFile(
          join(memories, "clarify", "pending", "cla_20261222_aaaaaa.md"),
          "---\nid: cla_20261222_aaaaaa\n---\n\nstill pending\n",
          "utf8",
        );
      }),
    ).rejects.toThrow(/clarify still pending/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("ended week left open fails the job, and node markdown without # is resent until fixed", async () => {
  const { root, memories } = await tempStore();
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20201102_aaaaaa", ts: "2020-11-02T10:00:00+08:00", raw: "fictional ended week" })}\n`,
      "utf8",
    );
    const openWeek = fakeRunner();
    await expect(
      runDistillOrchestrated(() => {}, openWeek, memories, async () => {
        const { dayToWeekId, weekMonthKey } = await import("../chain/time.ts");
        const week = dayToWeekId("2020-11-02");
        await writeFile(
          chainPath(memories, "week", week),
          "---\nopen: true\n---\n\n## Still open\n\nEnded week kept the flag.\n",
          "utf8",
        );
        void weekMonthKey;
      }),
    ).rejects.toThrow(/ended block still open/);

    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20261222_hhhhhh", ts: "2026-12-22T10:00:00+08:00", raw: "fictional pool line" })}\n`,
      "utf8",
    );
    const badNode = fakeRunner((turn) => {
      if (turn.prompt.includes("# Node rewrite")) {
        return JSON.stringify({ nodes: [{ id: "fict-bad", markdown: "## no hash heading\n" }], delete: [] });
      }
      if (turn.prompt.includes("did not match the required format") && turn.prompt.includes("# heading")) {
        return JSON.stringify({
          nodes: [{ id: "fict-bad", markdown: "# Fictional\n\n## Identity\n\nFixed.\n" }],
          delete: [],
        });
      }
      if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
      if (turn.prompt.includes("# Day write")) return "## Fictional\n\nA fictional day happened.\n";
      return "## Fictional block\n\nA fictional rollup.\n";
    });
    await runDistillOrchestrated(() => {}, badNode, memories);
    const fixed = await readFile(join(memories, "nodes", "fict-bad", "fict-bad.md"), "utf8");
    expect(fixed).toContain("# Fictional");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("day write recovers a preamble before the first ##", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Day write")) {
      expect(turn.prompt.trimEnd().endsWith(
        "Return only the chain markdown. The first non-empty line after optional YAML frontmatter must be a ## topic heading. Do not write a preamble or process narration.",
      )).toBe(true);
      return "Preamble sentence.## Fictional\n\nA fictional day happened.\n";
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    return "## Fictional block\n\nA fictional rollup.\n";
  });
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20261222_dddddd", ts: "2026-12-22T10:00:00+08:00", raw: "fictional pool line" })}\n`,
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    const day = await readFile(chainPath(memories, "day", "2026-12-22"), "utf8");
    expect(day.startsWith("## Fictional")).toBe(true);
    expect(day).not.toContain("Preamble sentence.");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("bad chain markdown is resent until the reply starts with ##", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Day write")) return "# not a chain heading\n";
    if (turn.prompt.includes("did not match the required format")) {
      return "## Fictional\n\nA fictional day happened.\n";
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    return "## Fictional block\n\nA fictional rollup.\n";
  });
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20261222_cccccc", ts: "2026-12-22T10:00:00+08:00", raw: "fictional pool line" })}\n`,
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    const day = await readFile(chainPath(memories, "day", "2026-12-22"), "utf8");
    expect(day.startsWith("## Fictional")).toBe(true);
    expect(runner.calls.some((turn) => turn.prompt.includes("did not match the required format"))).toBe(true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("nodes JSON with a preamble is resent until the reply is JSON", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Node rewrite")) {
      return 'Preamble sentence.{"nodes":[],"delete":[]}';
    }
    if (turn.prompt.includes("did not match the required format")) {
      return JSON.stringify({ nodes: [], delete: [] });
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Day write")) return "## Fictional\n\nA fictional day happened.\n";
    return "## Fictional block\n\nA fictional rollup.\n";
  });
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20261222_jjjjjj", ts: "2026-12-22T10:00:00+08:00", raw: "fictional pool line" })}\n`,
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    expect(runner.calls.some((turn) => turn.prompt.includes("model reply is not JSON"))).toBe(true);
    const pending = await readFile(join(memories, "pool", "pending.jsonl"), "utf8");
    expect(pending.trim()).toBe("");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("node-create skeleton exists even when the model returns no extra nodes", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({
        id: "evt_20261222_dddddd",
        ts: "2026-12-22T10:00:00+08:00",
        raw: "met [@Fictional](node-create:fict-new)",
      })}\n`,
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    const node = await readFile(join(memories, "nodes", "fict-new", "fict-new.md"), "utf8");
    expect(node).toContain("# Fictional");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("deleting a this-batch node-create id fails the job", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Node rewrite")) {
      return JSON.stringify({ nodes: [], delete: ["fict-new"] });
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Day write")) return "## Fictional\n\nA fictional day happened.\n";
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    return JSON.stringify({ nodes: [], delete: [] });
  });
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({
        id: "evt_20261222_eeeeee",
        ts: "2026-12-22T10:00:00+08:00",
        raw: "met [@Fictional](node-create:fict-new)",
      })}\n`,
      "utf8",
    );
    await expect(runDistillOrchestrated(() => {}, runner, memories)).rejects.toThrow(/cannot delete node fict-new/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("clarify-generate quota: blank skip fails, five is the ceiling", async () => {
  const { root, memories } = await tempStore();
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20261222_ffffff", ts: "2026-12-22T10:00:00+08:00", raw: "fictional pool line" })}\n`,
      "utf8",
    );
    const blank = fakeRunner((turn) => {
      if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "  " });
      if (turn.prompt.includes("# Day write")) return "## Fictional\n\nA fictional day happened.\n";
      if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
      if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
      return JSON.stringify({ questions: [], skip_reason: "x" });
    });
    await expect(runDistillOrchestrated(() => {}, blank, memories)).rejects.toThrow(/skip reason/);

    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20261222_fffffg", ts: "2026-12-22T10:00:00+08:00", raw: "fictional pool line" })}\n`,
      "utf8",
    );
    const many = fakeRunner((turn) => {
      if (turn.kind === "clarify-generate") {
        return JSON.stringify({ questions: ["a", "b", "c", "d", "e", "f"] });
      }
      if (turn.prompt.includes("# Day write")) return "## Fictional\n\nA fictional day happened.\n";
      if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
      if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
      return JSON.stringify({ questions: [], skip_reason: "x" });
    });
    await expect(runDistillOrchestrated(() => {}, many, memories)).rejects.toThrow(/max is 5/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("ask with two node hits lists ids and does not call the runner", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    await mkdir(join(memories, "nodes", "fict-a"), { recursive: true });
    await mkdir(join(memories, "nodes", "fict-b"), { recursive: true });
    await writeFile(join(memories, "nodes", "fict-a", "fict-a.md"), "# 虛構甲\n", "utf8");
    await writeFile(join(memories, "nodes", "fict-b", "fict-b.md"), "# 虛構乙\n", "utf8");
    const text = await runAsk({
      memoriesRoot: memories,
      runner,
      onLog: () => {},
      question: "虛構甲和虛構乙怎麼了",
    });
    expect(text).toContain("問題對上多個節點：");
    expect(text).toContain("fict-a");
    expect(text).toContain("fict-b");
    expect(runner.calls).toEqual([]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("ask with one node hit pastes that node file", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    await mkdir(join(memories, "nodes", "fict-a"), { recursive: true });
    await writeFile(join(memories, "nodes", "fict-a", "fict-a.md"), "# 虛構甲\n\n穩定事實。\n", "utf8");
    await runAsk({ memoriesRoot: memories, runner, onLog: () => {}, question: "虛構甲近況" });
    expect(runner.calls).toHaveLength(1);
    expect(runner.calls[0]!.prompt).toContain("穩定事實。");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("ingest assigns ids and rejects attachment embeds", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    const result = await runIngest({
      memoriesRoot: memories,
      runner,
      onLog: () => {},
      raw: "fictional ingest",
    });
    expect(result.events).toHaveLength(1);
    expect(result.events[0]!.id).toMatch(/^evt_\d{8}_[a-z0-9]{6}$/);
    const pending = await readFile(join(memories, "pool", "pending.jsonl"), "utf8");
    expect(pending).toContain(result.events[0]!.id);

    const bad = fakeRunner(() =>
      JSON.stringify({ events: [{ raw: "see ![[_attachments/uploads/2026-12-22/a.png]]" }] }),
    );
    await expect(
      runIngest({ memoriesRoot: memories, runner: bad, onLog: () => {}, raw: "fictional ingest" }),
    ).rejects.toThrow(/attachment embeds/);

    const badTs = fakeRunner(() => JSON.stringify({ events: [{ raw: "fictional", ts: "2026-12-22" }] }));
    await expect(
      runIngest({ memoriesRoot: memories, runner: badTs, onLog: () => {}, raw: "fictional ingest" }),
    ).rejects.toThrow(/RFC3339/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("node merge writes main file and delete removes the directory", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    await mkdir(join(memories, "nodes", "side"), { recursive: true });
    await mkdir(join(memories, "nodes", "main"), { recursive: true });
    await writeFile(join(memories, "nodes", "side", "side.md"), "# Side\n", "utf8");
    await writeFile(join(memories, "nodes", "main", "main.md"), "# Main\n", "utf8");
    await writeFile(join(memories, "chain", "days", "note.md"), "[[nodes/side/side|Side]]\n", "utf8");
    await runNodeMerge({
      memoriesRoot: memories,
      runner,
      onLog: () => {},
      fromId: "side",
      intoId: "main",
    });
    expect(await readFile(join(memories, "nodes", "main", "main.md"), "utf8")).toContain("# Merged");
    await expect(readFile(join(memories, "nodes", "side", "side.md"), "utf8")).rejects.toThrow();

    await mkdir(join(memories, "nodes", "gone"), { recursive: true });
    await writeFile(join(memories, "nodes", "gone", "gone.md"), "# Gone\n", "utf8");
    await runNodeDelete({ memoriesRoot: memories, id: "gone" });
    await expect(readFile(join(memories, "nodes", "gone", "gone.md"), "utf8")).rejects.toThrow();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
