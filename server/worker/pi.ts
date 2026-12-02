import {
  createAgentSession,
  DefaultResourceLoader,
  getAgentDir,
  ModelRuntime,
  resolveCliModel,
  SessionManager,
  SettingsManager,
  type AgentSession,
} from "@earendil-works/pi-coding-agent";
import { readdir, readFile } from "node:fs/promises";
import {
  clarifyBucketDir,
  memoriesDir,
  poolPendingPath,
  repoRoot,
  storeDir,
} from "../config/paths.ts";
import type { Job } from "../jobs/index.ts";
import { readWorkspace, stampInTimezone } from "../vault/index.ts";
import {
  distillGaps,
  expiredFutureSightIds,
  formatDistillGaps,
  snapshotDistill,
  type DistillGap,
} from "./distill-gate.ts";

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

const WRITE_TOOLS = ["read", "grep", "find", "ls", "edit", "write"] as const;
/** Distill must delete `clarify/pending` after copying into history. write/edit cannot remove a file. */
const DISTILL_TOOLS = [...WRITE_TOOLS, "bash"] as const;
const READ_TOOLS = ["read", "grep", "find", "ls"] as const;

function lastAssistantText(s: AgentSession): string {
  const msgs = s.messages;
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i];
    if (!m || m.role !== "assistant") continue;
    const parts = m.content;
    if (!Array.isArray(parts)) continue;
    const text = parts
      .filter((c): c is { type: "text"; text: string } => c.type === "text")
      .map((c) => c.text)
      .join("");
    if (text.trim()) return text;
  }
  const err = s.agent.state.errorMessage;
  throw new Error(err ? `pi error: ${err}` : "pi empty assistant text");
}

/** Non-empty pending.jsonl lines + clarify/pending/*.md (excluding .gitkeep). */
export async function countDistillWork(): Promise<{
  poolLines: number;
  clarifyPending: number;
  total: number;
}> {
  let poolLines = 0;
  try {
    const raw = await readFile(poolPendingPath(), "utf8");
    poolLines = raw
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0).length;
  } catch {
    poolLines = 0;
  }

  let clarifyPending = 0;
  try {
    const names = await readdir(clarifyBucketDir("pending"));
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
function promptDistillOnly(today: string): string {
  const store = storeDir;
  return [
    `Follow the skill engram-distill.`,
    `Memory store directory (absolute): ${store}`,
    `Local today is ${today} (workspace timezone). Do not treat an event timestamp or a date inside the note as today.`,
    `A week is closed when ${today} is after that week's Sunday. If you create or update a day file in a closed week, rewrite that week's chain file without frontmatter open: true before you stop.`,
    `If you create or update a day file in the still-open ISO week, rewrite that same week path with frontmatter open: true before you stop. Do not write an open month or year unless the user asked this run.`,
    `A month is closed when ${today.slice(0, 7)} is after that month. If you create or update a day in a closed month, or a week file that overlaps a closed month, write that month's chain file after the week file and before you stop.`,
    `A year is closed when ${today.slice(0, 4)} is after that year. If this run touches a closed year, write that year's chain file after its month file and before you stop.`,
    `If a future-sight item has anchor_end before today, rewrite it in this session even when the pool and clarify pending are empty. Dated items end as happened, rescheduled, or dropped. Intent items are not marked done or failed only because the window ended. Do not leave anchor_end before today.`,
    `Absorb clarify/pending, write chain + nodes, archive pool.`,
    `Archive means appending processed lines to memories/pool/archived.jsonl and removing them from pending.jsonl. Move absorbed clarify files from clarify/pending/ to clarify/history/. Saying so in the reply is not enough.`,
    `write and edit cannot delete a file. After the history copy exists, use bash to mv or rm the pending original. Leaving both copies is not done.`,
    `Do NOT create or edit any files under memories/clarify/asking/. Asking generation is a separate program-orchestrated session.`,
  ].join("\n\n");
}

function promptDistillContinue(today: string, gaps: DistillGap[]): string {
  const lines = gaps.map((gap) => {
    if (gap.kind === "pool") return `- pool line still not archived: ${gap.id}`;
    if (gap.kind === "clarify") {
      return `- clarify ${gap.id}.md must leave pending/ and sit in history/ with exactly one non-empty absorbed_at or dismissed_because`;
    }
    if (gap.kind === "week" && gap.open) {
      return `- open week file missing, older than its day files, or missing frontmatter open: true: ${gap.weekId} (days ${gap.days.join(", ")})`;
    }
    if (gap.kind === "week") {
      return `- week file missing, older than its day files, or still marked open: true: ${gap.weekId} (days ${gap.days.join(", ")}; this week is closed)`;
    }
    if (gap.kind === "month") {
      return `- month file missing or older than the day/week files: ${gap.monthId} (days ${gap.days.join(", ")}; this month is closed). Write it after the week file.`;
    }
    if (gap.kind === "year") {
      return `- year file missing or older than the day/week/month files: ${gap.yearId} (days ${gap.days.join(", ")}; this year is closed). Write it after the month file.`;
    }
    return `- future-sight item still has anchor_end before today: ${gap.id}. Rewrite it so the end is today or later, or remove it after writing the day sentence.`;
  });
  return [
    `You stopped before engram-distill finished. Continue in this same session.`,
    `Local today is ${today}. Do not treat an event timestamp as today.`,
    `These artifacts are still missing on disk. Write them, then stop:`,
    ...lines,
    `Do not rewrite chain files that are already correct. Finish the missing archive, clarify moves, and closed week, month, and year files. Write a month file after its week files, and a year file after its month files.`,
    `write and edit cannot delete a file. Use bash mv or rm so each listed clarify id is gone from clarify/pending/.`,
    `Do NOT create or edit any files under memories/clarify/asking/.`,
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

type SessionKind = "ingest" | "ask" | "distill" | "clarify-generate";

async function openPiSession(opts: {
  tools: readonly string[];
  onLog: (line: string) => void;
  label: string;
}): Promise<AgentSession> {
  const agentDir = getAgentDir();
  const loader = new DefaultResourceLoader({
    cwd: repoRoot,
    agentDir,
  });
  await loader.reload();

  const modelRuntime = await ModelRuntime.create();
  const { pi_model } = await readWorkspace();
  const explicit = pi_model
    ? resolveCliModel({
        cliModel: pi_model,
        modelRuntime,
      })
    : null;
  if (explicit?.error) throw new Error(`pi_model ${pi_model}: ${explicit.error}`);
  if (pi_model && !explicit?.model) throw new Error(`pi_model ${pi_model}: unresolved`);
  if (explicit?.model) {
    opts.onLog(`${opts.label} model ${explicit.model.provider}/${explicit.model.id}`);
    if (explicit.warning) opts.onLog(`${opts.label} model warning: ${explicit.warning}`);
  } else {
    opts.onLog(`${opts.label} model pi default`);
  }

  const settingsManager = explicit
    ? SettingsManager.inMemory({
        retry: { enabled: true, maxRetries: 2 },
      })
    : SettingsManager.create(repoRoot, agentDir);
  if (!explicit) {
    settingsManager.applyOverrides({ retry: { enabled: true, maxRetries: 2 } });
  }

  const { session, modelFallbackMessage } = await createAgentSession({
    cwd: repoRoot,
    agentDir,
    tools: [...opts.tools],
    ...(explicit?.model
      ? { model: explicit.model, thinkingLevel: explicit.thinkingLevel ?? "low" }
      : {}),
    modelRuntime,
    resourceLoader: loader,
    sessionManager: SessionManager.inMemory(),
    settingsManager,
  });
  if (!explicit && session.model) {
    opts.onLog(`${opts.label} model ${session.model.provider}/${session.model.id}`);
  }
  if (modelFallbackMessage) opts.onLog(`${opts.label} model fallback: ${modelFallbackMessage}`);

  session.subscribe((event) => {
    if (event.type === "agent_start") opts.onLog(`${opts.label} pi generating`);
    if (event.type === "agent_end") opts.onLog(`${opts.label} pi done`);
    if (event.type === "auto_retry_start") {
      opts.onLog(
        `${opts.label} retry ${event.attempt}/${event.maxAttempts}: ${event.errorMessage.slice(0, 160)}`,
      );
    }
  });
  return session;
}

async function promptSession(session: AgentSession, prompt: string): Promise<string> {
  await session.prompt(prompt);
  return lastAssistantText(session);
}

async function runOnePiSession(opts: {
  tools: readonly string[];
  prompt: string;
  onLog: (line: string) => void;
  label: string;
}): Promise<string> {
  const session = await openPiSession(opts);
  try {
    return await promptSession(session, opts.prompt);
  } finally {
    session.dispose();
  }
}

/**
 * Session A stays open after the first stop. One continuation lists missing
 * week / clarify / pool artifacts. Still missing → throw (caller skips generate).
 */
async function runDistillSession(onLog: (line: string) => void, today: string): Promise<string> {
  const memories = memoriesDir();
  const before = await snapshotDistill(memories);
  const session = await openPiSession({
    tools: DISTILL_TOOLS,
    onLog,
    label: "distill",
  });
  try {
    let text = await promptSession(session, promptDistillOnly(today));
    let gaps = await distillGaps(memories, before, today);
    onLog(`distill gaps: ${formatDistillGaps(gaps)}`);
    if (gaps.length > 0) {
      onLog("distill continue… (same session A)");
      const more = await promptSession(session, promptDistillContinue(today, gaps));
      text = `${text}\n\n${more}`;
      gaps = await distillGaps(memories, before, today);
      onLog(`distill gaps after continue: ${formatDistillGaps(gaps)}`);
    }
    if (gaps.length > 0) {
      throw new Error(`distill incomplete after continue: ${formatDistillGaps(gaps)}`);
    }
    return text;
  } finally {
    session.dispose();
  }
}

async function countAskingFiles(): Promise<number> {
  try {
    const names = await readdir(clarifyBucketDir("asking"));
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
async function runDistillOrchestrated(onLog: (line: string) => void): Promise<DistillRunResult> {
  const before = await countDistillWork();
  onLog(
    `distill work before: poolLines=${before.poolLines} clarifyPending=${before.clarifyPending} total=${before.total}`,
  );

  const todayForGate = stampInTimezone((await readWorkspace()).timezone).ts.slice(0, 10);
  const expiredFuture = await expiredFutureSightIds(memoriesDir(), todayForGate);
  if (before.total === 0 && expiredFuture.length === 0) {
    onLog("distill early-exit: nothing to distill; skip clarify-generate");
    return { text: "early-exit: no pending pool or clarify to distill; skipped clarify-generate" };
  }
  if (before.total === 0) {
    onLog(`distill future-sight only: expired=${expiredFuture.length}; skip clarify-generate after session A`);
  }

  const today = todayForGate;
  onLog(`distill… (session A: engram-distill; today=${today})`);
  const distillText = await runDistillSession(onLog, today);

  const after = await countDistillWork();
  onLog(
    `distill work after: poolLines=${after.poolLines} clarifyPending=${after.clarifyPending} total=${after.total}`,
  );

  if (before.total === 0) {
    return { text: ["## distill", distillText, "", "asking_skipped=future-sight-only"].join("\n") };
  }

  const askingBeforeGenerate = await countAskingFiles();

  onLog("clarify-generate… (session B: engram-clarify-generate)");
  const genText = await runOnePiSession({
    tools: WRITE_TOOLS,
    prompt: promptClarifyGenerate(),
    onLog,
    label: "clarify-generate",
  });

  const askingAfter = await countAskingFiles();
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
): Promise<DistillRunResult> {
  if (job.kind === "distill") {
    return runDistillOrchestrated(onLog);
  }

  const tools = job.kind === "ask" ? READ_TOOLS : WRITE_TOOLS;
  const prompt = job.kind === "ingest" ? promptIngest(job) : promptAsk(job);
  const label: SessionKind = job.kind === "ingest" ? "ingest" : "ask";
  return { text: await runOnePiSession({ tools, prompt, onLog, label }) };
}
