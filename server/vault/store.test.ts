import { expect, test } from "bun:test";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  attachmentsDir,
  chainFile,
  defaultPort,
  defaultStoreDirRel,
  memoriesDir,
  nodeFile,
  port,
  storeDir,
} from "../config/paths.ts";
import { readSetting } from "../config/paths.ts";
import { chooseGrokModel, choosePiModel, readJsonl, readWorkspaceFrom, stampInTimezone } from "./memories.ts";
import { repoRoot } from "../config/paths.ts";

test("store dir default is demo-engram-data", () => {
  expect(defaultStoreDirRel).toBe("./demo-engram-data");
  if (!process.env.ENGRAM_STORE_DIR && !process.env.ENGRAM_LITE_STORE_DIR) {
    const n = storeDir.replace(/\\/g, "/");
    expect(n.endsWith("/demo-engram-data")).toBe(true);
  }
});

test("port from env or default", () => {
  expect(defaultPort).toBe(8797);
  if (!process.env.ENGRAM_PORT && !process.env.ENGRAM_LITE_PORT) {
    expect(port).toBe(8797);
  }
});

test("vault is memories/ under store", () => {
  expect(memoriesDir().replace(/\\/g, "/").endsWith("/memories")).toBe(true);
  expect(attachmentsDir().replace(/\\/g, "/").endsWith("/memories/_attachments/uploads")).toBe(true);
});

test("chain day path", () => {
  const p = chainFile("day", "2026-09-16");
  expect(p?.endsWith("memories/chain/days/2026-09/2026-09-16.md")).toBe(true);
  expect(chainFile("day", "nope")).toBeNull();
});

test("chain week path", () => {
  const p = chainFile("week", "2026-W30-0720");
  expect(p?.endsWith("memories/chain/weeks/2026-07/2026-W30-0720.md")).toBe(true);
  expect(chainFile("week", "2026-W30")).toBeNull();
});

test("node path", () => {
  expect(nodeFile("acme")?.endsWith("memories/nodes/acme/acme.md")).toBe(true);
  expect(nodeFile("../escape")).toBeNull();
});

test("read demo pool", async () => {
  const pending = await readJsonl(join(repoRoot, "demo-engram-data", "memories", "pool", "pending.jsonl"));
  const archived = await readJsonl(join(repoRoot, "demo-engram-data", "memories", "pool", "archived.jsonl"));
  expect(Array.isArray(pending)).toBe(true);
  expect(Array.isArray(archived)).toBe(true);
});

test("stampInTimezone Hong Kong", () => {
  const { ts, ymd } = stampInTimezone("Asia/Hong_Kong", new Date("2026-09-16T12:00:00+08:00"));
  expect(ymd).toBe("20260916");
  expect(ts.startsWith("2026-09-16T")).toBe(true);
  expect(ts.includes("+08:00")).toBe(true);
});

test("pi_model is explicit or left to pi", async () => {
  const dir = await mkdtemp(join(tmpdir(), "engram-pi-model-"));
  try {
    const file = join(dir, "workspace.yaml");
    await writeFile(file, "timezone: Asia/Hong_Kong\nmemory_language: zh-Hant\n");
    expect(choosePiModel("", await readFile(file, "utf8"))).toBeNull();
    await writeFile(file, "timezone: Asia/Hong_Kong\nmemory_language: zh-Hant\npi_model: openrouter/~example/model\n");
    const pinned = await readFile(file, "utf8");
    expect(choosePiModel("", pinned)).toBe("openrouter/~example/model");
    expect(choosePiModel("openrouter/~example/from-env", pinned)).toBe("openrouter/~example/from-env");
    expect(chooseGrokModel("", pinned)).toBeNull();
    expect(chooseGrokModel("", "grok_model: composer-2.5\n")).toBe("composer-2.5");
    expect(chooseGrokModel("composer-2", "grok_model: composer-2.5\n")).toBe("composer-2");
    const prev = process.env.ENGRAM_GROK_MODEL;
    delete process.env.ENGRAM_GROK_MODEL;
    try {
      const fromSetting = readSetting("ENGRAM_GROK_MODEL") ?? null;
      await writeFile(file, "timezone: Asia/Hong_Kong\nmemory_language: zh-Hant\ngrok_model: composer-2.5\n");
      expect((await readWorkspaceFrom(dir)).grok_model).toBe(fromSetting || "composer-2.5");
      await writeFile(file, "timezone: Asia/Hong_Kong\nmemory_language: zh-Hant\n");
      expect((await readWorkspaceFrom(dir)).grok_model).toBe(fromSetting);
    } finally {
      if (prev === undefined) delete process.env.ENGRAM_GROK_MODEL;
      else process.env.ENGRAM_GROK_MODEL = prev;
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
