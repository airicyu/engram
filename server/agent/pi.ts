/**
 * Pi sessions with no tools, no skills, and no AGENTS context files.
 * The program pastes prompt markdown into the user prompt.
 */

import {
  createAgentSession,
  DefaultResourceLoader,
  getAgentDir,
  ModelRuntime,
  resolveCliModel,
  SessionManager,
  SettingsManager,
  type AgentSession as PiAgentSession,
} from "@earendil-works/pi-coding-agent";
import { readSetting, repoRoot } from "../config/paths.ts";
import { readWorkspace } from "../vault/index.ts";
import type { AgentRunner, AgentSession } from "./runner.ts";

const THINKING_LEVELS = ["off", "minimal", "low", "medium", "high", "xhigh", "max"] as const;
type ThinkingLevel = (typeof THINKING_LEVELS)[number];

export const PI_SESSION_FLAGS = {
  noTools: "all" as const,
  tools: [] as string[],
  noSkills: true,
  noContextFiles: true,
};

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

function lastAssistantText(s: PiAgentSession): string {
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
  onLog: (line: string) => void;
  label: string;
}): Promise<PiAgentSession> {
  const agentDir = getAgentDir();
  const loader = new DefaultResourceLoader({
    cwd: repoRoot,
    agentDir,
    noSkills: PI_SESSION_FLAGS.noSkills,
    noContextFiles: PI_SESSION_FLAGS.noContextFiles,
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
    noTools: PI_SESSION_FLAGS.noTools,
    tools: [...PI_SESSION_FLAGS.tools],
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
  async open(opts) {
    const session = await openPiSession({
      onLog: opts.onLog,
      label: opts.kind,
    });
    const wrapped: AgentSession = {
      async send(prompt) {
        await session.prompt(prompt);
        const text = lastAssistantText(session);
        opts.onLog(`${opts.kind} reply chars=${text.trim().length}`);
        return text;
      },
      close() {
        session.dispose();
      },
    };
    return wrapped;
  },
};
