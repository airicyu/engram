import { expect, test } from "bun:test";
import { CLARIFY_GENERATE_MAX } from "./run.ts";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

test("clarify-generate ceiling stays five", () => {
  expect(CLARIFY_GENERATE_MAX).toBe(5);
});

test("generate prompt does not demand a minimum of three", async () => {
  const prompt = await readFile(join(import.meta.dir, "../../.agents/skills/engram-clarify-generate/prompt.md"), "utf8");
  expect(prompt).toContain("0–5");
  expect(prompt).toContain("ceiling");
  expect(prompt).not.toMatch(/MIN|at least 3|retry/i);
});
