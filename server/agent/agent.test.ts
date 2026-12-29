import { expect, test } from "bun:test";
import { repoRoot } from "../config/paths.ts";
import {
  grokModelId,
  grokModelParams,
  cursorApiKey,
  openGrokSession,
  setGrokCreateForTests,
} from "./grok.ts";
import { agentSetting, selectAgent } from "./select.ts";
import { PI_SESSION_FLAGS, choosePiThinking } from "./pi.ts";

test("pi thinking env is optional and overrides the resolved level", () => {
  expect(choosePiThinking(undefined, "low")).toBe("low");
  expect(choosePiThinking("", undefined)).toBe("high");
  expect(choosePiThinking("medium", "high")).toBe("medium");
  expect(() => choosePiThinking("turbo", "high")).toThrow(/ENGRAM_PI_THINKING turbo/);
});

test("pi sessions pass no tools, no skills, and no context files", () => {
  expect(PI_SESSION_FLAGS.noTools).toBe("all");
  expect(PI_SESSION_FLAGS.tools).toEqual([]);
  expect(PI_SESSION_FLAGS.noSkills).toBe(true);
  expect(PI_SESSION_FLAGS.noContextFiles).toBe(true);
});

test("ENGRAM_AGENT selects a runner or fails with the bad value", () => {
  const prev = process.env.ENGRAM_AGENT;
  try {
    delete process.env.ENGRAM_AGENT;
    process.env.ENGRAM_AGENT = "pi";
    expect(agentSetting()).toBe("pi");
    expect(selectAgent().open).toBeTypeOf("function");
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
  setGrokCreateForTests(async (input) => {
    apiKey = input.apiKey;
    return {
      async send() {
        return { status: "finished", result: "ok" };
      },
      close() {},
    };
  });
  try {
    expect(cursorApiKey()).toBeUndefined();
    const session = await openGrokSession({ kind: "ask", onLog: () => {} }, null);
    await session.send("hi");
    await session.close();
    expect(apiKey).toBeUndefined();
  } finally {
    setGrokCreateForTests(null);
    if (prev === undefined) delete process.env.CURSOR_API_KEY;
    else process.env.CURSOR_API_KEY = prev;
  }
});

test("grok passes empty tools, empty setting sources, repo cwd, and auto when the model is unset", async () => {
  const prevKey = process.env.CURSOR_API_KEY;
  const prevModel = process.env.ENGRAM_GROK_MODEL;
  process.env.CURSOR_API_KEY = "cursor_test_key";
  delete process.env.ENGRAM_GROK_MODEL;
  let seen: {
    cwd?: string;
    settingSources?: readonly string[];
    tools?: readonly string[];
    modelId?: string;
    apiKey?: string;
  } = {};
  setGrokCreateForTests(async (input) => {
    seen = input;
    return {
      async send() {
        return { status: "error", error: { message: "stopped in test" } };
      },
      close() {},
    };
  });
  try {
    const session = await openGrokSession({ kind: "ask", onLog: () => {} }, null);
    await expect(session.send("hi")).rejects.toThrow(/grok error: stopped in test/);
    await session.close();
    expect(seen.apiKey).toBe("cursor_test_key");
    expect(seen.cwd).toBe(repoRoot);
    expect(seen.settingSources).toEqual([]);
    expect(seen.tools).toEqual([]);
    expect(seen.modelId).toBe("auto");
  } finally {
    setGrokCreateForTests(null);
    if (prevKey === undefined) delete process.env.CURSOR_API_KEY;
    else process.env.CURSOR_API_KEY = prevKey;
    if (prevModel === undefined) delete process.env.ENGRAM_GROK_MODEL;
    else process.env.ENGRAM_GROK_MODEL = prevModel;
  }
});
