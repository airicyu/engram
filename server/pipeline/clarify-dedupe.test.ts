import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handlerRunner, type AgentRunner } from "../agent/runner.ts";
import { runClarifyGenerate } from "./clarify-generate.ts";

async function tempStore(): Promise<{ root: string; memories: string }> {
  const root = await mkdtemp(join(tmpdir(), "engram-dedupe-"));
  const memories = join(root, "memories");
  await mkdir(join(memories, "clarify", "asking"), { recursive: true });
  await mkdir(join(memories, "clarify", "pending"), { recursive: true });
  await mkdir(join(memories, "clarify", "history"), { recursive: true });
  await mkdir(join(memories, "chain", "days"), { recursive: true });
  await mkdir(join(memories, "nodes"), { recursive: true });
  await writeFile(join(root, "workspace.yaml"), "timezone: Asia/Hong_Kong\nmemory_language: zh-Hant\n", "utf8");
  return { root, memories };
}

function fakeRunner(questions: string[], skipReason?: string): AgentRunner {
  return handlerRunner(() => JSON.stringify(skipReason ? { questions, skip_reason: skipReason } : { questions }));
}

async function askingBodies(memories: string): Promise<string[]> {
  const names = (await readdir(join(memories, "clarify", "asking"))).filter((name) => name.endsWith(".md"));
  const out: string[] = [];
  for (const name of names) {
    out.push(await readFile(join(memories, "clarify", "asking", name), "utf8"));
  }
  return out;
}

test("clarify-generate drops an asking duplicate and keeps a new question", async () => {
  const { root, memories } = await tempStore();
  try {
    await writeFile(
      join(memories, "clarify", "asking", "cla_20260321_aaaaaa.md"),
      "---\nid: cla_20260321_aaaaaa\nts: 2026-03-21T10:00:00+08:00\n---\n\nFictional gap?\n",
      "utf8",
    );
    await runClarifyGenerate({
      memoriesRoot: memories,
      runner: fakeRunner(["Fictional gap?", "New fictional gap?"]),
      onLog: () => {},
      daysWritten: [],
      nodesWritten: [],
    });
    const bodies = await askingBodies(memories);
    expect(bodies.some((body) => body.includes("New fictional gap?"))).toBe(true);
    expect(bodies.filter((body) => body.includes("Fictional gap?") && !body.includes("New fictional gap?")).length).toBe(1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("clarify-generate writes one asking file when the reply repeats a new question", async () => {
  const { root, memories } = await tempStore();
  try {
    await runClarifyGenerate({
      memoriesRoot: memories,
      runner: fakeRunner(["New fictional gap?", "New fictional gap?"]),
      onLog: () => {},
      daysWritten: [],
      nodesWritten: [],
    });
    const bodies = await askingBodies(memories);
    expect(bodies.length).toBe(1);
    expect(bodies[0]).toContain("New fictional gap?");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("clarify-generate skips when every returned question is an asking duplicate", async () => {
  const { root, memories } = await tempStore();
  try {
    await writeFile(
      join(memories, "clarify", "asking", "cla_20260321_aaaaaa.md"),
      "---\nid: cla_20260321_aaaaaa\nts: 2026-03-21T10:00:00+08:00\n---\n\nFictional gap?\n",
      "utf8",
    );
    const result = await runClarifyGenerate({
      memoriesRoot: memories,
      runner: fakeRunner(["Fictional gap?"]),
      onLog: () => {},
      daysWritten: [],
      nodesWritten: [],
    });
    expect(result.skipReason).toBe("duplicate questions already asking or pending");
    expect((await askingBodies(memories)).length).toBe(1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("clarify-generate treats a pending question before ## Answer as the existing question", async () => {
  const { root, memories } = await tempStore();
  try {
    await writeFile(
      join(memories, "clarify", "pending", "cla_20260321_bbbbbb.md"),
      "---\nid: cla_20260321_bbbbbb\nts: 2026-03-21T10:00:00+08:00\n---\n\nFictional gap?\n\n## Answer\n\nYes.\n",
      "utf8",
    );
    const result = await runClarifyGenerate({
      memoriesRoot: memories,
      runner: fakeRunner(["Fictional gap?"]),
      onLog: () => {},
      daysWritten: [],
      nodesWritten: [],
    });
    expect(result.skipReason).toBe("duplicate questions already asking or pending");
    expect((await askingBodies(memories)).length).toBe(0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
