/**
 * Clarify absorb and dismiss for one pending file.
 * The program writes history and any day or node files the model names.
 */

import { mkdir, unlink } from "node:fs/promises";
import { join } from "node:path";
import type { AgentRunner } from "../agent/runner.ts";
import { runUntilParsed } from "../agent/until-format.ts";
import { isValidDayId } from "../chain/time.ts";
import { rewriteCreateMentions, sanitizeMentionId } from "../nodes/mentions.ts";
import {
  listExistingDayIds,
  listNodeIndex,
  mentionsNode,
  readChainFile,
  writeChainFile,
  writeNodeFile,
  writeText,
} from "./files.ts";
import { excerpt, joinPrompt, readPromptFile } from "./prompt.ts";
import { asRecord, parseChainMarkdown, parseJsonReply, parseNodeMarkdown, requireString } from "./reply.ts";

export async function absorbClarify(opts: {
  memoriesRoot: string;
  runner: AgentRunner;
  onLog: (line: string) => void;
  today: string;
  language: string;
  stamp: string;
  file: { id: string; markdown: string };
  daysWritten: Set<string>;
  nodesWritten: Set<string>;
}): Promise<void> {
  const promptFile = await readPromptFile(".agents/skills/engram-distill/clarify.md");
  const dayIds = new Set(datesInText(opts.file.markdown));
  const existing = await listExistingDayIds(opts.memoriesRoot);
  for (const id of existing.slice(-7)) dayIds.add(id);
  const dayExcerpts: string[] = [];
  for (const id of [...dayIds].sort()) {
    const md = await readChainFile(opts.memoriesRoot, "day", id);
    if (md) dayExcerpts.push(excerpt(`day ${id}`, md));
  }
  const nodes = await listNodeIndex(opts.memoriesRoot);
  const nodeExcerpts: string[] = [];
  for (const node of nodes) {
    if (mentionsNode(opts.file.markdown, node)) nodeExcerpts.push(excerpt(`node ${node.id}`, node.markdown));
  }
  const prompt = joinPrompt([
    `Local today is ${opts.today}. memory_language is ${opts.language}.`,
    promptFile,
    excerpt(`clarify ${opts.file.id}`, opts.file.markdown),
    ...dayExcerpts,
    ...nodeExcerpts,
  ]);
  opts.onLog(`distill clarify ${opts.file.id}`);
  const reply = await runUntilParsed(opts.runner, { kind: "distill", prompt, onLog: opts.onLog }, (text) =>
    asRecord(parseJsonReply(text), "clarify"),
  );
  const decision = requireString(reply.decision, "decision");
  if (decision === "dismiss") {
    const writes = Array.isArray(reply.writes) ? reply.writes : [];
    if (writes.length > 0) throw new Error("dismiss reply must not include writes");
    const reason = requireString(reply.dismissed_because, "dismissed_because").trim();
    await finishClarify(opts.memoriesRoot, opts.file, { dismissed_because: reason });
    return;
  }
  if (decision !== "absorb") throw new Error("clarify decision must be absorb or dismiss");
  const writes = Array.isArray(reply.writes) ? reply.writes : [];
  for (const item of writes) {
    const write = asRecord(item, "write");
    const kind = requireString(write.kind, "write.kind");
    const id = requireString(write.id, "write.id");
    const markdown = requireString(write.markdown, "write.markdown");
    if (kind === "day") {
      if (!isValidDayId(id)) throw new Error(`invalid day id ${id}`);
      await writeChainFile(opts.memoriesRoot, "day", id, rewriteCreateMentions(parseChainMarkdown(markdown)));
      opts.daysWritten.add(id);
    } else if (kind === "node") {
      const clean = sanitizeMentionId(id);
      if (!clean) throw new Error(`invalid node id ${id}`);
      await writeNodeFile(opts.memoriesRoot, clean, parseNodeMarkdown(markdown));
      opts.nodesWritten.add(clean);
    } else {
      throw new Error(`invalid write kind ${kind}`);
    }
  }
  await finishClarify(opts.memoriesRoot, opts.file, { absorbed_at: opts.stamp });
}

async function finishClarify(
  memoriesRoot: string,
  file: { id: string; markdown: string },
  mark: { absorbed_at?: string; dismissed_because?: string },
): Promise<void> {
  const next = setClarifyHistoryMark(file.markdown, mark);
  await mkdir(join(memoriesRoot, "clarify", "history"), { recursive: true });
  await writeText(join(memoriesRoot, "clarify", "history", `${file.id}.md`), next);
  await unlink(join(memoriesRoot, "clarify", "pending", `${file.id}.md`));
}

function setClarifyHistoryMark(
  markdown: string,
  mark: { absorbed_at?: string; dismissed_because?: string },
): string {
  const fence = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const body = fence ? (fence[2] ?? "") : markdown;
  const lines = (fence ? fence[1]! : "")
    .split("\n")
    .filter((line) => !/^absorbed_at:\s*/.test(line) && !/^dismissed_because:\s*/.test(line));
  if (mark.absorbed_at) lines.push(`absorbed_at: ${mark.absorbed_at}`);
  if (mark.dismissed_because) lines.push(`dismissed_because: ${mark.dismissed_because}`);
  return `---\n${lines.filter((l) => l.trim()).join("\n")}\n---\n${body.replace(/^\n/, "")}`;
}

function datesInText(text: string): string[] {
  return [...text.matchAll(/\b(\d{4}-\d{2}-\d{2})\b/g)].map((m) => m[1]!).filter(isValidDayId);
}
