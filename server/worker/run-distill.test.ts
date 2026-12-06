import { expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderZoneFile } from "../future-sight/index.ts";
import type { AgentSessionKind } from "../agent/runner.ts";
import { runDistillOrchestrated } from "./run.ts";

test("distill calls the runner zero, one, or two times", async () => {
  const root = await mkdtemp(join(tmpdir(), "engram-runner-"));
  const memories = join(root, "memories");
  await mkdir(join(memories, "pool"), { recursive: true });
  await mkdir(join(memories, "clarify", "pending"), { recursive: true });
  await mkdir(join(memories, "clarify", "asking"), { recursive: true });
  const kinds: AgentSessionKind[] = [];
  const runner = {
    async run(turn: { kind: AgentSessionKind }) {
      kinds.push(turn.kind);
      return "nothing to ask";
    },
  };
  const log = () => {};
  try {
    await runDistillOrchestrated(log, runner, memories);
    expect(kinds).toEqual([]);

    await mkdir(join(memories, "future-sight"), { recursive: true });
    await writeFile(
      join(memories, "future-sight", "upcoming.md"),
      renderZoneFile(
        "upcoming",
        [
          {
            id: "fs-past",
            anchor_start: "2020-01-01",
            anchor_end: "2020-01-02",
            content: "fictional expired anchor",
          },
        ],
        "2026-01-01T00:00:00+08:00",
      ),
      "utf8",
    );
    kinds.length = 0;
    await runDistillOrchestrated(log, runner, memories);
    expect(kinds).toEqual(["distill"]);

    await writeFile(join(memories, "pool", "pending.jsonl"), "{\"raw\":\"fictional\"}\n", "utf8");
    kinds.length = 0;
    await runDistillOrchestrated(log, runner, memories);
    expect(kinds).toEqual(["distill", "clarify-generate"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
