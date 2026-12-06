/**
 * One server skill session: a kind, one prompt, and the assistant text.
 * Implementations own model ids and tools. This file does not.
 */

export type AgentSessionKind = "ingest" | "ask" | "distill" | "clarify-generate";

export type AgentTurn = {
  kind: AgentSessionKind;
  prompt: string;
  onLog: (line: string) => void;
};

export type AgentRunner = {
  run(turn: AgentTurn): Promise<string>;
};
