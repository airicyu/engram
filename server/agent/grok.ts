/**
 * One local Cursor SDK prompt per Engram skill turn.
 * Model id and CURSOR_API_KEY stay here. Tools are not filtered.
 */

import { Agent, type ModelParameterValue, type RunResult } from "@cursor/sdk";
import { readSetting, repoRoot } from "../config/paths.ts";
import { readWorkspace } from "../vault/index.ts";
import type { AgentRunner } from "./runner.ts";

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

export type GrokPromptInput = {
  apiKey?: string;
  modelId: string;
  params: ModelParameterValue[];
  cwd: string;
  settingSources: readonly ["project"];
  prompt: string;
};

export type GrokPromptFn = (input: GrokPromptInput) => Promise<Pick<RunResult, "status" | "result" | "error">>;

async function defaultGrokPrompt(input: GrokPromptInput): Promise<RunResult> {
  return Agent.prompt(input.prompt, {
    ...(input.apiKey ? { apiKey: input.apiKey } : {}),
    model: input.params.length ? { id: input.modelId, params: input.params } : { id: input.modelId },
    local: { cwd: input.cwd, settingSources: ["project"] },
  });
}

let grokPrompt: GrokPromptFn = defaultGrokPrompt;

/** Tests inject a prompt function so the suite never calls the network. */
export function setGrokPromptForTests(fn: GrokPromptFn | null) {
  grokPrompt = fn ?? defaultGrokPrompt;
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

export async function runGrokTurn(
  turn: { kind: string; prompt: string; onLog: (line: string) => void },
  grokModel: string | null,
): Promise<string> {
  const apiKey = cursorApiKey();
  const modelId = grokModelId(grokModel);
  const params = grokModelParamsFromEnv();
  turn.onLog(`${turn.kind} model ${modelId}`);
  if (params.length) {
    turn.onLog(`${turn.kind} model params ${params.map((p) => `${p.id}=${p.value}`).join(" ")}`);
  }
  turn.onLog(`${turn.kind} thinking sdk-default`);
  const result = await grokPrompt({
    apiKey,
    modelId,
    params,
    cwd: repoRoot,
    settingSources: ["project"],
    prompt: turn.prompt,
  });
  return replyFrom(result);
}

export const grokRunner: AgentRunner = {
  async run(turn) {
    return runGrokTurn(turn, (await readWorkspace()).grok_model);
  },
};
