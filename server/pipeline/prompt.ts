/**
 * Load prompt markdown from .agents/skills and join labeled excerpts.
 */

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { repoRoot } from "../config/paths.ts";

const ALLOWED_PROMPTS = new Set([
  ".agents/skills/engram-distill/chain-prose.md",
  ".agents/skills/engram-distill/nodes.md",
  ".agents/skills/engram-distill/clarify.md",
  ".agents/skills/engram-distill/assign.md",
  ".agents/skills/engram-distill/day.md",
  ".agents/skills/engram-distill/rollup.md",
  ".agents/skills/engram-distill/future-sight.md",
  ".agents/skills/engram-clarify-generate/prompt.md",
  ".agents/skills/engram-ask/prompt.md",
  ".agents/skills/engram-ingest/prompt.md",
  ".agents/skills/engram-node/merge.md",
]);

export async function readPromptFile(rel: string): Promise<string> {
  if (!ALLOWED_PROMPTS.has(rel)) throw new Error(`prompt file not allowed: ${rel}`);
  return readFile(join(repoRoot, rel), "utf8");
}

export function joinPrompt(parts: Array<string | undefined | null>): string {
  return parts.filter((p): p is string => Boolean(p && p.trim())).join("\n\n");
}

export function excerpt(label: string, body: string): string {
  return `## ${label}\n\n${body.trim() || "(empty)"}`;
}

/** Last line of a day, week, month, or year prompt. */
export const CHAIN_REPLY_RULE =
  "Return only the chain markdown. The first non-empty line after optional YAML frontmatter must be a ## topic heading. Do not write a preamble or process narration.";
