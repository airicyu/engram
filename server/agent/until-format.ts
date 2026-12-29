/**
 * Keep one model session open. When a reply fails the format check, send the
 * error back and wait for another reply. Repeat until the check passes.
 */

import type { AgentRunner, AgentTurn } from "./runner.ts";

export function formatFixPrompt(error: string): string {
  return [
    "Your previous reply did not match the required format.",
    error,
    "Return only the required output. Do not write a preamble or process narration.",
  ].join("\n");
}

export async function runUntilParsed<T>(
  runner: AgentRunner,
  turn: AgentTurn,
  parse: (text: string) => T,
): Promise<T> {
  const session = await runner.open({ kind: turn.kind, onLog: turn.onLog });
  try {
    let prompt = turn.prompt;
    for (;;) {
      const reply = await session.send(prompt);
      try {
        return parse(reply);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        turn.onLog(`${turn.kind} reply format rejected`);
        prompt = formatFixPrompt(message);
      }
    }
  } finally {
    await session.close();
  }
}
