/**
 * Pool day write for one local date.
 * The program writes the assigned day path. The model returns the day markdown.
 */

import type { AgentRunner } from "../agent/runner.ts";
import { rewriteCreateMentions } from "../nodes/mentions.ts";
import { extractAttachEmbeds } from "../vault/memories.ts";
import type { PoolEvent } from "./gate.ts";
import { readChainFile, writeChainFile } from "./files.ts";
import { CHAIN_REPLY_RULE, excerpt, joinPrompt, readPromptFile } from "./prompt.ts";
import { runUntilParsed } from "../agent/until-format.ts";
import { parseChainMarkdown } from "./reply.ts";

export function appendMissingDayEmbeds(markdown: string, events: PoolEvent[]): string {
  const seen = new Set<string>();
  let next = markdown;
  for (const event of events) {
    for (const path of extractAttachEmbeds(String(event.raw ?? ""))) {
      const embed = `![[${path}]]`;
      if (seen.has(embed)) continue;
      seen.add(embed);
      if (!next.includes(embed)) next = `${next.replace(/\n?$/, "\n")}\n${embed}\n`;
    }
  }
  return next;
}

export async function writePoolDay(opts: {
  memoriesRoot: string;
  runner: AgentRunner;
  onLog: (line: string) => void;
  today: string;
  language: string;
  day: string;
  events: PoolEvent[];
}): Promise<void> {
  const dayPrompt = await readPromptFile(".agents/skills/engram-distill/day.md");
  const prose = await readPromptFile(".agents/skills/engram-distill/chain-prose.md");
  const existing = (await readChainFile(opts.memoriesRoot, "day", opts.day)) ?? "";
  const prompt = joinPrompt([
    `Local today is ${opts.today}. memory_language is ${opts.language}. Write day ${opts.day}.`,
    dayPrompt,
    prose,
    excerpt(`existing day ${opts.day}`, existing),
    excerpt("pool events", opts.events.map((e) => JSON.stringify(e)).join("\n")),
    CHAIN_REPLY_RULE,
  ]);
  opts.onLog(`distill day ${opts.day}`);
  const markdown = appendMissingDayEmbeds(
    rewriteCreateMentions(
      await runUntilParsed(opts.runner, { kind: "distill", prompt, onLog: opts.onLog }, parseChainMarkdown),
    ),
    opts.events,
  );
  await writeChainFile(opts.memoriesRoot, "day", opts.day, markdown);
}
