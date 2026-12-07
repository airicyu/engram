/**
 * Lists chain files that still say open: true after that week, month, or year has ended.
 * Does not read diary prose and does not rewrite files.
 *
 * bun run .agents/skills/engram-distill/scripts/open-chain.ts --store <store> --today YYYY-MM-DD
 */

import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { weekDateRange } from "../../../../server/chain/time.ts";

export type EndedOpenChain = {
  week: string[];
  month: string[];
  year: string[];
};

export async function endedOpenChain(memoriesRoot: string, today: string): Promise<EndedOpenChain> {
  const chain = join(memoriesRoot, "chain");
  const week = await endedOpenWeeks(join(chain, "weeks"), today);
  const month = await endedOpenMonths(join(chain, "months"), today.slice(0, 7));
  const year = await endedOpenYears(join(chain, "years"), today.slice(0, 4));
  return { week, month, year };
}

/** Removes `open: true` from ended week, month, and year files. Does not change prose. */
export async function clearEndedOpenChain(memoriesRoot: string, today: string): Promise<EndedOpenChain> {
  const found = await endedOpenChain(memoriesRoot, today);
  const chain = join(memoriesRoot, "chain");
  const targets = [
    ...found.week.map((id) => join(chain, "weeks", weekDateRange(id).start.slice(0, 7), `${id}.md`)),
    ...found.month.map((id) => join(chain, "months", id.slice(0, 4), `${id}.md`)),
    ...found.year.map((id) => join(chain, "years", `${id}.md`)),
  ];
  for (const path of targets) {
    let text = "";
    try {
      text = await readFile(path, "utf8");
    } catch {
      continue;
    }
    const next = stripOpenFlag(text);
    if (next !== text) await writeFile(path, next);
  }
  return found;
}

export function stripOpenFlag(text: string): string {
  const fence = text.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!fence || !frontmatterOpen(text)) return text;
  const kept = (fence[1] ?? "").split("\n").filter((line) => !/^open:\s*true\s*$/.test(line) && line.trim() !== "");
  const rest = text.slice(fence[0].length).replace(/^\n/, "");
  if (kept.length === 0) return rest;
  return `---\n${kept.join("\n")}\n---\n${rest}`;
}

export function formatEndedOpenChain(found: EndedOpenChain): string {
  return [
    "week",
    found.week.length ? found.week.join("\n") : "none",
    "month",
    found.month.length ? found.month.join("\n") : "none",
    "year",
    found.year.length ? found.year.join("\n") : "none",
  ].join("\n");
}

async function endedOpenWeeks(weeksRoot: string, today: string): Promise<string[]> {
  const ids: string[] = [];
  for (const file of await markdownFiles(weeksRoot, 2)) {
    if (!(await fileIsOpen(file.path))) continue;
    try {
      if (weekDateRange(file.id).end < today) ids.push(file.id);
    } catch {
      continue;
    }
  }
  ids.sort();
  return ids;
}

async function endedOpenMonths(monthsRoot: string, todayMonth: string): Promise<string[]> {
  const ids: string[] = [];
  for (const file of await markdownFiles(monthsRoot, 2)) {
    if (!/^\d{4}-\d{2}$/.test(file.id)) continue;
    if (file.id >= todayMonth) continue;
    if (await fileIsOpen(file.path)) ids.push(file.id);
  }
  ids.sort();
  return ids;
}

async function endedOpenYears(yearsRoot: string, todayYear: string): Promise<string[]> {
  const ids: string[] = [];
  for (const file of await markdownFiles(yearsRoot, 1)) {
    if (!/^\d{4}$/.test(file.id)) continue;
    if (file.id >= todayYear) continue;
    if (await fileIsOpen(file.path)) ids.push(file.id);
  }
  ids.sort();
  return ids;
}

async function markdownFiles(root: string, depth: number): Promise<{ id: string; path: string }[]> {
  const out: { id: string; path: string }[] = [];
  await walk(root, depth, out);
  return out;
}

async function walk(dir: string, depth: number, out: { id: string; path: string }[]) {
  let names: string[] = [];
  try {
    names = await readdir(dir);
  } catch {
    return;
  }
  for (const name of names) {
    const path = join(dir, name);
    if (name.endsWith(".md")) {
      out.push({ id: name.slice(0, -3), path });
      continue;
    }
    if (depth > 1) await walk(path, depth - 1, out);
  }
}

async function fileIsOpen(path: string): Promise<boolean> {
  try {
    return frontmatterOpen(await readFile(path, "utf8"));
  } catch {
    return false;
  }
}

function frontmatterOpen(text: string): boolean {
  const fence = text.match(/^---\n([\s\S]*?)\n---/);
  if (!fence) return false;
  return /^open:\s*true\s*$/m.test(fence[1] ?? "");
}

function arg(flag: string): string {
  const i = process.argv.indexOf(flag);
  const value = i >= 0 ? process.argv[i + 1] : "";
  if (!value || value.startsWith("--")) throw new Error(`missing ${flag}`);
  return value;
}

if (import.meta.main) {
  const store = arg("--store");
  const today = arg("--today");
  const found = await endedOpenChain(join(store, "memories"), today);
  console.log(formatEndedOpenChain(found));
}
