/**
 * Week, month, and year writes from the required chain set.
 * The program lists sources and sets or strips the open flag.
 */

import type { AgentRunner } from "../agent/runner.ts";
import { runUntilParsed } from "../agent/until-format.ts";
import { weekDateRange } from "../chain/time.ts";
import { addCalendarDays } from "../future-sight/index.ts";
import { listChainIds, listExistingDayIds, readChainFile, writeChainFile } from "./files.ts";
import { weekEnded, type RequiredChain } from "./gate.ts";
import { CHAIN_REPLY_RULE, excerpt, joinPrompt, readPromptFile } from "./prompt.ts";
import { fileIsOpen, parseChainMarkdown, stripOpenFlag, withOpenFlag } from "./reply.ts";

export async function writeRollups(opts: {
  memoriesRoot: string;
  runner: AgentRunner;
  onLog: (line: string) => void;
  today: string;
  language: string;
  required: RequiredChain;
}): Promise<void> {
  const rollup = await readPromptFile(".agents/skills/engram-distill/rollup.md");
  const prose = await readPromptFile(".agents/skills/engram-distill/chain-prose.md");
  for (const week of opts.required.weeks) {
    const sources = await weekSources(opts.memoriesRoot, week);
    await writeOneRollup(opts, "week", week, sources, rollup, prose, opts.required.currentWeek === week);
  }
  for (const month of opts.required.months) {
    const sources = await monthSources(opts.memoriesRoot, month, opts.today);
    await writeOneRollup(opts, "month", month, sources, rollup, prose, false);
  }
  for (const year of opts.required.years) {
    const sources = await yearSources(opts.memoriesRoot, year, opts.today);
    await writeOneRollup(opts, "year", year, sources, rollup, prose, false);
  }
}

async function writeOneRollup(
  opts: {
    memoriesRoot: string;
    runner: AgentRunner;
    onLog: (line: string) => void;
    today: string;
    language: string;
  },
  level: "week" | "month" | "year",
  id: string,
  sources: string[],
  rollup: string,
  prose: string,
  open: boolean,
): Promise<void> {
  const existing = (await readChainFile(opts.memoriesRoot, level, id)) ?? "";
  const prompt = joinPrompt([
    `Local today is ${opts.today}. memory_language is ${opts.language}. Write ${level} ${id}.`,
    rollup,
    prose,
    excerpt(`existing ${level} ${id}`, existing),
    ...sources,
    CHAIN_REPLY_RULE,
  ]);
  opts.onLog(`distill ${level} ${id}`);
  let markdown = await runUntilParsed(
    opts.runner,
    { kind: "distill", prompt, onLog: opts.onLog },
    parseChainMarkdown,
  );
  markdown = open ? withOpenFlag(markdown) : stripOpenFlag(markdown);
  await writeChainFile(opts.memoriesRoot, level, id, markdown);
}

async function weekSources(memoriesRoot: string, weekId: string): Promise<string[]> {
  const { start, end } = weekDateRange(weekId);
  const out: string[] = [];
  for (let day = start; day <= end; day = addCalendarDays(day, 1)) {
    const md = await readChainFile(memoriesRoot, "day", day);
    if (md) out.push(excerpt(`day ${day}`, md));
    if (day === end) break;
  }
  return out;
}

async function monthSources(memoriesRoot: string, monthId: string, today: string): Promise<string[]> {
  const weeks = await listChainIds(memoriesRoot, "week");
  const out: string[] = [];
  const covered = new Set<string>();
  for (const weekId of weeks) {
    const range = weekDateRange(weekId);
    if (range.end < `${monthId}-01` || range.start > `${monthId}-31`) continue;
    if (!weekEnded(weekId, today)) continue;
    const md = await readChainFile(memoriesRoot, "week", weekId);
    if (!md || fileIsOpen(md)) continue;
    out.push(excerpt(`week ${weekId}`, md));
    for (let day = range.start; day <= range.end; day = addCalendarDays(day, 1)) {
      if (day.startsWith(monthId)) covered.add(day);
      if (day === range.end) break;
    }
  }
  const days = await listExistingDayIds(memoriesRoot);
  for (const day of days) {
    if (!day.startsWith(monthId) || covered.has(day)) continue;
    const md = await readChainFile(memoriesRoot, "day", day);
    if (md) out.push(excerpt(`day ${day}`, md));
  }
  return out;
}

async function yearSources(memoriesRoot: string, yearId: string, today: string): Promise<string[]> {
  const months = (await listChainIds(memoriesRoot, "month")).filter((id) => id.startsWith(`${yearId}-`));
  if (months.length > 0) {
    const out: string[] = [];
    for (const month of months) {
      const md = await readChainFile(memoriesRoot, "month", month);
      if (md) out.push(excerpt(`month ${month}`, md));
    }
    return out;
  }
  const weeks = await listChainIds(memoriesRoot, "week");
  const out: string[] = [];
  for (const weekId of weeks) {
    if (!weekEnded(weekId, today)) continue;
    const range = weekDateRange(weekId);
    if (!range.start.startsWith(yearId) && !range.end.startsWith(yearId)) continue;
    const md = await readChainFile(memoriesRoot, "week", weekId);
    if (md && !fileIsOpen(md)) out.push(excerpt(`week ${weekId}`, md));
  }
  if (out.length > 0) return out;
  for (const day of await listExistingDayIds(memoriesRoot)) {
    if (!day.startsWith(yearId)) continue;
    const md = await readChainFile(memoriesRoot, "day", day);
    if (md) out.push(excerpt(`day ${day}`, md));
  }
  return out;
}
