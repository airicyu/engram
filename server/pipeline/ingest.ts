/**
 * Ingest: the model splits one utterance into events. The program assigns ids and appends.
 */

import { appendFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { AgentRunner } from "../agent/runner.ts";
import { runUntilParsed } from "../agent/until-format.ts";
import { validateCreateMentionsInRaw } from "../nodes/mentions.ts";
import {
  extractAttachEmbeds,
  randomEventSuffix,
  readJsonl,
  readWorkspaceFrom,
  stampInTimezone,
  type EventRow,
} from "../vault/memories.ts";
import { listNodeIndex, storeRootFromMemories } from "./files.ts";
import { excerpt, joinPrompt, readPromptFile } from "./prompt.ts";
import { asRecord, parseJsonReply, requireString } from "./reply.ts";

export async function runIngest(opts: {
  memoriesRoot: string;
  runner: AgentRunner;
  onLog: (line: string) => void;
  raw: string;
}): Promise<{ text: string; events: EventRow[] }> {
  const raw = opts.raw.trim();
  if (!raw) throw new Error("missing_raw");
  const ws = await readWorkspaceFrom(storeRootFromMemories(opts.memoriesRoot));
  const stamp = stampInTimezone(ws.timezone);
  const promptFile = await readPromptFile(".agents/skills/engram-ingest/prompt.md");
  const prompt = joinPrompt([
    `Local today is ${stamp.ts.slice(0, 10)}. memory_language is ${ws.memory_language}. Default ts is ${stamp.ts}.`,
    promptFile,
    excerpt("user input", raw),
  ]);
  opts.onLog("ingest");
  const reply = await runUntilParsed(opts.runner, { kind: "ingest", prompt, onLog: opts.onLog }, (text) =>
    asRecord(parseJsonReply(text), "ingest"),
  );
  if (!Array.isArray(reply.events) || reply.events.length === 0) throw new Error("events missing");

  const pendingPath = join(opts.memoriesRoot, "pool", "pending.jsonl");
  const archivedPath = join(opts.memoriesRoot, "pool", "archived.jsonl");
  const pending = await readJsonl(pendingPath);
  const archived = await readJsonl(archivedPath);
  const seen = new Set([...pending, ...archived].map((e) => e.id));
  const liveIds = (await listNodeIndex(opts.memoriesRoot)).map((n) => n.id);
  const rows: EventRow[] = [];

  for (const item of reply.events) {
    const event = asRecord(item, "event");
    const eventRaw = requireString(event.raw, "event.raw").trim();
    let ts = stamp.ts;
    if (event.ts !== undefined) {
      if (typeof event.ts !== "string" || !isRfc3339(event.ts)) {
        throw new Error("event ts is not RFC3339");
      }
      ts = event.ts;
    }
    try {
      if (extractAttachEmbeds(eventRaw).length > 0) throw new Error("ingest raw must not contain attachment embeds");
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === "embed_alias" || msg === "invalid_embed") throw err;
      throw err;
    }
    const mention = validateCreateMentionsInRaw(eventRaw, liveIds);
    if (!mention.ok) {
      throw new Error(mention.error === "mention_create_exists" ? `mention_create_exists ${mention.id}` : `invalid_mention_id ${mention.bad_id}`);
    }
    let id = `evt_${stamp.ymd}_${randomEventSuffix()}`;
    for (let i = 0; i < 16 && seen.has(id); i++) id = `evt_${stamp.ymd}_${randomEventSuffix()}`;
    seen.add(id);
    const row: EventRow = { id, ts, raw: eventRaw };
    if (typeof event.note === "string" && event.note.trim()) row.note = event.note.trim();
    rows.push(row);
  }

  await mkdir(dirname(pendingPath), { recursive: true });
  await appendFile(pendingPath, rows.map((row) => JSON.stringify(row)).join("\n") + "\n", "utf8");
  return { text: rows.map((row) => row.id).join(","), events: rows };
}

const RFC3339 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

export function isRfc3339(value: string): boolean {
  return RFC3339.test(value) && !Number.isNaN(Date.parse(value));
}
