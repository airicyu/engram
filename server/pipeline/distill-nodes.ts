/**
 * Node skeletons from create mentions, then one model rewrite of mentioned nodes.
 * The program validates ids and delete rules.
 */

import type { AgentRunner } from "../agent/runner.ts";
import { runUntilParsed } from "../agent/until-format.ts";
import { rewriteNodeLinks } from "../nodes/rewrite-links.ts";
import { parseCreateMentions, sanitizeMentionId } from "../nodes/mentions.ts";
import { extractNodeWikilinks } from "../vault/memories.ts";
import {
  firstNodeHeading,
  listNodeIndex,
  mentionsNode,
  parseAliases,
  readChainFile,
  readNodeFile,
  sectionBody,
  storeRootFromMemories,
  writeNodeFile,
} from "./files.ts";
import type { PoolEvent } from "./gate.ts";
import { excerpt, joinPrompt, readPromptFile } from "./prompt.ts";
import { asRecord, parseJsonReply, parseNodeMarkdown, requireString } from "./reply.ts";

export function collectNodeCreates(events: PoolEvent[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const event of events) {
    for (const mention of parseCreateMentions(String(event.raw ?? ""))) {
      if (!out.has(mention.id)) out.set(mention.id, mention.label || mention.id);
    }
  }
  return out;
}

export async function writeSkeletons(memoriesRoot: string, creates: Map<string, string>): Promise<void> {
  for (const [id, label] of creates) {
    const existing = await readNodeFile(memoriesRoot, id);
    if (existing) continue;
    const skeleton = `# ${label}\n\n## Identity\n\n## Relation\n\n## Standing facts\n\n## Current situation\n`;
    await writeNodeFile(memoriesRoot, id, skeleton);
  }
}

export async function rewriteNodes(opts: {
  memoriesRoot: string;
  runner: AgentRunner;
  onLog: (line: string) => void;
  today: string;
  language: string;
  events: PoolEvent[];
  daysWritten: string[];
  nodesWritten: Set<string>;
  nodeCreateIds: string[];
  nodeIdsAtStart: Set<string>;
}): Promise<void> {
  const nodesPrompt = await readPromptFile(".agents/skills/engram-distill/nodes.md");
  const index = await listNodeIndex(opts.memoriesRoot);
  const mentioned = new Set<string>([...opts.nodesWritten, ...opts.nodeCreateIds]);
  const blob = [
    ...opts.events.map((e) => `${e.raw ?? ""}\n${e.note ?? ""}`),
    ...(await Promise.all(opts.daysWritten.map(async (day) => (await readChainFile(opts.memoriesRoot, "day", day)) ?? ""))),
  ].join("\n");
  for (const id of extractNodeWikilinks(blob)) mentioned.add(id);
  for (const node of index) {
    if (mentionsNode(blob, node)) mentioned.add(node.id);
  }
  const nodeExcerpts: string[] = [];
  for (const id of [...mentioned].sort()) {
    const md = await readNodeFile(opts.memoriesRoot, id);
    if (md) nodeExcerpts.push(excerpt(`node ${id}`, md));
  }
  const dayExcerpts: string[] = [];
  for (const day of opts.daysWritten) {
    const md = await readChainFile(opts.memoriesRoot, "day", day);
    if (md) dayExcerpts.push(excerpt(`day ${day}`, md));
  }
  const prompt = joinPrompt([
    `Local today is ${opts.today}. memory_language is ${opts.language}.`,
    nodesPrompt,
    excerpt("batch events", opts.events.map((e) => JSON.stringify(e)).join("\n")),
    excerpt(
      "node index",
      index.map((n) => `${n.id}\taliases=${n.aliases.join("|")}\t${n.title}`).join("\n"),
    ),
    ...dayExcerpts,
    ...nodeExcerpts,
  ]);
  opts.onLog("distill nodes");
  const parsed = await runUntilParsed(opts.runner, { kind: "distill", prompt, onLog: opts.onLog }, (text) => {
    const reply = asRecord(parseJsonReply(text), "nodes");
    const nodes = Array.isArray(reply.nodes) ? reply.nodes : [];
    const del = Array.isArray(reply.delete) ? reply.delete : [];
    const writes: Array<{ id: string; markdown: string }> = [];
    for (const item of nodes) {
      const row = asRecord(item, "node");
      const id = sanitizeMentionId(requireString(row.id, "node.id"));
      if (!id) throw new Error(`invalid node id ${String(row.id)}`);
      writes.push({ id, markdown: parseNodeMarkdown(requireString(row.markdown, "node.markdown")) });
    }
    return { writes, delete: del };
  });
  const writeIds = new Set<string>();
  for (const item of parsed.writes) {
    writeIds.add(item.id);
    await writeNodeFile(opts.memoriesRoot, item.id, item.markdown);
    opts.nodesWritten.add(item.id);
  }
  const del = parsed.delete;
  const deleteIds: string[] = [];
  for (const raw of del) {
    const id = sanitizeMentionId(String(raw));
    if (!id) throw new Error(`invalid node id ${String(raw)}`);
    if (writeIds.has(id)) throw new Error(`node ${id} is in both nodes and delete`);
    deleteIds.push(id);
  }
  for (const id of deleteIds) {
    if (!opts.nodeIdsAtStart.has(id)) throw new Error(`cannot delete node ${id}`);
    if (opts.nodeCreateIds.includes(id)) throw new Error(`cannot delete node ${id}`);
    const md = await readNodeFile(opts.memoriesRoot, id);
    if (!md) throw new Error(`cannot delete node ${id}`);
    if (sectionBody(md, "Standing facts") || sectionBody(md, "Current situation")) {
      throw new Error(`cannot delete node ${id}`);
    }
    await rewriteNodeLinks({
      storeDir: storeRootFromMemories(opts.memoriesRoot),
      mode: "delete",
      fromId: id,
    });
  }
  for (const id of [...opts.nodesWritten].sort()) {
    if (!opts.nodeIdsAtStart.has(id)) continue;
    if (opts.nodeCreateIds.includes(id)) continue;
    const md = await readNodeFile(opts.memoriesRoot, id);
    if (!md) continue;
    if (sectionBody(md, "Standing facts") || sectionBody(md, "Current situation")) continue;
    await rewriteNodeLinks({
      storeDir: storeRootFromMemories(opts.memoriesRoot),
      mode: "delete",
      fromId: id,
    });
  }
}

export async function assertNoThisRunNodeCollision(opts: {
  memoriesRoot: string;
  nodesWritten: Iterable<string>;
  nodeCreateIds: string[];
}): Promise<void> {
  const written = new Set([...opts.nodesWritten, ...opts.nodeCreateIds]);
  const index = await listNodeIndex(opts.memoriesRoot);
  const idOwners = new Map<string, string[]>();
  const nameOwners = new Map<string, string[]>();
  for (const node of index) {
    const md = node.markdown;
    pushOwner(idOwners, node.id, node.id);
    const h1 = firstNodeHeading(md).trim();
    if (h1.length >= 2) pushOwner(nameOwners, h1.toLowerCase(), node.id);
    for (const alias of parseAliases(md)) {
      const name = alias.trim();
      if (name.length >= 2) pushOwner(nameOwners, name.toLowerCase(), node.id);
    }
  }
  failCollision(idOwners, written);
  failCollision(nameOwners, written);
}

function pushOwner(map: Map<string, string[]>, key: string, id: string): void {
  const owners = map.get(key) ?? [];
  if (!owners.includes(id)) owners.push(id);
  map.set(key, owners);
}

function failCollision(map: Map<string, string[]>, written: Set<string>): void {
  for (const owners of map.values()) {
    if (owners.length < 2) continue;
    if (!owners.some((id) => written.has(id))) continue;
    throw new Error(`node identity collision ${owners.join(" ")}`);
  }
}
