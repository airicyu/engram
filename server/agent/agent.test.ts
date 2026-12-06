import { expect, test } from "bun:test";
import { repoRoot } from "../config/paths.ts";
import {
  grokModelId,
  grokModelParams,
  cursorApiKey,
  runGrokTurn,
  setGrokPromptForTests,
} from "./grok.ts";
import { agentSetting, selectAgent } from "./select.ts";
import { toolsFor, choosePiThinking } from "./pi.ts";

test("pi thinking env is optional and overrides the resolved level", () => {
  expect(choosePiThinking(undefined, "low")).toBe("low");
  expect(choosePiThinking("", undefined)).toBe("high");
  expect(choosePiThinking("medium", "high")).toBe("medium");
  expect(() => choosePiThinking("turbo", "high")).toThrow(/ENGRAM_PI_THINKING turbo/);
});

test("tools follow the session kind", () => {
  expect(toolsFor("ask")).toEqual(["read", "grep", "find", "ls"]);
  expect(toolsFor("ingest")).toEqual(["read", "grep", "find", "ls", "edit", "write"]);
  expect(toolsFor("clarify-generate")).toEqual(toolsFor("ingest"));
  expect(toolsFor("distill")).toEqual([...toolsFor("ingest"), "bash"]);
});

test("ENGRAM_AGENT selects a runner or fails with the bad value", () => {
  const prev = process.env.ENGRAM_AGENT;
  try {
    delete process.env.ENGRAM_AGENT;
    process.env.ENGRAM_AGENT = "pi";
    expect(agentSetting()).toBe("pi");
    expect(selectAgent().run).toBeTypeOf("function");
    process.env.ENGRAM_AGENT = "grok";
    expect(agentSetting()).toBe("grok");
    process.env.ENGRAM_AGENT = "nope";
    expect(agentSetting()).toBe("nope");
    expect(() => selectAgent()).toThrow(/ENGRAM_AGENT nope: expected pi or grok/);
  } finally {
    if (prev === undefined) delete process.env.ENGRAM_AGENT;
    else process.env.ENGRAM_AGENT = prev;
  }
});

test("grok model id is auto when unset", () => {
  expect(grokModelId(null)).toBe("auto");
  expect(grokModelId("composer-2.5")).toBe("composer-2.5");
});

test("grok model params skip blank values", () => {
  expect(grokModelParams({})).toEqual([]);
  expect(grokModelParams({ context: " ", reasoningEffort: "", fast: undefined })).toEqual([]);
  expect(
    grokModelParams({ context: "256k", reasoningEffort: "low", fast: "false" }),
  ).toEqual([
    { id: "context", value: "256k" },
    { id: "reasoning_effort", value: "low" },
    { id: "fast", value: "false" },
  ]);
});

test("grok omits apiKey when CURSOR_API_KEY is unset", async () => {
  const prev = process.env.CURSOR_API_KEY;
  delete process.env.CURSOR_API_KEY;
  let apiKey: string | undefined = "set";
  setGrokPromptForTests(async (input) => {
    apiKey = input.apiKey;
    return { status: "finished", result: "ok" };
  });
  try {
    expect(cursorApiKey()).toBeUndefined();
    await runGrokTurn({ kind: "ask", prompt: "hi", onLog: () => {} }, null);
    expect(apiKey).toBeUndefined();
  } finally {
    setGrokPromptForTests(null);
    if (prev === undefined) delete process.env.CURSOR_API_KEY;
    else process.env.CURSOR_API_KEY = prev;
  }
});

test("grok passes project settings, repo cwd, and auto when the model is unset", async () => {
  const prevKey = process.env.CURSOR_API_KEY;
  const prevModel = process.env.ENGRAM_GROK_MODEL;
  process.env.CURSOR_API_KEY = "cursor_test_key";
  delete process.env.ENGRAM_GROK_MODEL;
  let seen: { cwd?: string; settingSources?: readonly string[]; modelId?: string; apiKey?: string } = {};
  setGrokPromptForTests(async (input) => {
    seen = input;
    return { status: "error", error: { message: "stopped in test" } };
  });
  try {
    await expect(
      runGrokTurn({ kind: "ask", prompt: "hi", onLog: () => {} }, null),
    ).rejects.toThrow(/grok error: stopped in test/);
    expect(seen.apiKey).toBe("cursor_test_key");
    expect(seen.cwd).toBe(repoRoot);
    expect(seen.settingSources).toEqual(["project"]);
    expect(seen.modelId).toBe("auto");
  } finally {
    setGrokPromptForTests(null);
    if (prevKey === undefined) delete process.env.CURSOR_API_KEY;
    else process.env.CURSOR_API_KEY = prevKey;
    if (prevModel === undefined) delete process.env.ENGRAM_GROK_MODEL;
    else process.env.ENGRAM_GROK_MODEL = prevModel;
  }
});
