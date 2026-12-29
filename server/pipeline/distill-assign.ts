/**
 * Assign each pool event to the calendar day or days the content belongs to.
 * The model names the days. The program validates ids and groups events.
 */

import type { AgentRunner } from "../agent/runner.ts";
import { runUntilParsed } from "../agent/until-format.ts";
import { isValidDayId } from "../chain/time.ts";
import type { PoolEvent } from "./gate.ts";
import { excerpt, joinPrompt, readPromptFile } from "./prompt.ts";
import { asRecord, parseJsonReply } from "./reply.ts";

export type DayAssignment = {
  id: string;
  days: string[];
};

export function parseDayAssignReply(text: string, eventIds: string[]): DayAssignment[] {
  const rec = asRecord(parseJsonReply(text), "day assign");
  if (!Array.isArray(rec.events)) throw new Error("day assign events missing");
  const expected = new Set(eventIds);
  if (expected.size !== eventIds.length) throw new Error("day assign batch has duplicate event ids");
  const seen = new Set<string>();
  const out: DayAssignment[] = [];
  for (const item of rec.events) {
    const row = asRecord(item, "day assign event");
    if (typeof row.id !== "string" || !row.id.trim()) throw new Error("day assign event id missing");
    const id = row.id.trim();
    if (!expected.has(id)) throw new Error(`day assign unknown event ${id}`);
    if (seen.has(id)) throw new Error(`day assign duplicate event ${id}`);
    seen.add(id);
    if (!Array.isArray(row.days) || row.days.length === 0) throw new Error(`day assign days missing ${id}`);
    const days: string[] = [];
    for (const day of row.days) {
      if (typeof day !== "string" || !isValidDayId(day)) throw new Error(`day assign invalid day ${id}`);
      if (!days.includes(day)) days.push(day);
    }
    out.push({ id, days: days.sort() });
  }
  for (const id of eventIds) {
    if (!seen.has(id)) throw new Error(`day assign missing event ${id}`);
  }
  return out;
}

export function daysFromAssignments(assignments: DayAssignment[]): string[] {
  const ids = new Set<string>();
  for (const row of assignments) {
    for (const day of row.days) ids.add(day);
  }
  return [...ids].sort();
}

export function eventsForDay(
  events: PoolEvent[],
  assignments: DayAssignment[],
  day: string,
): PoolEvent[] {
  const byId = new Map(assignments.map((row) => [row.id, row.days]));
  return events.filter((event) => {
    const id = typeof event.id === "string" ? event.id : "";
    return (byId.get(id) ?? []).includes(day);
  });
}

export function assignmentDaysByEventId(assignments: DayAssignment[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const row of assignments) out[row.id] = row.days;
  return out;
}

export async function assignPoolDays(opts: {
  runner: AgentRunner;
  onLog: (line: string) => void;
  today: string;
  language: string;
  timeZone: string;
  events: PoolEvent[];
}): Promise<DayAssignment[]> {
  const eventIds: string[] = [];
  for (const event of opts.events) {
    if (typeof event.id !== "string" || !event.id.trim()) throw new Error("pool event missing id");
    eventIds.push(event.id);
  }
  const promptFile = await readPromptFile(".agents/skills/engram-distill/assign.md");
  const prompt = joinPrompt([
    `Local today is ${opts.today}. memory_language is ${opts.language}. timezone is ${opts.timeZone}.`,
    promptFile,
    excerpt("pool events", opts.events.map((event) => JSON.stringify(event)).join("\n")),
    "Return only the required JSON. Do not write a preamble or process narration.",
  ]);
  opts.onLog("distill day assign");
  return runUntilParsed(
    opts.runner,
    { kind: "distill", prompt, onLog: opts.onLog },
    (text) => parseDayAssignReply(text, eventIds),
  );
}
