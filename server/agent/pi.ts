/**
 * Pi coding-agent sessions for one Engram skill turn.
 * Tool names and pi_model stay in this file.
 */

import {
  createAgentSession,
  DefaultResourceLoader,
  getAgentDir,
  ModelRuntime,
  resolveCliModel,
  SessionManager,
  SettingsManager,
  type AgentSession,
} from "@earendil-works/pi-coding-agent";
import { readSetting, repoRoot } from "../config/paths.ts";
import { readWorkspace } from "../vault/index.ts";
import type { AgentRunner, AgentSessionKind } from "./runner.ts";

const THINKING_LEVELS = ["off", "minimal", "low", "medium", "high", "xhigh", "max"] as const;
type ThinkingLevel = (typeof THINKING_LEVELS)[number];

/**
 * A blank env keeps the level from the model string, or `high`.
 * A set value replaces both. An unknown value throws.
 */
export function choosePiThinking(fromEnv: string | undefined, resolved?: string): ThinkingLevel {
  const raw = fromEnv?.trim() ?? "";
  if (!raw) return resolved === undefined || !isThinkingLevel(resolved) ? "high" : resolved;
  if (!isThinkingLevel(raw)) {
    throw new Error(
      `ENGRAM_PI_THINKING ${raw}: expected ${THINKING_LEVELS.join(", ")}`,
    );
  }
  return raw;
}

function isThinkingLevel(value: string): value is ThinkingLevel {
  return (THINKING_LEVELS as readonly string[]).includes(value);
}

const WRITE_TOOLS = ["read", "grep", "find", "ls", "edit", "write"] as const;
/** Distill must delete clarify/pending after copying into history. write/edit cannot remove a file. */
const DISTILL_TOOLS = [...WRITE_TOOLS, "bash"] as const;
const READ_TOOLS = ["read", "grep", "find", "ls"] as const;

export function toolsFor(kind: AgentSessionKind): readonly string[] {
  if (kind === "ask") return READ_TOOLS;
  if (kind === "distill") return DISTILL_TOOLS;
  return WRITE_TOOLS;
}

function lastAssistantText(s: AgentSession): string {
  const msgs = s.messages;
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i];
    if (!m || m.role !== "assistant") continue;
    const parts = m.content;
    if (!Array.isArray(parts)) continue;
    const text = parts
      .filter((c): c is { type: "text"; text: string } => c.type === "text")
      .map((c) => c.text)
      .join("");
    if (text.trim()) return text;
  }
  const err = s.agent.state.errorMessage;
  throw new Error(err ? `pi error: ${err}` : "pi empty assistant text");
}

async function openPiSession(opts: {
  tools: readonly string[];
  onLog: (line: string) => void;
  label: string;
}): Promise<AgentSession> {
  const agentDir = getAgentDir();
  const loader = new DefaultResourceLoader({
    cwd: repoRoot,
    agentDir,
  });
  await loader.reload();

  const modelRuntime = await ModelRuntime.create();
  const { pi_model } = await readWorkspace();
  const explicit = pi_model
    ? resolveCliModel({
        cliModel: pi_model,
        modelRuntime,
      })
    : null;
  if (explicit?.error) throw new Error(`pi_model ${pi_model}: ${explicit.error}`);
  if (pi_model && !explicit?.model) throw new Error(`pi_model ${pi_model}: unresolved`);
  if (explicit?.model) {
    opts.onLog(`${opts.label} model ${explicit.model.provider}/${explicit.model.id}`);
    if (explicit.warning) opts.onLog(`${opts.label} model warning: ${explicit.warning}`);
  } else {
    opts.onLog(`${opts.label} model pi default`);
  }

  const settingsManager = explicit
    ? SettingsManager.inMemory({
        retry: { enabled: true, maxRetries: 2 },
      })
    : SettingsManager.create(repoRoot, agentDir);
  if (!explicit) {
    settingsManager.applyOverrides({ retry: { enabled: true, maxRetries: 2 } });
  }

  const thinkingLevel = choosePiThinking(readSetting("ENGRAM_PI_THINKING"), explicit?.thinkingLevel);
  opts.onLog(`${opts.label} thinking ${thinkingLevel}`);

  const { session, modelFallbackMessage } = await createAgentSession({
    cwd: repoRoot,
    agentDir,
    tools: [...opts.tools],
    ...(explicit?.model ? { model: explicit.model } : {}),
    thinkingLevel,
    modelRuntime,
    resourceLoader: loader,
    sessionManager: SessionManager.inMemory(),
    settingsManager,
  });
  if (!explicit && session.model) {
    opts.onLog(`${opts.label} model ${session.model.provider}/${session.model.id}`);
  }
  if (modelFallbackMessage) opts.onLog(`${opts.label} model fallback: ${modelFallbackMessage}`);

  session.subscribe((event) => {
    if (event.type === "agent_start") opts.onLog(`${opts.label} pi generating`);
    if (event.type === "agent_end") opts.onLog(`${opts.label} pi done`);
    if (event.type === "auto_retry_start") {
      opts.onLog(
        `${opts.label} retry ${event.attempt}/${event.maxAttempts}: ${event.errorMessage.slice(0, 160)}`,
      );
    }
  });
  return session;
}

export const piRunner: AgentRunner = {
  async run(turn) {
    const session = await openPiSession({
      tools: toolsFor(turn.kind),
      onLog: turn.onLog,
      label: turn.kind,
    });
    try {
      await session.prompt(turn.prompt);
      return lastAssistantText(session);
    } finally {
      session.dispose();
    }
  },
};
