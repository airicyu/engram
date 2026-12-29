/**
 * Node merge asks the model for the main-file markdown, then rewrites links.
 * Delete only rewrites links and removes the named directory.
 */

import { rm } from "node:fs/promises";
import { join } from "node:path";
import type { AgentRunner } from "../agent/runner.ts";
import { runUntilParsed } from "../agent/until-format.ts";
import { rewriteNodeLinks } from "../nodes/rewrite-links.ts";
import { sanitizeMentionId } from "../nodes/mentions.ts";
import { firstNodeHeading, parseAliases, readNodeFile, storeRootFromMemories, withAliases, writeNodeFile } from "./files.ts";
import { excerpt, joinPrompt, readPromptFile } from "./prompt.ts";
import { parseNodeMarkdown } from "./reply.ts";

export async function runNodeMerge(opts: {
  memoriesRoot: string;
  runner: AgentRunner;
  onLog: (line: string) => void;
  fromId: string;
  intoId: string;
}): Promise<string> {
  const fromId = sanitizeMentionId(opts.fromId);
  const intoId = sanitizeMentionId(opts.intoId);
  if (!fromId || !intoId) throw new Error("invalid node id");
  if (fromId === intoId) throw new Error("from and into are the same id");
  const fromMd = await readNodeFile(opts.memoriesRoot, fromId);
  const intoMd = await readNodeFile(opts.memoriesRoot, intoId);
  if (!fromMd || !intoMd) throw new Error("missing node file");
  const promptFile = await readPromptFile(".agents/skills/engram-node/merge.md");
  const prompt = joinPrompt([
    promptFile,
    excerpt(`from ${fromId}`, fromMd),
    excerpt(`into ${intoId}`, intoMd),
  ]);
  opts.onLog(`node-merge ${fromId} -> ${intoId}`);
  const reply = await runUntilParsed(
    opts.runner,
    { kind: "node-merge", prompt, onLog: opts.onLog },
    parseNodeMarkdown,
  );
  const required = [...parseAliases(intoMd), ...parseAliases(fromMd), fromId];
  const fromH1 = firstNodeHeading(fromMd);
  if (fromH1) required.push(fromH1);
  const markdown = withAliases(reply, required);
  await writeNodeFile(opts.memoriesRoot, intoId, markdown);
  const storeDir = storeRootFromMemories(opts.memoriesRoot);
  await rewriteNodeLinks({ storeDir, mode: "merge", fromId, intoId });
  await rm(join(opts.memoriesRoot, "nodes", fromId), { recursive: true, force: true });
  return `merged ${fromId} into ${intoId}`;
}

export async function runNodeDelete(opts: { memoriesRoot: string; id: string }): Promise<string> {
  const id = sanitizeMentionId(opts.id);
  if (!id) throw new Error("invalid node id");
  const md = await readNodeFile(opts.memoriesRoot, id);
  if (!md) throw new Error(`missing node ${id}`);
  await rewriteNodeLinks({
    storeDir: storeRootFromMemories(opts.memoriesRoot),
    mode: "delete",
    fromId: id,
  });
  return `deleted ${id}`;
}
