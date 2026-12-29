/**
 * Optional agent conversation log. Off unless ENGRAM_DEBUG is on.
 * Writes one JSON object per send to the store jobs directory, not the vault.
 */

import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { readSetting, resolveStoreDir } from "../config/paths.ts";
import type { AgentRunner, AgentSession, AgentSessionOpen } from "./runner.ts";

const ON = new Set(["1", "true", "yes", "on"]);

export function debugEnabled(): boolean {
  return ON.has((readSetting("ENGRAM_DEBUG") ?? "").trim().toLowerCase());
}

export function debugLogPath(): string {
  return join(resolveStoreDir(), "jobs", "debug.log");
}

export async function appendAgentDebug(entry: {
  kind: string;
  prompt: string;
  reply?: string;
  error?: string;
}): Promise<void> {
  const path = debugLogPath();
  await mkdir(join(resolveStoreDir(), "jobs"), { recursive: true });
  const row: Record<string, string> = {
    ts: new Date().toISOString(),
    kind: entry.kind,
    prompt: entry.prompt,
  };
  if (entry.reply !== undefined) row.reply = entry.reply;
  else row.error = entry.error ?? "";
  await appendFile(path, `${JSON.stringify(row)}\n`, "utf8");
}

export function withAgentDebug(runner: AgentRunner): AgentRunner {
  return {
    async open(opts: AgentSessionOpen) {
      const session = await runner.open(opts);
      if (!debugEnabled()) return session;
      const wrapped: AgentSession = {
        async send(prompt) {
          try {
            const reply = await session.send(prompt);
            try {
              await appendAgentDebug({ kind: opts.kind, prompt, reply });
              opts.onLog(`${opts.kind} debug wrote jobs/debug.log`);
            } catch (err) {
              const message = err instanceof Error ? err.message : String(err);
              opts.onLog(`${opts.kind} debug write failed: ${message}`);
            }
            return reply;
          } catch (err) {
            const message = err instanceof Error ? err.message : String(err);
            try {
              await appendAgentDebug({ kind: opts.kind, prompt, error: message });
              opts.onLog(`${opts.kind} debug wrote jobs/debug.log`);
            } catch (writeErr) {
              const writeMessage = writeErr instanceof Error ? writeErr.message : String(writeErr);
              opts.onLog(`${opts.kind} debug write failed: ${writeMessage}`);
            }
            throw err;
          }
        },
        close() {
          return session.close();
        },
      };
      return wrapped;
    },
  };
}
