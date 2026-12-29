/**
 * Ask: select chain, pending, and future-sight files, match at most one node, then one model call.
 * Several node hits return a short list and skip the model.
 */

import { join } from "node:path";
import type { AgentRunner } from "../agent/runner.ts";
import { runUntilParsed } from "../agent/until-format.ts";
import { addCalendarDays } from "../future-sight/index.ts";
import { dayToWeekId } from "../chain/time.ts";
import { readWorkspaceFrom, stampInTimezone } from "../vault/memories.ts";
import {
  listChainIds,
  listNodeIndex,
  readChainFile,
  readOptional,
  storeRootFromMemories,
} from "./files.ts";
import { excerpt, joinPrompt, readPromptFile } from "./prompt.ts";
import { fileIsOpen } from "./reply.ts";

export const ASK_DAY_WINDOW = 30;

export async function runAsk(opts: {
  memoriesRoot: string;
  runner: AgentRunner;
  onLog: (line: string) => void;
  question: string;
}): Promise<string> {
  const q = opts.question.trim();
  if (!q) throw new Error("missing_q");
  const ws = await readWorkspaceFrom(storeRootFromMemories(opts.memoriesRoot));
  const today = stampInTimezone(ws.timezone).ts.slice(0, 10);
  const hits = matchNodes(q, await listNodeIndex(opts.memoriesRoot));
  if (hits.length > 1) {
    const ids = hits.map((h) => h.id).join("、");
    if (ws.memory_language === "zh-Hant") return `問題對上多個節點：${ids}`;
    if (ws.memory_language === "zh-Hans") return `问题对上多个节点：${ids}`;
    return `The question matches more than one node: ${hits.map((h) => h.id).join(", ")}`;
  }

  const excerpts: string[] = [];
  const pending = (await readOptional(join(opts.memoriesRoot, "pool", "pending.jsonl"))) ?? "";
  excerpts.push(excerpt("pending.jsonl", pending));
  excerpts.push(excerpt("upcoming.md", (await readOptional(join(opts.memoriesRoot, "future-sight", "upcoming.md"))) ?? ""));
  excerpts.push(excerpt("longTerm.md", (await readOptional(join(opts.memoriesRoot, "future-sight", "longTerm.md"))) ?? ""));

  for (let i = ASK_DAY_WINDOW - 1; i >= 0; i--) {
    const day = addCalendarDays(today, -i);
    const md = await readChainFile(opts.memoriesRoot, "day", day);
    if (md) excerpts.push(excerpt(`day ${day}`, md));
  }
  const weekId = dayToWeekId(today);
  const week = await readChainFile(opts.memoriesRoot, "week", weekId);
  if (week) excerpts.push(excerpt(`week ${weekId}`, week));
  const months = await listChainIds(opts.memoriesRoot, "month");
  const latestMonth = months[months.length - 1];
  if (latestMonth) {
    const md = await readChainFile(opts.memoriesRoot, "month", latestMonth);
    if (md) excerpts.push(excerpt(`month ${latestMonth}`, md));
  }
  const years = await listChainIds(opts.memoriesRoot, "year");
  const latestYear = years[years.length - 1];
  if (latestYear) {
    const md = await readChainFile(opts.memoriesRoot, "year", latestYear);
    if (md) excerpts.push(excerpt(`year ${latestYear}`, md));
  }
  if (hits.length === 1) excerpts.push(excerpt(`node ${hits[0]!.id}`, hits[0]!.markdown));

  const promptFile = await readPromptFile(".agents/skills/engram-ask/prompt.md");
  const prompt = joinPrompt([
    `Local today is ${today}. memory_language is ${ws.memory_language}.`,
    promptFile,
    excerpt("question", q),
    ...excerpts,
  ]);
  opts.onLog("ask");
  const text = await runUntilParsed(opts.runner, { kind: "ask", prompt, onLog: opts.onLog }, (reply) => {
    const trimmed = reply.trim();
    if (!trimmed) throw new Error("empty ask reply");
    return trimmed;
  });
  return prependOpenWeekNotice(text, week, ws.memory_language);
}

function openWeekSentence(language: string): string {
  if (language === "zh-Hant") return "本週週記是本週至今的短稿，不是已收成的週記。";
  if (language === "zh-Hans") return "本周周记是本周至今的短稿，不是已收成的周记。";
  return "This week's note is a draft through today, not a finished week.";
}

function prependOpenWeekNotice(text: string, week: string | null, language: string): string {
  if (!week || !fileIsOpen(week)) return text;
  const sentence = openWeekSentence(language);
  if (text.includes(sentence)) return text;
  return `${sentence}\n\n${text}`;
}

export function matchNodes(
  question: string,
  nodes: Array<{ id: string; title: string; aliases: string[]; markdown: string }>,
): Array<{ id: string; title: string; aliases: string[]; markdown: string }> {
  return nodes.filter((node) => nodeMatches(question, node));
}

function nodeMatches(
  question: string,
  node: { id: string; title: string; aliases: string[] },
): boolean {
  if (question.includes(`nodes/${node.id}/${node.id}`)) return true;
  if (idSubstring(question, node.id)) return true;
  const hay = question.toLowerCase();
  if (node.title.trim().length >= 2 && hay.includes(node.title.trim().toLowerCase())) return true;
  return node.aliases.some((alias) => alias.trim().length >= 2 && hay.includes(alias.trim().toLowerCase()));
}

function idSubstring(question: string, id: string): boolean {
  let from = 0;
  while (from <= question.length - id.length) {
    const at = question.indexOf(id, from);
    if (at < 0) return false;
    const before = at === 0 ? "" : question[at - 1]!;
    const after = at + id.length >= question.length ? "" : question[at + id.length]!;
    if (!isIdChar(before) && !isIdChar(after)) return true;
    from = at + 1;
  }
  return false;
}

function isIdChar(ch: string): boolean {
  if (!ch) return false;
  return /[\p{L}\p{N}._-]/u.test(ch);
}
