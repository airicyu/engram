import { expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const root = join(import.meta.dir, "../..");

test("day prompt teaches attachment relationship / embed (no pixels)", async () => {
  const md = await readFile(join(root, ".agents/skills/engram-distill/day.md"), "utf8");
  expect(md).toMatch(/Never invent a path/);
  expect(md).toMatch(/pixels/);
});
