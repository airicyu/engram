/**
 * Disk check after Session A. Presence, ids, flags, and clarify history keys.
 * Does not grade prose.
 */

import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import { expiredFutureSightIds } from "../future-sight/index.ts";
import { extractAttachEmbeds } from "../vault/memories.ts";
import { normalizeAttachmentEmbedsInMarkdown } from "../markdown/embeds.ts";
import type { ChainLevel } from "../config/paths.ts";
import { matchListFromVault, rewriteFirstMentions } from "./chain-links.ts";
import { chainPath, nodePath, readChainFile, readNodeFile, readOptional } from "./files.ts";
import { fileIsOpen } from "./reply.ts";
import { weekEnded, type PoolEvent, type RequiredChain } from "./gate.ts";

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function frontmatterValue(md: string, key: string): string | null {
  const fence = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fence) return null;
  const line = (fence[1] ?? "").match(new RegExp(`^${key}:\\s*(.*)$`, "m"));
  if (!line) return null;
  return line[1]!.trim();
}

export async function runDiskCheck(opts: {
  memoriesRoot: string;
  today: string;
  required: RequiredChain;
  clarifyIds: string[];
  nodeCreateIds: string[];
  expiredFutureSightIds: string[];
  daysWritten?: string[];
  chainFiles?: Array<{ level: ChainLevel; id: string }>;
  nodeFiles?: string[];
  poolEvents?: PoolEvent[];
  assignedDays?: Record<string, string[]>;
  checkPoolEmbeds?: boolean;
}): Promise<void> {
  for (const day of opts.required.days) {
    if (!(await exists(chainPath(opts.memoriesRoot, "day", day)))) {
      throw new Error(`missing day ${day}`);
    }
  }

  for (const day of opts.daysWritten ?? []) {
    const md = await readChainFile(opts.memoriesRoot, "day", day);
    if (md?.includes("node-create:")) throw new Error(`day still has node-create ${day}`);
  }

  if (opts.checkPoolEmbeds && opts.poolEvents) {
    for (const event of opts.poolEvents) {
      const embeds = extractAttachEmbeds(String(event.raw ?? "")).map((path) => `![[${path}]]`);
      if (embeds.length === 0) continue;
      const id = typeof event.id === "string" ? event.id : "";
      for (const day of opts.assignedDays?.[id] ?? []) {
        const md = (await readChainFile(opts.memoriesRoot, "day", day)) ?? "";
        for (const embed of embeds) {
          if (!md.includes(embed)) throw new Error(`day missing embed ${day}`);
        }
      }
    }
  }

  for (const id of opts.clarifyIds) {
    const pending = join(opts.memoriesRoot, "clarify", "pending", `${id}.md`);
    if (await exists(pending)) throw new Error(`clarify still pending ${id}`);
    const history = await readOptional(join(opts.memoriesRoot, "clarify", "history", `${id}.md`));
    if (!history) throw new Error(`clarify still pending ${id}`);
    const absorbed = frontmatterValue(history, "absorbed_at");
    const dismissed = frontmatterValue(history, "dismissed_because");
    const hasAbsorbed = Boolean(absorbed);
    const hasDismissed = Boolean(dismissed);
    if (hasAbsorbed === hasDismissed) throw new Error(`clarify still pending ${id}`);
  }

  for (const id of opts.nodeCreateIds) {
    if (!(await exists(nodePath(opts.memoriesRoot, id)))) {
      throw new Error(`missing node ${id}`);
    }
  }

  for (const week of opts.required.weeks) {
    const path = chainPath(opts.memoriesRoot, "week", week);
    const text = await readOptional(path);
    if (!text) throw new Error(`missing week ${week}`);
    if (weekEnded(week, opts.today)) {
      if (fileIsOpen(text)) throw new Error(`ended block still open ${week}`);
    } else if (opts.required.currentWeek === week && !fileIsOpen(text)) {
      throw new Error(`open week missing flag ${week}`);
    }
  }

  for (const month of opts.required.months) {
    const text = await readOptional(chainPath(opts.memoriesRoot, "month", month));
    if (!text) throw new Error(`missing month ${month}`);
    if (fileIsOpen(text)) throw new Error(`ended block still open ${month}`);
  }

  for (const year of opts.required.years) {
    const text = await readOptional(chainPath(opts.memoriesRoot, "year", year));
    if (!text) throw new Error(`missing year ${year}`);
    if (fileIsOpen(text)) throw new Error(`ended block still open ${year}`);
  }

  const stillExpired = await expiredFutureSightIds(opts.memoriesRoot, opts.today);
  for (const id of opts.expiredFutureSightIds) {
    if (stillExpired.includes(id)) throw new Error(`future-sight still expired ${id}`);
  }

  if (opts.chainFiles) {
    const matches = await matchListFromVault(opts.memoriesRoot);
    for (const file of opts.chainFiles) {
      const md = await readChainFile(opts.memoriesRoot, file.level, file.id);
      if (!md) continue;
      if (rewriteFirstMentions(md, matches) !== md) {
        throw new Error(`chain first-mention rewrite still pending ${file.level} ${file.id}`);
      }
      if (normalizeAttachmentEmbedsInMarkdown(md) !== md) {
        throw new Error(`chain still has HTTP attachment URL ${file.level} ${file.id}`);
      }
    }
  }

  for (const id of opts.nodeFiles ?? []) {
    const md = await readNodeFile(opts.memoriesRoot, id);
    if (!md) continue;
    if (normalizeAttachmentEmbedsInMarkdown(md) !== md) {
      throw new Error(`node still has HTTP attachment URL ${id}`);
    }
  }
}

export async function readJsonlLines(path: string): Promise<string[]> {
  try {
    const raw = await readFile(path, "utf8");
    return raw.split("\n").filter((line) => line.trim().length > 0);
  } catch {
    return [];
  }
}
