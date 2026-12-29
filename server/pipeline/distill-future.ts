/**
 * Expired future-sight rewrite and the day sentence that records the outcome.
 * The program applies happened, reschedule, drop, or renew.
 */

import type { AgentRunner } from "../agent/runner.ts";
import { runUntilParsed } from "../agent/until-format.ts";
import { isValidDayId } from "../chain/time.ts";
import {
  addCalendarDays,
  effectiveFutureSightKind,
  removeFutureSightAnchor,
  replaceFutureSightAnchor,
  type FutureSightListedAnchor,
} from "../future-sight/index.ts";
import { rewriteCreateMentions } from "../nodes/mentions.ts";
import { readChainFile, writeChainFile } from "./files.ts";
import { excerpt, joinPrompt, readPromptFile } from "./prompt.ts";
import { asRecord, parseJsonReply, requireString } from "./reply.ts";

export async function rewriteFutureSight(opts: {
  memoriesRoot: string;
  runner: AgentRunner;
  onLog: (line: string) => void;
  today: string;
  language: string;
  stamp: string;
  item: FutureSightListedAnchor;
  daysWritten: Set<string>;
}): Promise<void> {
  const kind = effectiveFutureSightKind(opts.item);
  const promptFile = await readPromptFile(".agents/skills/engram-distill/future-sight.md");
  const dayExcerpts: string[] = [];
  for (let day = opts.item.anchor_start; day <= opts.item.anchor_end; day = addCalendarDays(day, 1)) {
    const md = await readChainFile(opts.memoriesRoot, "day", day);
    if (md) dayExcerpts.push(excerpt(`day ${day}`, md));
    if (day === opts.item.anchor_end) break;
  }
  const todayMd = await readChainFile(opts.memoriesRoot, "day", opts.today);
  if (todayMd) dayExcerpts.push(excerpt(`day ${opts.today}`, todayMd));
  const prompt = joinPrompt([
    `Local today is ${opts.today}. memory_language is ${opts.language}. kind is ${kind}.`,
    promptFile,
    excerpt(
      `future-sight ${opts.item.id}`,
      JSON.stringify({
        id: opts.item.id,
        kind,
        anchor_start: opts.item.anchor_start,
        anchor_end: opts.item.anchor_end,
        content: opts.item.content,
      }),
    ),
    ...dayExcerpts,
  ]);
  opts.onLog(`distill future-sight ${opts.item.id}`);
  const reply = await runUntilParsed(opts.runner, { kind: "distill", prompt, onLog: opts.onLog }, (text) =>
    asRecord(parseJsonReply(text), "future-sight"),
  );
  const outcome = requireString(reply.outcome, "outcome");
  const sentence = requireString(reply.sentence, "sentence").trim();
  const allowed = kind === "dated" ? ["happened", "reschedule", "drop"] : ["renew", "drop"];
  if (!allowed.includes(outcome)) throw new Error(`future-sight outcome ${outcome} invalid for ${kind}`);

  if (outcome === "happened") {
    const day = requireString(reply.day, "day");
    if (!isValidDayId(day)) throw new Error(`invalid day id ${day}`);
    await writeFutureSightSentence(opts.memoriesRoot, day, sentence);
    opts.daysWritten.add(day);
    await removeFutureSightAnchor(opts.memoriesRoot, opts.item.id, opts.stamp);
    return;
  }
  if (outcome === "drop") {
    await writeFutureSightSentence(opts.memoriesRoot, opts.today, sentence);
    opts.daysWritten.add(opts.today);
    await removeFutureSightAnchor(opts.memoriesRoot, opts.item.id, opts.stamp);
    return;
  }
  const anchorEnd = requireString(reply.anchor_end, "anchor_end");
  if (!isValidDayId(anchorEnd) || anchorEnd < opts.today) {
    throw new Error(`future-sight anchor_end ${anchorEnd} is before today`);
  }
  await replaceFutureSightAnchor(
    opts.memoriesRoot,
    {
      id: opts.item.id,
      anchor_start: opts.item.anchor_start,
      anchor_end: anchorEnd,
      kind,
      content: sentence,
    },
    opts.stamp,
  );
}

async function writeFutureSightSentence(memoriesRoot: string, day: string, sentence: string): Promise<void> {
  const existing = await readChainFile(memoriesRoot, "day", day);
  const next = existing
    ? `${existing.replace(/\n?$/, "\n")}\n${sentence}\n`
    : `## ${sentence.slice(0, 8)}\n\n${sentence}\n`;
  await writeChainFile(memoriesRoot, "day", day, rewriteCreateMentions(next));
}
