import { expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(import.meta.dir, "../..");

test("distill skill pack does not own asking generation", async () => {
  const md = await readFile(join(root, ".agents/skills/engram-distill/SKILL.md"), "utf8");
  expect(md).toContain("bun run distill");
  expect(md).toContain("engram-clarify-generate");
  expect(md).toContain("clarify/asking");
});

test("clarify-generate prompt asks one fact and treats five as a ceiling", async () => {
  const md = await readFile(join(root, ".agents/skills/engram-clarify-generate/prompt.md"), "utf8");
  expect(md).toContain("0–5");
  expect(md).toContain("one fact");
  expect(md).toContain("ceiling");
  expect(md).not.toMatch(/MIN 3|至少 3/);
  expect(md).toContain("skip_reason");
});

test("clarify absorb prompt absorbs or dismisses", async () => {
  const md = await readFile(join(root, ".agents/skills/engram-distill/clarify.md"), "utf8");
  expect(md).toContain("absorb");
  expect(md).toContain("dismissed_because");
  expect(md).toContain("Do not invent");
});

test("run.ts program-orchestrates distill then clarify-generate", async () => {
  const md = await readFile(join(root, "server/worker/run.ts"), "utf8");
  expect(md).toContain("runDistillSessionA");
  expect(md).toContain("runClarifyGenerate");
  expect(md).toContain("CLARIFY_GENERATE_MAX");
  expect(md).not.toContain("CLARIFY_GENERATE_MIN");
  expect(md).toContain("runDistillOrchestrated");
  expect(md).not.toContain("Follow the skill");
  const pi = await readFile(join(root, "server/agent/pi.ts"), "utf8");
  expect(pi).toContain("createAgentSession");
  expect(pi).toContain("noTools");
});

test("clarify-generate prompt does not ask about empty days", async () => {
  const md = await readFile(join(root, ".agents/skills/engram-clarify-generate/prompt.md"), "utf8");
  expect(md).toContain("no day file");
});

test("ask prompt leaves the open week marker to the program", async () => {
  const ask = await readFile(join(root, ".agents/skills/engram-ask/prompt.md"), "utf8");
  expect(ask).not.toContain("open: true");
  expect(ask).not.toContain("in progress through today");
});

test("orchestration.md documents two sessions", async () => {
  const md = await readFile(join(root, "docs/architecture/orchestration.md"), "utf8");
  expect(md).toContain("Session A");
  expect(md).toContain("Session B");
});
