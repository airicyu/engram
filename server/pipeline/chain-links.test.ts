import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handlerRunner, type AgentRunner, type AgentTurn } from "../agent/runner.ts";
import { renderZoneFile } from "../future-sight/index.ts";
import { chainPath, writeNodeFile } from "./files.ts";
import { runDistillOrchestrated } from "../worker/run.ts";
import { buildMatchList, rewriteFirstMentions } from "./chain-links.ts";
import { fakeDayAssignReply } from "../test/fake-assign.ts";

async function tempStore(): Promise<{ root: string; memories: string }> {
  const root = await mkdtemp(join(tmpdir(), "engram-links-"));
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

async function writeNode(memories: string, id: string, markdown: string): Promise<void> {
  await mkdir(join(memories, "nodes", id), { recursive: true });
  await writeFile(join(memories, "nodes", id, `${id}.md`), markdown, "utf8");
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

test("rewriteFirstMentions links the first spoken H1 in each section", () => {
  const matches = buildMatchList([{ id: "fict-a", aliases: [], markdown: "# Fictional\n" }]);
  const written = rewriteFirstMentions(
    "## Meet\n\nMet Fictional at the fictional pier. Later Fictional left.\n\n## Other\n\nFictional called.\n",
    matches,
  );
  expect(written).toContain("## Meet\n\nMet [[nodes/fict-a/fict-a|Fictional]] at the fictional pier. Later Fictional left.");
  expect(written).toContain("## Other\n\n[[nodes/fict-a/fict-a|Fictional]] called.");
});

test("pool day first mention uses a known spoken H1", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Day write")) {
      return "## Meet\n\nMet Fictional at the fictional pier. Later Fictional left.\n\n## Other\n\nFictional called.\n";
    }
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
  try {
    await writeNode(memories, "fict-a", "# Fictional\n");
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20260321_aaaaaa", ts: "2026-03-21T10:00:00+08:00", raw: "met Fictional" })}\n`,
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    const day = await readFile(chainPath(memories, "day", "2026-03-21"), "utf8");
    expect(day).toContain("Met [[nodes/fict-a/fict-a|Fictional]] at the fictional pier. Later Fictional left.");
    expect(day).toContain("## Other\n\n[[nodes/fict-a/fict-a|Fictional]] called.");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("ambiguous alias, zh-Hant H1, Latin bounds, and existing wikilink", async () => {
  const { root, memories } = await tempStore();
  try {
    await writeNode(memories, "fict-a", "# Fictional\n\naliases unused\n");
    await writeFile(
      join(memories, "nodes", "fict-a", "fict-a.md"),
      "---\naliases:\n  - Twin\n  - ai\n---\n# Ann\n",
      "utf8",
    );
    await writeNode(memories, "fict-b", "---\naliases:\n  - Twin\n---\n# Other\n");
    await writeNode(memories, "fict-c", "# 虛構角色甲\n");
    await writeNode(memories, "beacon", "# Beacon\n");
    await writeNode(memories, "alice", "# Alice\n");
    const matches = buildMatchList([
      { id: "fict-a", aliases: ["Twin", "ai"], markdown: "# Ann\n" },
      { id: "fict-b", aliases: ["Twin"], markdown: "# Other\n" },
      { id: "fict-c", aliases: [], markdown: "# 虛構角色甲\n" },
      { id: "beacon", aliases: [], markdown: "# Beacon\n" },
      { id: "alice", aliases: [], markdown: "# Alice\n" },
    ]);
    expect(rewriteFirstMentions("## Meet\n\nTwin arrived.\n", matches)).toContain("Twin arrived.");
    expect(rewriteFirstMentions("## 體檢\n\n虛構角色甲上午完成就診。\n", matches)).toContain(
      "[[nodes/fict-c/fict-c|虛構角色甲]]",
    );
    expect(rewriteFirstMentions("## Mail\n\nRead the mail.\n", matches)).toContain("Read the mail.");
    expect(rewriteFirstMentions("## Name\n\nAnna arrived.\n", matches)).toContain("Anna arrived.");
    expect(rewriteFirstMentions("## Meet\n\nMet Fictional.\n", buildMatchList([{ id: "fict-a", aliases: [], markdown: "# Fictional\n" }]))).toContain(
      "[[nodes/fict-a/fict-a|Fictional]]",
    );
    expect(rewriteFirstMentions("## Beacon\n\n同日發布Beacon 1.4。\n", matches)).toContain(
      "[[nodes/beacon/beacon|Beacon]]",
    );
    expect(rewriteFirstMentions("## Alice\n\n早上與Alice開會。\n", matches)).toContain(
      "[[nodes/alice/alice|Alice]]",
    );
    expect(
      rewriteFirstMentions("## Meet\n\nMet [[nodes/fict-a/fict-a|Fictional]]. Later Ann left.\n", matches),
    ).toContain("Later Ann left.");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("clarify day and future-sight day get first-mention links", async () => {
  const { root, memories } = await tempStore();
  try {
    await writeNode(memories, "fict-a", "# Fictional\n");
    await writeFile(
      join(memories, "clarify", "pending", "cla_20260321_aaaaaa.md"),
      "---\nid: cla_20260321_aaaaaa\nts: 2026-03-21T10:00:00+08:00\n---\n\nWho?\n\n## Answer\n\nFictional.\n",
      "utf8",
    );
    const clarifyRunner = fakeRunner((turn) => {
      if (turn.prompt.includes("# Clarify absorb")) {
        return JSON.stringify({
          decision: "absorb",
          writes: [{ kind: "day", id: "2026-03-21", markdown: "## Meet\n\nFictional arrived.\n" }],
        });
      }
      if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
      if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
      if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
      throw new Error(`unexpected prompt kind=${turn.kind}`);
    });
    await runDistillOrchestrated(() => {}, clarifyRunner, memories);
    const clarifyDay = await readFile(chainPath(memories, "day", "2026-03-21"), "utf8");
    expect(clarifyDay).toContain("[[nodes/fict-a/fict-a|Fictional]]");

    await writeFile(
      join(memories, "future-sight", "upcoming.md"),
      renderZoneFile("upcoming", [
        {
          id: "fs-fictional",
          anchor_start: "2026-03-01",
          anchor_end: "2026-03-02",
          content: "Fictional plan",
        },
      ]),
      "utf8",
    );
    const futureRunner = fakeRunner((turn) => {
      if (turn.prompt.includes("# Future-sight rewrite")) {
        return JSON.stringify({ outcome: "drop", sentence: "Fictional plan dropped." });
      }
      if (turn.prompt.includes("# Day write")) return "## Today\n\nA fictional day happened.\n";
      if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
      if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
      if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
      throw new Error(`unexpected prompt kind=${turn.kind}`);
    });
    await runDistillOrchestrated(() => {}, futureRunner, memories);
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Hong_Kong",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const futureDay = await readFile(chainPath(memories, "day", today), "utf8");
    expect(futureDay).toContain("[[nodes/fict-a/fict-a|Fictional]]");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("this-batch create label gets a first-mention link", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Day write")) return "## Meet\n\nMet Newcomer at the pier.\n";
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({
        id: "evt_20260321_bbbbbb",
        ts: "2026-03-21T10:00:00+08:00",
        raw: "met [@Newcomer](node-create:fict-new)",
      })}\n`,
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    const day = await readFile(chainPath(memories, "day", "2026-03-21"), "utf8");
    expect(day).toContain("[[nodes/fict-new/fict-new|Newcomer]]");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rollup first mention uses a known spoken H1", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Day write")) return "## Meet\n\nA fictional day happened.\n";
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Week, month, or year write")) return "## Week\n\nFictional led the week.\n";
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
  try {
    await writeNode(memories, "fict-a", "# Fictional\n");
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20260321_cccccc", ts: "2026-03-21T10:00:00+08:00", raw: "fictional week" })}\n`,
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    const week = await readFile(chainPath(memories, "week", "2026-W12-0316"), "utf8");
    expect(week).toContain("[[nodes/fict-a/fict-a|Fictional]]");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("chain and node writes normalize a valid HTTP attachment URL", async () => {
  const { root, memories } = await tempStore();
  const url = "![photo](/attachments/file?path=_attachments/uploads/2026-03-21/photo.jpg)";
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Day write")) return `## Meet\n\nA fictional day happened.\n\n${url}\n`;
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    if (turn.prompt.includes("# Node rewrite")) {
      return JSON.stringify({
        nodes: [{ id: "fict-a", markdown: `# Fictional\n\n## Identity\n\n${url}\n\n## Standing facts\n\n- Still true.\n` }],
        delete: [],
      });
    }
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
  try {
    await writeNode(memories, "fict-a", "# Fictional\n");
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20260321_dddddd", ts: "2026-03-21T10:00:00+08:00", raw: "fictional photo" })}\n`,
      "utf8",
    );
    await runDistillOrchestrated(() => {}, runner, memories);
    const day = await readFile(chainPath(memories, "day", "2026-03-21"), "utf8");
    const node = await readFile(join(memories, "nodes", "fict-a", "fict-a.md"), "utf8");
    expect(day).toContain("![[_attachments/uploads/2026-03-21/photo.jpg]]");
    expect(node).toContain("![[_attachments/uploads/2026-03-21/photo.jpg]]");
    expect(day).not.toContain("/attachments/file?path=");
    expect(node).not.toContain("/attachments/file?path=");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("disk check fails when a this-run chain file still lacks a first-mention rewrite", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner((turn) => {
    if (turn.prompt.includes("# Day write")) return "## Meet\n\nMet Fictional.\n";
    if (turn.kind === "clarify-generate") return JSON.stringify({ questions: [], skip_reason: "x" });
    if (turn.prompt.includes("# Week, month, or year write")) return "## Fictional block\n\nA fictional rollup.\n";
    if (turn.prompt.includes("# Node rewrite")) return JSON.stringify({ nodes: [], delete: [] });
    throw new Error(`unexpected prompt kind=${turn.kind}`);
  });
  try {
    await writeNode(memories, "fict-a", "# Fictional\n");
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20260321_eeeeee", ts: "2026-03-21T10:00:00+08:00", raw: "met Fictional" })}\n`,
      "utf8",
    );
    await expect(
      runDistillOrchestrated(() => {}, runner, memories, async () => {
        await writeFile(chainPath(memories, "day", "2026-03-21"), "## Meet\n\nMet Fictional.\n", "utf8");
      }),
    ).rejects.toThrow(/first-mention/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("disk check fails when a this-run chain file still has a valid HTTP attachment URL", async () => {
  const { root, memories } = await tempStore();
  const runner = fakeRunner();
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20260321_ffffff", ts: "2026-03-21T10:00:00+08:00", raw: "fictional day" })}\n`,
      "utf8",
    );
    await expect(
      runDistillOrchestrated(() => {}, runner, memories, async () => {
        await writeFile(
          chainPath(memories, "day", "2026-03-21"),
          "## Fictional\n\n![photo](/attachments/file?path=_attachments/uploads/2026-03-21/photo.jpg)\n",
          "utf8",
        );
      }),
    ).rejects.toThrow(/HTTP attachment URL/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("day.md and rollup.md leave first-mention wikilinks to the program", async () => {
  const day = await readFile(join(import.meta.dir, "../../.agents/skills/engram-distill/day.md"), "utf8");
  const rollup = await readFile(join(import.meta.dir, "../../.agents/skills/engram-distill/rollup.md"), "utf8");
  expect(day).toContain("program inserts first-mention wikilinks");
  expect(day).not.toContain("first mention of a node uses");
  expect(rollup).toContain("program inserts first-mention wikilinks");
});

test("writeNodeFile normalizes a valid HTTP attachment URL", async () => {
  const { root, memories } = await tempStore();
  try {
    await writeNodeFile(
      memories,
      "fict-a",
      "# Fictional\n\n![photo](/api/attachments/file?path=_attachments/uploads/2026-03-21/photo.jpg)\n",
    );
    const node = await readFile(join(memories, "nodes", "fict-a", "fict-a.md"), "utf8");
    expect(node).toContain("![[_attachments/uploads/2026-03-21/photo.jpg]]");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
