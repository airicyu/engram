/**
 * Picks the Pi or Grok runner from ENGRAM_AGENT.
 * An unknown value throws before either SDK session starts.
 */

import { readSetting } from "../config/paths.ts";
import { withAgentDebug } from "./debug.ts";
import { grokRunner } from "./grok.ts";
import { piRunner } from "./pi.ts";
import type { AgentRunner } from "./runner.ts";

/** Unset or blank is pi. Any other raw string is returned unchanged. */
export function agentSetting(): string {
  return readSetting("ENGRAM_AGENT")?.trim() || "pi";
}

export function selectAgent(): AgentRunner {
  const agent = agentSetting();
  if (agent === "pi") return withAgentDebug(piRunner);
  if (agent === "grok") return withAgentDebug(grokRunner);
  throw new Error(`ENGRAM_AGENT ${agent}: expected pi or grok`);
}
