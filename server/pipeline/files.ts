/**
 * Mechanical vault reads and writes for the program pipeline.
 * Paths stay inside the given memories root.
 */

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { isValidWeekId, weekMonthKey } from "../chain/time.ts";
import { parseActivityScoreFromMarkdown, mergeActivityScoreIntoMarkdown } from "../nodes/score.ts";
import { sanitizeMentionId } from "../nodes/mentions.ts";
import { normalizeAttachmentEmbedsInMarkdown } from "../markdown/embeds.ts";
import type { ChainLevel } from "../config/paths.ts";

export async function readOptional(path: string): Promise<string | null> {
  try {
    return await readFile(path, "utf8");
  } catch {
    return null;
  }
}

export async function writeText(path: string, text: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text.endsWith("\n") ? text : `${text}\n`, "utf8");
}

export function chainPath(memoriesRoot: string, level: ChainLevel, id: string): string {
  if (level === "day") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(id)) throw new Error(`invalid day id ${id}`);
    return join(memoriesRoot, "chain", "days", id.slice(0, 7), `${id}.md`);
  }
  if (level === "week") {
    if (!isValidWeekId(id)) throw new Error(`invalid week id ${id}`);
    return join(memoriesRoot, "chain", "weeks", weekMonthKey(id), `${id}.md`);
  }
  if (level === "month") {
    if (!/^\d{4}-\d{2}$/.test(id)) throw new Error(`invalid month id ${id}`);
    return join(memoriesRoot, "chain", "months", id.slice(0, 4), `${id}.md`);
  }
  if (!/^\d{4}$/.test(id)) throw new Error(`invalid year id ${id}`);
  return join(memoriesRoot, "chain", "years", `${id}.md`);
}

export async function readChainFile(
  memoriesRoot: string,
  level: ChainLevel,
  id: string,
): Promise<string | null> {
  return readOptional(chainPath(memoriesRoot, level, id));
}

export async function writeChainFile(
  memoriesRoot: string,
  level: ChainLevel,
  id: string,
  markdown: string,
): Promise<void> {
  await writeText(chainPath(memoriesRoot, level, id), normalizeAttachmentEmbedsInMarkdown(markdown));
}

export function nodePath(memoriesRoot: string, id: string): string {
  const clean = sanitizeMentionId(id);
  if (!clean) throw new Error(`invalid node id ${id}`);
  return join(memoriesRoot, "nodes", clean, `${clean}.md`);
}

export async function readNodeFile(memoriesRoot: string, id: string): Promise<string | null> {
  try {
    return await readOptional(nodePath(memoriesRoot, id));
  } catch {
    return null;
  }
}

export async function writeNodeFile(
  memoriesRoot: string,
  id: string,
  markdown: string,
): Promise<void> {
  const path = nodePath(memoriesRoot, id);
  const previous = await readOptional(path);
  let next = withAliases(markdown, previous ? parseAliases(previous) : []);
  const kept = previous ? parseActivityScoreFromMarkdown(previous) : null;
  if (kept != null) next = mergeActivityScoreIntoMarkdown(stripActivityScore(next), kept);
  else next = stripActivityScore(next);
  await writeText(path, normalizeAttachmentEmbedsInMarkdown(next));
}

function stripActivityScore(md: string): string {
  const fm = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!fm) return md;
  const kept = (fm[1] ?? "")
    .split("\n")
    .filter((line) => !/^activity_score:\s*/.test(line));
  const body = fm[2] ?? "";
  if (kept.every((line) => !line.trim())) return body;
  return `---\n${kept.join("\n")}\n---\n${body}`;
}

export async function listNodeIndex(memoriesRoot: string): Promise<
  Array<{ id: string; title: string; aliases: string[]; markdown: string }>
> {
  let ids: string[] = [];
  try {
    ids = await readdir(join(memoriesRoot, "nodes"));
  } catch {
    return [];
  }
  const out: Array<{ id: string; title: string; aliases: string[]; markdown: string }> = [];
  for (const id of ids.sort()) {
    const markdown = await readNodeFile(memoriesRoot, id);
    if (!markdown) continue;
    const body = markdown.replace(/^---[\s\S]*?---\s*/, "");
    const title = body.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? id;
    out.push({ id, title, aliases: parseAliases(markdown), markdown });
  }
  return out;
}

export function parseAliases(markdown: string): string[] {
  const fm = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return [];
  const block = fm[1] ?? "";
  const inline = block.match(/^aliases:\s*\[(.*)\]\s*$/m);
  if (inline) {
    return inline[1]!
      .split(",")
      .map((s) => s.trim().replace(/^["']|["']$/g, ""))
      .filter(Boolean);
  }
  const lines = block.split("\n");
  const start = lines.findIndex((line) => /^aliases:\s*$/.test(line));
  if (start < 0) return [];
  const aliases: string[] = [];
  for (const line of lines.slice(start + 1)) {
    const item = line.match(/^\s*-\s+(.+)\s*$/);
    if (!item) break;
    aliases.push(readAliasItem(item[1]!));
  }
  return aliases;
}

function normalizeAliases(values: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of values) {
    const alias = raw.trim();
    if (!alias || seen.has(alias)) continue;
    seen.add(alias);
    out.push(alias);
  }
  return out;
}

function readAliasItem(raw: string): string {
  const item = raw.trim();
  if (item.startsWith('"') && item.endsWith('"')) {
    try {
      const parsed = JSON.parse(item);
      if (typeof parsed === "string") return parsed;
    } catch {
      /* fall through to the existing quote strip */
    }
  }
  return item.replace(/^["']|["']$/g, "");
}

function yamlAliasItem(alias: string): string {
  if (!/[:#\[\]{},&*!|>'"%@`]/.test(alias) && alias === alias.trim()) return alias;
  if (!alias.includes("'")) return `'${alias}'`;
  return JSON.stringify(alias);
}

function stripAliasesBlock(fm: string): string {
  const lines = fm.split("\n");
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (/^aliases:\s*\[.*\]\s*$/.test(line)) continue;
    if (/^aliases:\s*$/.test(line)) {
      i += 1;
      while (i < lines.length && /^\s*-\s+/.test(lines[i]!)) i += 1;
      i -= 1;
      continue;
    }
    out.push(line);
  }
  return out.join("\n");
}

/** Union frontmatter aliases already in markdown with extra alias strings. */
export function withAliases(markdown: string, extra: string[]): string {
  const union = normalizeAliases([...extra, ...parseAliases(markdown)]);
  const fence = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const body = fence ? (fence[2] ?? "") : markdown;
  const kept = fence ? stripAliasesBlock(fence[1] ?? "") : "";
  if (union.length === 0) {
    if (!fence) return markdown;
    if (!kept.trim()) return body;
    return `---\n${kept.replace(/\n$/, "")}\n---\n${body}`;
  }
  const aliasBlock = `aliases:\n${union.map((alias) => `  - ${yamlAliasItem(alias)}`).join("\n")}`;
  const front = kept.trim() ? `${kept.replace(/\n$/, "")}\n${aliasBlock}` : aliasBlock;
  return `---\n${front}\n---\n${body}`;
}

export function firstNodeHeading(markdown: string): string {
  const body = markdown.replace(/^---[\s\S]*?---\s*/, "");
  return body.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? "";
}

export function sectionBody(markdown: string, heading: string): string {
  const re = new RegExp(`^## ${heading}\\s*$`, "m");
  const match = re.exec(markdown);
  if (!match) return "";
  const rest = markdown.slice(match.index + match[0].length);
  const next = rest.search(/^## /m);
  return (next >= 0 ? rest.slice(0, next) : rest).trim();
}

export async function listMarkdownIds(dir: string): Promise<string[]> {
  try {
    const names = await readdir(dir);
    return names.filter((n) => n.endsWith(".md") && n !== ".gitkeep").map((n) => n.slice(0, -3));
  } catch {
    return [];
  }
}

export async function listChainIds(memoriesRoot: string, level: ChainLevel): Promise<string[]> {
  const root =
    level === "day"
      ? join(memoriesRoot, "chain", "days")
      : level === "week"
        ? join(memoriesRoot, "chain", "weeks")
        : level === "month"
          ? join(memoriesRoot, "chain", "months")
          : join(memoriesRoot, "chain", "years");
  const ids: string[] = [];
  await walkChain(root, level === "year" ? 1 : 2, ids);
  return [...new Set(ids)].sort();
}

async function walkChain(dir: string, depth: number, out: string[]): Promise<void> {
  let names: string[] = [];
  try {
    names = await readdir(dir);
  } catch {
    return;
  }
  for (const name of names) {
    if (name.endsWith(".md")) {
      out.push(name.slice(0, -3));
      continue;
    }
    if (depth > 1) await walkChain(join(dir, name), depth - 1, out);
  }
}

export async function listExistingDayIds(memoriesRoot: string): Promise<string[]> {
  return (await listChainIds(memoriesRoot, "day")).filter((id) => /^\d{4}-\d{2}-\d{2}$/.test(id));
}

export function storeRootFromMemories(memoriesRoot: string): string {
  return join(memoriesRoot, "..");
}

export function mentionsNode(text: string, node: { id: string; title: string; aliases: string[] }): boolean {
  if (text.includes(node.id) || text.includes(`nodes/${node.id}/${node.id}`)) return true;
  const hay = text.toLowerCase();
  if (node.title.trim().length >= 2 && hay.includes(node.title.trim().toLowerCase())) return true;
  return node.aliases.some((alias) => alias.trim().length >= 2 && hay.includes(alias.trim().toLowerCase()));
}
