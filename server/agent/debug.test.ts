import { expect, test } from "bun:test";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { debugEnabled, debugLogPath, withAgentDebug } from "./debug.ts";
import { handlerRunner, type AgentRunner } from "./runner.ts";

async function withEnv(
  values: Record<string, string | undefined>,
  fn: () => Promise<void>,
): Promise<void> {
  const prev: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(values)) {
    prev[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    await fn();
  } finally {
    for (const [key, value] of Object.entries(prev)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("ENGRAM_DEBUG is off unless 1 true yes or on", async () => {
  await withEnv({ ENGRAM_DEBUG: "0" }, async () => {
    expect(debugEnabled()).toBe(false);
  });
  await withEnv({ ENGRAM_DEBUG: "off" }, async () => {
    expect(debugEnabled()).toBe(false);
  });
  await withEnv({ ENGRAM_DEBUG: "1" }, async () => {
    expect(debugEnabled()).toBe(true);
  });
  await withEnv({ ENGRAM_DEBUG: "ON" }, async () => {
    expect(debugEnabled()).toBe(true);
  });
});

test("debug off does not write an agent conversation", async () => {
  const store = await mkdtemp(join(tmpdir(), "engram-debug-off-"));
  const runner: AgentRunner = handlerRunner(() => "fictional reply");
  await withEnv({ ENGRAM_DEBUG: "0", ENGRAM_STORE_DIR: store }, async () => {
    const session = await withAgentDebug(runner).open({ kind: "ask", onLog: () => {} });
    const text = await session.send("fictional prompt");
    await session.close();
    expect(text).toBe("fictional reply");
    await expect(readFile(join(store, "jobs", "debug.log"), "utf8")).rejects.toThrow();
  });
});

test("debug on writes prompt and reply to jobs/debug.log", async () => {
  const store = await mkdtemp(join(tmpdir(), "engram-debug-on-"));
  const logs: string[] = [];
  const runner: AgentRunner = handlerRunner(() => "fictional reply body");
  await withEnv({ ENGRAM_DEBUG: "1", ENGRAM_STORE_DIR: store }, async () => {
    expect(debugLogPath()).toBe(join(store, "jobs", "debug.log"));
    const session = await withAgentDebug(runner).open({
      kind: "distill",
      onLog: (line) => logs.push(line),
    });
    await session.send("fictional prompt body");
    await session.close();
    const text = await readFile(join(store, "jobs", "debug.log"), "utf8");
    const lines = text.trimEnd().split("\n");
    expect(lines).toHaveLength(1);
    const row = JSON.parse(lines[0]!) as { kind: string; prompt: string; reply: string };
    expect(row.kind).toBe("distill");
    expect(row.prompt).toBe("fictional prompt body");
    expect(row.reply).toBe("fictional reply body");
    expect(logs).toEqual(["distill debug wrote jobs/debug.log"]);
    expect(logs.join("\n")).not.toContain("fictional prompt body");
  });
});

test("debug jsonl keeps multiline prompt and reply on one line", async () => {
  const store = await mkdtemp(join(tmpdir(), "engram-debug-jsonl-"));
  const runner: AgentRunner = handlerRunner(() => "fictional line one\nfictional line two");
  await withEnv({ ENGRAM_DEBUG: "1", ENGRAM_STORE_DIR: store }, async () => {
    const session = await withAgentDebug(runner).open({ kind: "ask", onLog: () => {} });
    await session.send("fictional prompt one\nfictional prompt two");
    await session.close();
    const text = await readFile(join(store, "jobs", "debug.log"), "utf8");
    const lines = text.trimEnd().split("\n");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("\\n");
    const row = JSON.parse(lines[0]!) as { prompt: string; reply: string };
    expect(row.prompt).toBe("fictional prompt one\nfictional prompt two");
    expect(row.reply).toBe("fictional line one\nfictional line two");
  });
});
