/**
 * One local Cursor SDK agent with no tools and no project skill pack.
 * The session stays open for follow-up prompts. Model id and CURSOR_API_KEY stay here.
 */

import { Agent, type ModelParameterValue, type RunResult } from "@cursor/sdk";
import { readSetting, repoRoot } from "../config/paths.ts";
import { readWorkspace } from "../vault/index.ts";
import type { AgentRunner, AgentSession } from "./runner.ts";

export function grokModelId(explicit: string | null): string {
  return explicit ?? "auto";
}

/** Omit a param when its env value is missing or blank. */
export function grokModelParams(values: {
  context?: string;
  reasoningEffort?: string;
  fast?: string;
}): ModelParameterValue[] {
  const params: ModelParameterValue[] = [];
  const context = values.context?.trim() ?? "";
  const reasoningEffort = values.reasoningEffort?.trim() ?? "";
  const fast = values.fast?.trim() ?? "";
  if (context) params.push({ id: "context", value: context });
  if (reasoningEffort) params.push({ id: "reasoning_effort", value: reasoningEffort });
  if (fast) params.push({ id: "fast", value: fast });
  return params;
}

export function grokModelParamsFromEnv(): ModelParameterValue[] {
  return grokModelParams({
    context: readSetting("ENGRAM_GROK_CONTEXT"),
    reasoningEffort: readSetting("ENGRAM_GROK_REASONING_EFFORT"),
    fast: readSetting("ENGRAM_GROK_FAST"),
  });
}

/** Process env only. Blank means omit `apiKey` and let the SDK use its stored login. */
export function cursorApiKey(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const key = env.CURSOR_API_KEY?.trim() ?? "";
  return key || undefined;
}

export type GrokCreateInput = {
  apiKey?: string;
  modelId: string;
  params: ModelParameterValue[];
  cwd: string;
  settingSources: readonly [];
  tools: readonly [];
};

export type GrokAgentHandle = {
  send(prompt: string): Promise<Pick<RunResult, "status" | "result" | "error">>;
  close(): void | Promise<void>;
};

export type GrokCreateFn = (input: GrokCreateInput) => Promise<GrokAgentHandle>;

async function defaultGrokCreate(input: GrokCreateInput): Promise<GrokAgentHandle> {
  const agent = await Agent.create({
    ...(input.apiKey ? { apiKey: input.apiKey } : {}),
    model: input.params.length ? { id: input.modelId, params: input.params } : { id: input.modelId },
    tools: [],
    local: { cwd: input.cwd, settingSources: [] },
  });
  return {
    async send(prompt) {
      const run = await agent.send(prompt);
      return run.wait();
    },
    close() {
      agent.close();
    },
  };
}

let grokCreate: GrokCreateFn = defaultGrokCreate;

/** Tests inject a create function so the suite never calls the network. */
export function setGrokCreateForTests(fn: GrokCreateFn | null) {
  grokCreate = fn ?? defaultGrokCreate;
}

function replyFrom(result: Pick<RunResult, "status" | "result" | "error">): string {
  if (result.status !== "finished") {
    const detail = result.error?.message ?? "";
    throw new Error(detail ? `grok ${result.status}: ${detail}` : `grok ${result.status}`);
  }
  const text = result.result ?? "";
  if (!text.trim()) throw new Error("grok empty assistant text");
  return text;
}

function logReplySize(kind: string, text: string, onLog: (line: string) => void): void {
  onLog(`${kind} reply chars=${text.trim().length}`);
}

export async function openGrokSession(
  turn: { kind: string; onLog: (line: string) => void },
  grokModel: string | null,
): Promise<AgentSession> {
  const apiKey = cursorApiKey();
  const modelId = grokModelId(grokModel);
  const params = grokModelParamsFromEnv();
  turn.onLog(`${turn.kind} model ${modelId}`);
  if (params.length) {
    turn.onLog(`${turn.kind} model params ${params.map((p) => `${p.id}=${p.value}`).join(" ")}`);
  }
  turn.onLog(`${turn.kind} thinking sdk-default`);
  const agent = await grokCreate({
    apiKey,
    modelId,
    params,
    cwd: repoRoot,
    settingSources: [],
    tools: [],
  });
  return {
    async send(prompt) {
      const result = await agent.send(prompt);
      const text = replyFrom(result);
      logReplySize(turn.kind, text, turn.onLog);
      return text;
    },
    async close() {
      await agent.close();
    },
  };
}

export const grokRunner: AgentRunner = {
  async open(opts) {
    return openGrokSession(opts, (await readWorkspace()).grok_model);
  },
};
