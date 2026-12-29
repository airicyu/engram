/**
 * First-mention chain wikilinks for unique known node names.
 * The program rewrites spoken names. The model returns prose.
 */

import type { ChainLevel } from "../config/paths.ts";
import { firstNodeHeading, listNodeIndex, parseAliases, readChainFile, writeChainFile } from "./files.ts";
import { NODE_WIKILINK_RE } from "../vault/memories.ts";

export type MatchName = {
  nodeId: string;
  text: string;
  kind: "id" | "name";
};

const ASCII_NAME = /^[A-Za-z0-9._-]+$/;
const LATIN_BOUND = /[A-Za-z0-9_-]/;
const ID_CHAR = /[\p{L}\p{N}._-]/u;
const CREATE_TOKEN = /\[@[^\]]*\]\(node-create:[^)]+\)/g;
const WIKI_SPAN = /!?\[\[[^\]]*\]\]/g;

export function buildMatchList(
  nodes: Array<{ id: string; aliases: string[]; markdown: string }>,
): MatchName[] {
  const names: MatchName[] = [];
  const owners = new Map<string, Set<string>>();
  for (const node of nodes) {
    names.push({ nodeId: node.id, text: node.id, kind: "id" });
    const heading = firstNodeHeading(node.markdown).trim();
    const spoken = [heading, ...node.aliases.map((alias) => alias.trim())].filter((text) => text.length >= 2);
    for (const text of spoken) {
      names.push({ nodeId: node.id, text, kind: "name" });
      const key = text.toLowerCase();
      const set = owners.get(key) ?? new Set<string>();
      set.add(node.id);
      owners.set(key, set);
    }
    const idKey = node.id.toLowerCase();
    const idOwners = owners.get(idKey) ?? new Set<string>();
    idOwners.add(node.id);
    owners.set(idKey, idOwners);
  }
  return names.filter((name) => {
    if (name.kind === "id") return true;
    return (owners.get(name.text.toLowerCase())?.size ?? 0) === 1;
  });
}

export async function matchListFromVault(memoriesRoot: string): Promise<MatchName[]> {
  const index = await listNodeIndex(memoriesRoot);
  return buildMatchList(
    index.map((node) => ({
      id: node.id,
      aliases: parseAliases(node.markdown),
      markdown: node.markdown,
    })),
  );
}

export async function rewriteThisRunChainFiles(
  memoriesRoot: string,
  files: Array<{ level: ChainLevel; id: string }>,
): Promise<void> {
  const matches = await matchListFromVault(memoriesRoot);
  for (const file of files) {
    const markdown = await readChainFile(memoriesRoot, file.level, file.id);
    if (!markdown) continue;
    await writeChainFile(memoriesRoot, file.level, file.id, rewriteFirstMentions(markdown, matches));
  }
}

export function rewriteFirstMentions(markdown: string, matches: MatchName[]): string {
  const fence = markdown.match(/^(---\r?\n[\s\S]*?\r?\n---\r?\n?)([\s\S]*)$/);
  const prefix = fence ? fence[1]! : "";
  const body = fence ? fence[2]! : markdown;
  return prefix + rewriteBody(body, matches);
}

function rewriteBody(body: string, matches: MatchName[]): string {
  const lines = body.split("\n");
  const regions: string[][] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (line.startsWith("##") && current.length > 0) {
      regions.push(current);
      current = [line];
      continue;
    }
    current.push(line);
  }
  if (current.length > 0) regions.push(current);
  return regions.map((region) => rewriteRegion(region.join("\n"), matches)).join("\n");
}

function rewriteRegion(region: string, matches: MatchName[]): string {
  const linked = new Set<string>();
  const wiki = new RegExp(NODE_WIKILINK_RE.source, "g");
  let hit: RegExpExecArray | null;
  while ((hit = wiki.exec(region))) linked.add(hit[1]!);

  const protectedRanges = collectProtected(region);
  let out = "";
  let i = 0;
  while (i < region.length) {
    const blocked = rangeAt(protectedRanges, i);
    if (blocked) {
      out += region.slice(i, blocked[1]);
      i = blocked[1];
      continue;
    }
    const match = longestMatch(region, i, matches);
    if (!match) {
      out += region[i];
      i += 1;
      continue;
    }
    if (match.ambiguous) {
      out += region[i];
      i += 1;
      continue;
    }
    const end = i + match.text.length;
    const original = region.slice(i, end);
    if (!linked.has(match.nodeId)) {
      out += `[[nodes/${match.nodeId}/${match.nodeId}|${original}]]`;
      linked.add(match.nodeId);
    } else {
      out += original;
    }
    i = end;
  }
  return out;
}

function longestMatch(
  region: string,
  index: number,
  matches: MatchName[],
): { nodeId: string; text: string; ambiguous: boolean } | null {
  let best: MatchName[] = [];
  for (const match of matches) {
    if (!matchesAt(region, index, match)) continue;
    if (best.length === 0 || match.text.length > best[0]!.text.length) best = [match];
    else if (match.text.length === best[0]!.text.length) best.push(match);
  }
  if (best.length === 0) return null;
  const nodeIds = new Set(best.map((item) => item.nodeId));
  if (nodeIds.size > 1) return { nodeId: "", text: best[0]!.text, ambiguous: true };
  return { nodeId: best[0]!.nodeId, text: best[0]!.text, ambiguous: false };
}

function matchesAt(region: string, index: number, match: MatchName): boolean {
  const slice = region.slice(index, index + match.text.length);
  if (slice.length !== match.text.length) return false;
  if (match.kind === "id") {
    if (slice !== match.text) return false;
    return bounded(region, index, index + match.text.length, "id");
  }
  if (slice.toLowerCase() !== match.text.toLowerCase()) return false;
  if (ASCII_NAME.test(match.text)) return bounded(region, index, index + match.text.length, "ascii");
  return true;
}

function bounded(region: string, start: number, end: number, kind: "id" | "ascii"): boolean {
  const before = start === 0 ? "" : region[start - 1]!;
  const after = end >= region.length ? "" : region[end]!;
  const re = kind === "id" ? ID_CHAR : LATIN_BOUND;
  if (before && re.test(before)) return false;
  if (after && re.test(after)) return false;
  return true;
}

function collectProtected(region: string): Array<[number, number]> {
  const ranges: Array<[number, number]> = [];
  for (const re of [WIKI_SPAN, CREATE_TOKEN]) {
    re.lastIndex = 0;
    let hit: RegExpExecArray | null;
    while ((hit = re.exec(region))) ranges.push([hit.index, hit.index + hit[0].length]);
  }
  return ranges.sort((a, b) => a[0] - b[0]);
}

function rangeAt(ranges: Array<[number, number]>, index: number): [number, number] | null {
  for (const range of ranges) {
    if (index >= range[0] && index < range[1]) return range;
  }
  return null;
}
