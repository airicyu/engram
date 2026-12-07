import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clearEndedOpenChain, endedOpenChain, formatEndedOpenChain, stripOpenFlag } from "../../.agents/skills/engram-distill/scripts/open-chain.ts";
import { readFile } from "node:fs/promises";

test("ended open week, month, and year are listed", async () => {
  const store = await mkdtemp(join(tmpdir(), "engram-open-chain-"));
  const chain = join(store, "memories", "chain");
  await mkdir(join(chain, "weeks", "2026-11"), { recursive: true });
  await mkdir(join(chain, "weeks", "2026-12"), { recursive: true });
  await mkdir(join(chain, "months", "2026"), { recursive: true });
  await mkdir(join(chain, "years"), { recursive: true });
  await writeFile(join(chain, "weeks", "2026-11", "2026-W49-1130.md"), "---\nopen: true\n---\n\n## Ended\n");
  await writeFile(join(chain, "weeks", "2026-12", "2026-W50-1207.md"), "---\nopen: true\n---\n\n## Current\n");
  await writeFile(join(chain, "months", "2026", "2026-11.md"), "---\nopen: true\n---\n\n## Nov\n");
  await writeFile(join(chain, "months", "2026", "2026-12.md"), "---\nopen: true\n---\n\n## Dec\n");
  await writeFile(join(chain, "years", "2025.md"), "---\nopen: true\n---\n\n## Past\n");
  await writeFile(join(chain, "years", "2026.md"), "---\nopen: true\n---\n\n## Now\n");
  try {
    const found = await endedOpenChain(join(store, "memories"), "2026-12-07");
    expect(found).toEqual({
      week: ["2026-W49-1130"],
      month: ["2026-11"],
      year: ["2025"],
    });
    expect(formatEndedOpenChain(found)).toBe(
      ["week", "2026-W49-1130", "month", "2026-11", "year", "2025"].join("\n"),
    );
    const cleared = await clearEndedOpenChain(join(store, "memories"), "2026-12-07");
    expect(cleared.week).toEqual(["2026-W49-1130"]);
    expect(await readFile(join(chain, "weeks", "2026-11", "2026-W49-1130.md"), "utf8")).toBe("## Ended\n");
    expect(await readFile(join(chain, "weeks", "2026-12", "2026-W50-1207.md"), "utf8")).toContain("open: true");
    expect(await readFile(join(chain, "months", "2026", "2026-12.md"), "utf8")).toContain("open: true");
    expect(stripOpenFlag("---\nopen: true\nkept: yes\n---\n\n## Body\n")).toBe("---\nkept: yes\n---\n## Body\n");
  } finally {
    await rm(store, { recursive: true, force: true });
  }
});
