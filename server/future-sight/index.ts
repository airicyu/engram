/** Future-sight zone files (`upcoming.md` / `longTerm.md`), aligned with Engram 0.40+. */

import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { memoriesDir, readSetting, workspacePath } from "../config/paths.ts";
import { stampInTimezone } from "../vault/memories.ts";

export type FutureSightZone = "upcoming" | "longTerm";

export type FutureSightKind = "dated" | "intent";

export type FutureSightAnchor = {
  id: string;
  anchor_start: string;
  anchor_end: string;
  /** Absent on files written before kind existed. */
  kind?: FutureSightKind;
  content: string;
};

export type FutureSightListedAnchor = FutureSightAnchor & { zone: FutureSightZone };

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDayId(s: string): boolean {
  return DAY_RE.test(s);
}

export function isValidFutureSightId(id: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}$/.test(id);
}

export function addCalendarDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export type FutureSightSettings = {
  windowDays: number;
  upcomingDays: number;
};

const DEFAULT_WINDOW = 365;
const DEFAULT_UPCOMING = 30;

function parsePositiveInt(v: string | undefined, fallback: number): number {
  if (!v?.trim()) return fallback;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) return fallback;
  return n;
}

function storeRootFromVault(vaultRoot: string): string {
  return join(vaultRoot, "..");
}

async function readWorkspaceText(storeRoot?: string): Promise<string | null> {
  const path = storeRoot ? join(storeRoot, "workspace.yaml") : workspacePath();
  try {
    return await readFile(path, "utf8");
  } catch {
    return null;
  }
}

export async function readFutureSightSettings(storeRoot?: string): Promise<FutureSightSettings> {
  const windowEnv = readSetting("ENGRAM_FUTURE_SIGHT_WINDOW_DAYS");
  const upcomingEnv = readSetting("ENGRAM_FUTURE_SIGHT_UPCOMING_DAYS");
  let windowDays = parsePositiveInt(windowEnv, DEFAULT_WINDOW);
  let upcomingDays = parsePositiveInt(upcomingEnv, DEFAULT_UPCOMING);
  const text = await readWorkspaceText(storeRoot);
  if (text) {
    const w = text.match(/^future_sight_window_days:\s*(\d+)\s*$/m)?.[1];
    const u = text.match(/^future_sight_upcoming_days:\s*(\d+)\s*$/m)?.[1];
    if (w) windowDays = parsePositiveInt(w, windowDays);
    if (u) upcomingDays = parsePositiveInt(u, upcomingDays);
  }
  return { windowDays, upcomingDays };
}

async function timezoneForVault(vaultRoot: string): Promise<string> {
  const text = await readWorkspaceText(storeRootFromVault(vaultRoot));
  if (!text) return readSetting("ENGRAM_TZ") ?? "Asia/Hong_Kong";
  return text.match(/^timezone:\s*(.+)$/m)?.[1]?.trim() ?? "Asia/Hong_Kong";
}

export function futureSightDir(vaultRoot = memoriesDir()) {
  return join(vaultRoot, "future-sight");
}

function zonePath(zone: FutureSightZone, vaultRoot = memoriesDir()) {
  return join(futureSightDir(vaultRoot), `${zone}.md`);
}

export function emptyZoneMarkdown(zone: FutureSightZone, updatedAt: string): string {
  return `---\nzone: ${zone}\nupdated_at: ${updatedAt}\n---\n`;
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

function parseFenceYaml(yaml: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of yaml.split("\n")) {
    const m = line.match(/^([a-z_]+):\s*(.*)$/);
    if (m) out[m[1]!] = m[2]!.trim();
  }
  return out;
}

function parseItemFields(meta: Record<string, string>, id: string): FutureSightAnchor {
  if (!isValidFutureSightId(id)) throw new Error(`invalid future-sight id: ${id}`);
  const anchor_start = meta.anchor_start ?? "";
  const anchor_end = meta.anchor_end ?? "";
  if (!isValidDayId(anchor_start) || !isValidDayId(anchor_end)) {
    throw new Error(`invalid anchor dates for ${id}`);
  }
  if (anchor_start > anchor_end) throw new Error(`anchor_start > anchor_end for ${id}`);
  const kind =
    meta.kind === "dated" || meta.kind === "intent" ? meta.kind : undefined;
  return { id, anchor_start, anchor_end, kind, content: "" };
}

export function parseZoneFile(text: string, expectedZone?: FutureSightZone): FutureSightAnchor[] {
  const fm = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!fm) throw new Error("future-sight zone file missing YAML frontmatter");
  const zoneLine = fm[1]!.match(/^zone:\s*(\S+)/m)?.[1];
  if (expectedZone && zoneLine !== expectedZone) {
    throw new Error(`zone frontmatter mismatch: expected ${expectedZone}, got ${zoneLine}`);
  }

  const body = fm[2] ?? "";
  const anchors: FutureSightAnchor[] = [];
  const headingRe = /^##\s+(\S+)\s*$/gm;
  const matches = [...body.matchAll(headingRe)];
  for (let i = 0; i < matches.length; i++) {
    const id = matches[i]![1]!;
    const start = matches[i]!.index! + matches[i]![0].length;
    const end = i + 1 < matches.length ? matches[i + 1]!.index! : body.length;
    const chunk = body.slice(start, end).trim();
    const fence = chunk.match(/^```yaml\n([\s\S]*?)\n```\n?([\s\S]*)$/);
    if (!fence) throw new Error(`future-sight item ${id}: missing yaml fence`);
    const meta = parseFenceYaml(fence[1]!);
    const a = parseItemFields(meta, id);
    a.content = fence[2]!.trim();
    anchors.push(a);
  }
  return anchors;
}

export function sortAnchors(anchors: FutureSightAnchor[]): FutureSightAnchor[] {
  return [...anchors].sort(
    (a, b) =>
      a.anchor_start.localeCompare(b.anchor_start) ||
      a.anchor_end.localeCompare(b.anchor_end) ||
      a.id.localeCompare(b.id),
  );
}

function renderItem(a: FutureSightAnchor): string {
  const kindLine = a.kind ? `\nkind: ${a.kind}` : "";
  const yaml = `anchor_start: ${a.anchor_start}\nanchor_end: ${a.anchor_end}${kindLine}`;
  const body = a.content.trim();
  return `## ${a.id}\n\`\`\`yaml\n${yaml}\n\`\`\`\n\n${body}\n`;
}

export function renderZoneFile(zone: FutureSightZone, anchors: FutureSightAnchor[], updatedAt: string): string {
  const sorted = sortAnchors(anchors);
  const fm = `zone: ${zone}\nupdated_at: ${updatedAt}`;
  if (sorted.length === 0) return `---\n${fm}\n---\n`;
  return `---\n${fm}\n---\n\n${sorted.map(renderItem).join("\n")}`;
}

async function readZoneAnchors(zone: FutureSightZone, vaultRoot: string): Promise<FutureSightAnchor[]> {
  const path = zonePath(zone, vaultRoot);
  if (!(await exists(path))) return [];
  const text = await readFile(path, "utf8");
  if (!text.trim()) return [];
  try {
    return parseZoneFile(text, zone);
  } catch {
    return [];
  }
}

async function writeZoneAnchors(
  zone: FutureSightZone,
  anchors: FutureSightAnchor[],
  vaultRoot: string,
  updatedAt: string,
): Promise<void> {
  await mkdir(futureSightDir(vaultRoot), { recursive: true });
  await writeFile(zonePath(zone, vaultRoot), renderZoneFile(zone, anchors, updatedAt), "utf8");
}

export async function ensureFutureSightFiles(vaultRoot = memoriesDir()): Promise<void> {
  const tz = await timezoneForVault(vaultRoot);
  const { ts } = stampInTimezone(tz);
  await mkdir(futureSightDir(vaultRoot), { recursive: true });
  for (const zone of ["upcoming", "longTerm"] as const) {
    const path = zonePath(zone, vaultRoot);
    if (!(await exists(path))) {
      await writeFile(path, emptyZoneMarkdown(zone, ts), "utf8");
    }
  }
}

export async function listFutureSightAnchors(vaultRoot = memoriesDir()): Promise<FutureSightListedAnchor[]> {
  const upcoming = sortAnchors(await readZoneAnchors("upcoming", vaultRoot)).map((a) => ({
    ...a,
    zone: "upcoming" as const,
  }));
  const longTerm = sortAnchors(await readZoneAnchors("longTerm", vaultRoot)).map((a) => ({
    ...a,
    zone: "longTerm" as const,
  }));
  return [...upcoming, ...longTerm];
}

export async function countFutureSightAnchors(vaultRoot = memoriesDir()) {
  const upcoming = (await readZoneAnchors("upcoming", vaultRoot)).length;
  const longTerm = (await readZoneAnchors("longTerm", vaultRoot)).length;
  return { total: upcoming + longTerm, upcoming, longTerm };
}

export type SweepFutureSightResult = {
  anchors: FutureSightListedAnchor[];
  swept_expired: string[];
  changed: boolean;
  future_sight_window_days: number;
  future_sight_upcoming_days: number;
};

/**
 * List anchors. Does not delete expired items and does not append pool lines.
 * `swept_expired` is ids still in the files with anchor_end before local today.
 */
export async function sweepFutureSight(
  vaultRoot = memoriesDir(),
): Promise<SweepFutureSightResult> {
  await ensureFutureSightFiles(vaultRoot);
  const storeRoot = storeRootFromVault(vaultRoot);
  const settings = await readFutureSightSettings(storeRoot);
  const tz = await timezoneForVault(vaultRoot);
  const { ts } = stampInTimezone(tz);
  const today = ts.slice(0, 10);

  const beforeUpcoming = await readZoneAnchors("upcoming", vaultRoot);
  const beforeLongTerm = await readZoneAnchors("longTerm", vaultRoot);
  const swept = [...beforeUpcoming, ...beforeLongTerm]
    .filter((a) => a.anchor_end < today)
    .map((a) => a.id);

  const anchors = await listFutureSightAnchors(vaultRoot);
  return {
    anchors,
    swept_expired: swept,
    changed: false,
    future_sight_window_days: settings.windowDays,
    future_sight_upcoming_days: settings.upcomingDays,
  };
}

export function effectiveFutureSightKind(anchor: FutureSightAnchor): FutureSightKind {
  if (anchor.kind === "dated" || anchor.kind === "intent") return anchor.kind;
  return anchor.anchor_start === anchor.anchor_end ? "dated" : "intent";
}

export async function replaceFutureSightAnchor(
  memoriesRoot: string,
  next: FutureSightAnchor,
  updatedAt: string,
): Promise<void> {
  for (const zone of ["upcoming", "longTerm"] as const) {
    const anchors = await readZoneAnchors(zone, memoriesRoot);
    const index = anchors.findIndex((a) => a.id === next.id);
    if (index < 0) continue;
    anchors[index] = { ...next, content: next.content };
    await writeZoneAnchors(zone, anchors, memoriesRoot, updatedAt);
    return;
  }
  throw new Error(`future-sight id missing ${next.id}`);
}

export async function removeFutureSightAnchor(
  memoriesRoot: string,
  id: string,
  updatedAt: string,
): Promise<void> {
  for (const zone of ["upcoming", "longTerm"] as const) {
    const anchors = await readZoneAnchors(zone, memoriesRoot);
    if (!anchors.some((a) => a.id === id)) continue;
    await writeZoneAnchors(
      zone,
      anchors.filter((a) => a.id !== id),
      memoriesRoot,
      updatedAt,
    );
    return;
  }
}

/** Ids in either zone whose anchor_end is before local today. */
export async function expiredFutureSightIds(memoriesRoot: string, today: string): Promise<string[]> {
  const ids: string[] = [];
  for (const zone of ["upcoming", "longTerm"] as const) {
    let text = "";
    try {
      text = await readFile(join(memoriesRoot, "future-sight", `${zone}.md`), "utf8");
    } catch {
      continue;
    }
    if (!text.trim()) continue;
    let anchors;
    try {
      anchors = parseZoneFile(text, zone);
    } catch {
      continue;
    }
    for (const anchor of anchors) {
      if (anchor.anchor_end < today) ids.push(anchor.id);
    }
  }
  return ids;
}
