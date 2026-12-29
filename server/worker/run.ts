/**
 * Job entry: distill, ask, and ingest call the program pipelines.
 * The runner is chosen once per job. This file does not import an SDK.
 */

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { AgentRunner } from "../agent/runner.ts";
import { memoriesDir } from "../config/paths.ts";
import type { Job } from "../jobs/index.ts";
import { runAsk } from "../pipeline/ask.ts";
import { CLARIFY_GENERATE_MAX, runClarifyGenerate } from "../pipeline/clarify-generate.ts";
import { runDistillSessionA } from "../pipeline/distill.ts";
import { runIngest } from "../pipeline/ingest.ts";

export { CLARIFY_GENERATE_MAX };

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

export type DistillRunResult = { text: string; clarifySkipReason?: string };

export async function runDistillOrchestrated(
  onLog: (line: string) => void,
  runner: AgentRunner,
  memoriesRoot = memoriesDir(),
  beforeCheck?: () => Promise<void>,
): Promise<DistillRunResult> {
  const sessionA = await runDistillSessionA({ memoriesRoot, runner, onLog, beforeCheck });
  if (!sessionA.startedWithPoolOrClarify) {
    return { text: sessionA.text };
  }
  const sessionB = await runClarifyGenerate({
    memoriesRoot,
    runner,
    onLog,
    daysWritten: sessionA.daysWritten,
    nodesWritten: sessionA.nodesWritten,
  });
  const text = ["## distill", sessionA.text, "", "## clarify-generate", sessionB.text].join("\n");
  return sessionB.skipReason ? { text, clarifySkipReason: sessionB.skipReason } : { text };
}

export async function runPipelineJob(
  job: Job,
  onLog: (line: string) => void,
  runner?: AgentRunner,
  memoriesRoot = memoriesDir(),
): Promise<DistillRunResult> {
  const selected = runner ?? (await import("../agent/select.ts")).selectAgent();
  if (job.kind === "distill") {
    return runDistillOrchestrated(onLog, selected, memoriesRoot);
  }
  if (job.kind === "ingest") {
    const result = await runIngest({
      memoriesRoot,
      runner: selected,
      onLog,
      raw: job.input.raw ?? "",
    });
    return { text: result.text };
  }
  const text = await runAsk({
    memoriesRoot,
    runner: selected,
    onLog,
    question: job.input.q ?? "",
  });
  return { text };
}
