/**
 * One model session: open, send one or more prompts, then close.
 * Implementations own model ids. Sessions pass no vault tools.
 */

export type AgentSessionKind =
  | "ingest"
  | "ask"
  | "distill"
  | "clarify-generate"
  | "node-merge";

export type AgentTurn = {
  kind: AgentSessionKind;
  prompt: string;
  onLog: (line: string) => void;
};

export type AgentSessionOpen = {
  kind: AgentSessionKind;
  onLog: (line: string) => void;
};

export type AgentSession = {
  send(prompt: string): Promise<string>;
  close(): Promise<void> | void;
};

export type AgentRunner = {
  open(opts: AgentSessionOpen): Promise<AgentSession>;
};

/** Test helper: one handler answers every send in a fresh session. */
export function handlerRunner(
  handler: (turn: AgentTurn) => string | Promise<string>,
): AgentRunner {
  return {
    async open(opts) {
      return {
        async send(prompt) {
          return handler({ kind: opts.kind, prompt, onLog: opts.onLog });
        },
        async close() {},
      };
    },
  };
}
