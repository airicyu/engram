import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

async function tempStore() {
  const root = await mkdtemp(join(tmpdir(), "engram-cli-"));
  const memories = join(root, "memories");
  await mkdir(join(memories, "pool"), { recursive: true });
  await mkdir(join(memories, "clarify", "asking"), { recursive: true });
  await mkdir(join(memories, "clarify", "pending"), { recursive: true });
  await mkdir(join(memories, "clarify", "history"), { recursive: true });
  await mkdir(join(memories, "nodes", "side"), { recursive: true });
  await mkdir(join(memories, "nodes", "main"), { recursive: true });
  await writeFile(join(root, "workspace.yaml"), "timezone: Asia/Hong_Kong\nmemory_language: zh-Hant\n", "utf8");
  await writeFile(join(memories, "pool", "pending.jsonl"), "", "utf8");
  await writeFile(join(memories, "nodes", "side", "side.md"), "# Side\n", "utf8");
  await writeFile(join(memories, "nodes", "main", "main.md"), "# Main\n", "utf8");
  return { root, memories };
}

async function runCli(args: string[], store: string) {
  const proc = Bun.spawn(["bun", "run", ...args, "--store", store], {
    cwd: join(import.meta.dir, ".."),
    env: { ...process.env, ENGRAM_TEST_FAKE_RUNNER: "1", ENGRAM_STORE_DIR: store },
    stdout: "pipe",
    stderr: "pipe",
  });
  const code = await proc.exited;
  const stdout = await new Response(proc.stdout).text();
  const stderr = await new Response(proc.stderr).text();
  return { code, stdout, stderr };
}

test("bun run distill/ask/ingest/node work on a temp store with a fake runner", async () => {
  const { root, memories } = await tempStore();
  try {
    await writeFile(
      join(memories, "pool", "pending.jsonl"),
      `${JSON.stringify({ id: "evt_20261222_aaaaaa", ts: "2026-12-22T10:00:00+08:00", raw: "cli pool" })}\n`,
      "utf8",
    );
    const distill = await runCli(["distill"], root);
    expect(distill.code).toBe(0);

    const ask = await runCli(["ask", "--", "--q", "what happened"], root);
    expect(ask.code).toBe(0);
    expect(ask.stdout).toContain("cli ask answer");

    const ingest = await runCli(["ingest", "--", "--raw", "cli ingest"], root);
    expect(ingest.code).toBe(0);
    expect(await readFile(join(memories, "pool", "pending.jsonl"), "utf8")).toMatch(/evt_\d{8}_[a-z0-9]{6}/);

    const merge = await runCli(["node", "--", "merge", "--from", "side", "--into", "main"], root);
    expect(merge.code).toBe(0);
    expect(await readFile(join(memories, "nodes", "main", "main.md"), "utf8")).toContain("Merged");

    await mkdir(join(memories, "nodes", "gone"), { recursive: true });
    await writeFile(join(memories, "nodes", "gone", "gone.md"), "# Gone\n", "utf8");
    const del = await runCli(["node", "--", "delete", "--id", "gone"], root);
    expect(del.code).toBe(0);
    await expect(readFile(join(memories, "nodes", "gone", "gone.md"), "utf8")).rejects.toThrow();
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
