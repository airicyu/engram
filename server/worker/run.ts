/**
 * Skill job order: prompts, early exit, Session A then Session B.
 * The runner is chosen once per job. This file does not import an SDK.
 */

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { AgentRunner } from "../agent/runner.ts";
import { memoriesDir, storeDir } from "../config/paths.ts";
import { clearEndedOpenChain, formatEndedOpenChain } from "../../.agents/skills/engram-distill/scripts/open-chain.ts";
import { expiredFutureSightIds } from "../future-sight/index.ts";
import type { Job } from "../jobs/index.ts";
import { readWorkspace, stampInTimezone } from "../vault/index.ts";

/** Ceiling for new asking files in one clarify-generate session. Zero is allowed. */
export const CLARIFY_GENERATE_MAX = 5;

/**
 * Mechanical quota. Does not read the question.
 * Zero new files succeed only when the assistant reply is non-empty.
 */
export function clarifyQuotaResult(
  newCount: number,
  reply: string,
): { skipReason?: string } {
  if (newCount > CLARIFY_GENERATE_MAX) {
    throw new Error(
      `clarify-generate created ${newCount} asking files; max is ${CLARIFY_GENERATE_MAX}`,
    );
  }
  if (newCount === 0) {
    const skipReason = reply.trim();
    if (!skipReason) {
      throw new Error("clarify-generate wrote no questions and no skip reason");
    }
    return { skipReason };
  }
  return {};
}

/** Non-empty pending.jsonl lines + clarify/pending/*.md (excluding .gitkeep). */
export async function countDistillWork(memoriesRoot = memoriesDir()): Promise<{
  poolLines: number;
  clarifyPending: number;
  total: number;
}> {
  let poolLines = 0;
  try {
    const raw = await readFile(join(memoriesRoot, "pool", "pending.jsonl"), "utf8");
    poolLines = raw
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0).length;
  } catch {
    poolLines = 0;
  }

  let clarifyPending = 0;
  try {
    const names = await readdir(join(memoriesRoot, "clarify", "pending"));
    clarifyPending = names.filter((n) => n.endsWith(".md") && n !== ".gitkeep").length;
  } catch {
    clarifyPending = 0;
  }

  return { poolLines, clarifyPending, total: poolLines + clarifyPending };
}

function promptIngest(job: Job): string {
  const store = storeDir;
  return [
    `Follow the skill engram-ingest.`,
    `Memory store directory (absolute): ${store}`,
    `User event to capture:`,
    job.input.raw ?? "",
  ].join("\n\n");
}

function promptAsk(job: Job): string {
  const store = storeDir;
  return [
    `Follow the skill engram-ask.`,
    `Memory store directory (absolute): ${store}`,
    `Read memories/chain/ (day/week/month/year), memories/pool/pending.jsonl, and memories/future-sight/ (upcoming.md + longTerm.md). Do not read archived.jsonl or memories/nodes/.`,
    `If a week file has frontmatter open: true, say that week is in progress through today, not a finished week.`,
    `Question:`,
    job.input.q ?? "",
  ].join("\n\n");
}

/** Session A — distill only; never write asking. */
function promptDistillOnly(today: string, endedOpen: string): string {
  const store = storeDir;
  return [
    `Follow the skill engram-distill.`,
    `Memory store directory (absolute): ${store}`,
    `Local today is ${today} (workspace timezone). Do not treat an event timestamp or a date inside the note as today. A YYYY-MM-DD the user wrote as the day to record is a day file to write, in addition to the timestamp's local date. Writing a day in an ended week, month, or year means rewrite that block.`,
    `Ended blocks that still say open: true (already determined):\n${endedOpen}\nRewrite every listed id. none under a heading means that level has nothing to close. After this session the program removes a leftover open flag. It does not rewrite the prose.`,
    `Do NOT create or edit any files under memories/clarify/asking/. Asking generation is a separate program-orchestrated session.`,
  ].join("\n\n");
}

/** Session B — clarify-generate only. */
export function promptClarifyGenerate(): string {
  const store = storeDir;
  return [
    `Follow the skill engram-clarify-generate.`,
    `Memory store directory (absolute): ${store}`,
    `Create NEW files under memories/clarify/asking/ only when this distill left an askable gap.`,
    `Quota: at most ${CLARIFY_GENERATE_MAX} new asking files this session. Zero is allowed. One fact per file.`,
    `If you write none, reply with one sentence saying why there is nothing to ask.`,
    `Do not ask whether a calendar day with no day file had anything worth recording. Do not read jobs/.`,
  ].join("\n\n");
}

async function countAskingFiles(memoriesRoot: string): Promise<number> {
  try {
    const names = await readdir(join(memoriesRoot, "clarify", "asking"));
    return names.filter((n) => n.endsWith(".md") && n !== ".gitkeep").length;
  } catch {
    return 0;
  }
}

export type DistillRunResult = { text: string; clarifySkipReason?: string };

/**
 * Program-orchestrated distill (see docs/architecture/orchestration.md):
 * Session A distill-only → (if work) Session B clarify-generate.
 * New asking files: 0 with a reason, or 1–5. No minimum and no retry.
 */
export async function runDistillOrchestrated(
  onLog: (line: string) => void,
  runner: AgentRunner,
  memoriesRoot = memoriesDir(),
): Promise<DistillRunResult> {
  const before = await countDistillWork(memoriesRoot);
  onLog(
    `distill work before: poolLines=${before.poolLines} clarifyPending=${before.clarifyPending} total=${before.total}`,
  );

  const todayForGate = stampInTimezone((await readWorkspace()).timezone).ts.slice(0, 10);
  const endedOpen = formatEndedOpenChain(await clearEndedOpenChain(memoriesRoot, todayForGate));
  onLog(`distill ended open blocks:\n${endedOpen}`);
  const expiredFuture = await expiredFutureSightIds(memoriesRoot, todayForGate);
  if (before.total === 0 && expiredFuture.length === 0) {
    onLog("distill early-exit: nothing to distill; skip clarify-generate");
    return { text: "early-exit: no pending pool or clarify to distill; skipped clarify-generate" };
  }
  if (before.total === 0) {
    onLog(`distill future-sight only: expired=${expiredFuture.length}; skip clarify-generate after session A`);
  }

  const today = todayForGate;
  onLog(`distill… (session A: engram-distill; today=${today})`);
  const distillText = await runner.run({
    kind: "distill",
    prompt: promptDistillOnly(today, endedOpen),
    onLog,
  });

  const after = await countDistillWork(memoriesRoot);
  onLog(
    `distill work after: poolLines=${after.poolLines} clarifyPending=${after.clarifyPending} total=${after.total}`,
  );

  if (before.total === 0) {
    return { text: ["## distill", distillText, "", "asking_skipped=future-sight-only"].join("\n") };
  }

  const askingBeforeGenerate = await countAskingFiles(memoriesRoot);

  onLog("clarify-generate… (session B: engram-clarify-generate)");
  const genText = await runner.run({
    kind: "clarify-generate",
    prompt: promptClarifyGenerate(),
    onLog,
  });

  const askingAfter = await countAskingFiles(memoriesRoot);
  const created = Math.max(0, askingAfter - askingBeforeGenerate);
  onLog(`clarify-generate asking count: total=${askingAfter} new=${created}`);
  const quota = clarifyQuotaResult(created, genText);

  const text = [
    "## distill",
    distillText,
    "",
    "## clarify-generate",
    genText,
    "",
    `asking_new=${created}`,
  ]
    .filter(Boolean)
    .join("\n");
  return quota.skipReason ? { text, clarifySkipReason: quota.skipReason } : { text };
}

export async function runSkillJob(
  job: Job,
  onLog: (line: string) => void,
  runner?: AgentRunner,
): Promise<DistillRunResult> {
  const selected = runner ?? (await import("../agent/select.ts")).selectAgent();
  if (job.kind === "distill") {
    return runDistillOrchestrated(onLog, selected);
  }

  const kind = job.kind === "ingest" ? "ingest" : "ask";
  const prompt = job.kind === "ingest" ? promptIngest(job) : promptAsk(job);
  return { text: await selected.run({ kind, prompt, onLog }) };
}
