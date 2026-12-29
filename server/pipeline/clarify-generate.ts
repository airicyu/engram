/**
 * Session B: one model call returns 0–5 clarify questions. The program writes asking files.
 */

import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { AgentRunner } from "../agent/runner.ts";
import { runUntilParsed } from "../agent/until-format.ts";
import { randomEventSuffix, readWorkspaceFrom, stampInTimezone } from "../vault/memories.ts";
import { listMarkdownIds, readChainFile, readNodeFile, readOptional, storeRootFromMemories, writeText } from "./files.ts";
import { excerpt, joinPrompt, readPromptFile } from "./prompt.ts";
import { asRecord, parseJsonReply } from "./reply.ts";

export const CLARIFY_GENERATE_MAX = 5;

export async function runClarifyGenerate(opts: {
  memoriesRoot: string;
  runner: AgentRunner;
  onLog: (line: string) => void;
  daysWritten: string[];
  nodesWritten: string[];
}): Promise<{ text: string; skipReason?: string }> {
  const ws = await readWorkspaceFrom(storeRootFromMemories(opts.memoriesRoot));
  const stamp = stampInTimezone(ws.timezone);
  const promptFile = await readPromptFile(".agents/skills/engram-clarify-generate/prompt.md");
  const dayExcerpts: string[] = [];
  for (const day of opts.daysWritten) {
    const md = await readChainFile(opts.memoriesRoot, "day", day);
    if (md) dayExcerpts.push(excerpt(`day ${day}`, md));
  }
  const nodeExcerpts: string[] = [];
  for (const id of opts.nodesWritten) {
    const md = await readNodeFile(opts.memoriesRoot, id);
    if (md) nodeExcerpts.push(excerpt(`node ${id}`, md));
  }
  const asking = await clarifyExcerpts(opts.memoriesRoot, "asking");
  const pending = await clarifyExcerpts(opts.memoriesRoot, "pending");
  const prompt = joinPrompt([
    `Local today is ${stamp.ts.slice(0, 10)}. memory_language is ${ws.memory_language}.`,
    promptFile,
    ...dayExcerpts,
    ...nodeExcerpts,
    ...asking,
    ...pending,
  ]);
  opts.onLog("clarify-generate");
  const reply = await runUntilParsed(
    opts.runner,
    { kind: "clarify-generate", prompt, onLog: opts.onLog },
    (text) => asRecord(parseJsonReply(text), "clarify-generate"),
  );
  if (!Array.isArray(reply.questions)) throw new Error("questions missing");
  const questions = reply.questions.map((q, i) => {
    if (typeof q !== "string" || !q.trim()) throw new Error(`question ${i} missing`);
    return q.trim();
  });
  if (questions.length > CLARIFY_GENERATE_MAX) {
    throw new Error(`clarify-generate created ${questions.length} asking files; max is ${CLARIFY_GENERATE_MAX}`);
  }
  if (questions.length === 0) {
    const skip = typeof reply.skip_reason === "string" ? reply.skip_reason.trim() : "";
    if (!skip) throw new Error("clarify-generate wrote no questions and no skip reason");
    return { text: skip, skipReason: skip };
  }
  const kept = dropDuplicateQuestions(questions, await existingQuestionTexts(opts.memoriesRoot));
  if (kept.length === 0) {
    const skip = "duplicate questions already asking or pending";
    return { text: skip, skipReason: skip };
  }
  await mkdir(join(opts.memoriesRoot, "clarify", "asking"), { recursive: true });
  const used = new Set([
    ...(await listMarkdownIds(join(opts.memoriesRoot, "clarify", "asking"))),
    ...(await listMarkdownIds(join(opts.memoriesRoot, "clarify", "pending"))),
    ...(await listMarkdownIds(join(opts.memoriesRoot, "clarify", "history"))),
  ]);
  const ids: string[] = [];
  for (const question of kept) {
    let id = `cla_${stamp.ymd}_${randomEventSuffix()}`;
    for (let i = 0; i < 16 && used.has(id); i++) id = `cla_${stamp.ymd}_${randomEventSuffix()}`;
    used.add(id);
    const body = `---\nid: ${id}\nts: ${stamp.ts}\n---\n\n${question}\n`;
    await writeText(join(opts.memoriesRoot, "clarify", "asking", `${id}.md`), body);
    ids.push(id);
  }
  return { text: `asking ${ids.join(",")}` };
}

export function questionTextFromClarifyMarkdown(markdown: string, bucket: "asking" | "pending"): string {
  const fence = markdown.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?([\s\S]*)$/);
  let body = fence ? (fence[1] ?? "") : markdown;
  if (bucket === "pending") {
    const answer = body.search(/^## Answer\s*$/m);
    if (answer >= 0) body = body.slice(0, answer);
  }
  return body.trim();
}

export function dropDuplicateQuestions(questions: string[], existing: Iterable<string>): string[] {
  const seen = new Set([...existing].map((text) => text.trim()).filter(Boolean));
  const kept: string[] = [];
  for (const question of questions) {
    const trim = question.trim();
    if (!trim || seen.has(trim)) continue;
    seen.add(trim);
    kept.push(trim);
  }
  return kept;
}

async function existingQuestionTexts(memoriesRoot: string): Promise<string[]> {
  const out: string[] = [];
  for (const bucket of ["asking", "pending"] as const) {
    const ids = await listMarkdownIds(join(memoriesRoot, "clarify", bucket));
    for (const id of ids) {
      const md = await readOptional(join(memoriesRoot, "clarify", bucket, `${id}.md`));
      if (!md) continue;
      const text = questionTextFromClarifyMarkdown(md, bucket);
      if (text) out.push(text);
    }
  }
  return out;
}

async function clarifyExcerpts(memoriesRoot: string, bucket: "asking" | "pending"): Promise<string[]> {
  const ids = await listMarkdownIds(join(memoriesRoot, "clarify", bucket));
  const out: string[] = [];
  for (const id of ids) {
    const md = await readOptional(join(memoriesRoot, "clarify", bucket, `${id}.md`));
    if (md) out.push(excerpt(`${bucket} ${id}`, md));
  }
  return out;
}
