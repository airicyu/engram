/**
 * Session A: snapshot the batch, run staged model calls, archive, then disk-check.
 * The program chooses paths. The model returns markdown or JSON.
 */

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { AgentRunner } from "../agent/runner.ts";
import { endedOpenChain } from "../chain/open-chain.ts";
import { expiredFutureSightIds, listFutureSightAnchors } from "../future-sight/index.ts";
import { readWorkspaceFrom, stampInTimezone } from "../vault/memories.ts";
import { rewriteThisRunChainFiles } from "./chain-links.ts";
import { readJsonlLines, runDiskCheck } from "./check.ts";
import { absorbClarify } from "./distill-clarify.ts";
import {
  assignPoolDays,
  assignmentDaysByEventId,
  daysFromAssignments,
  eventsForDay,
} from "./distill-assign.ts";
import { writePoolDay } from "./distill-day.ts";
import { rewriteFutureSight } from "./distill-future.ts";
import { assertNoThisRunNodeCollision, collectNodeCreates, rewriteNodes, writeSkeletons } from "./distill-nodes.ts";
import { writeRollups } from "./distill-rollup.ts";
import { listNodeIndex, readOptional, storeRootFromMemories } from "./files.ts";
import { requiredChain, type PoolEvent } from "./gate.ts";

export type DistillSessionAResult = {
  text: string;
  startedWithPoolOrClarify: boolean;
  daysWritten: string[];
  nodesWritten: string[];
};

export type DistillOptions = {
  memoriesRoot: string;
  runner: AgentRunner;
  onLog: (line: string) => void;
  beforeCheck?: () => Promise<void>;
};

type Batch = {
  poolLines: string[];
  events: PoolEvent[];
  clarify: Array<{ id: string; markdown: string }>;
};

export async function runDistillSessionA(opts: DistillOptions): Promise<DistillSessionAResult> {
  const { memoriesRoot, runner, onLog } = opts;
  const ws = await readWorkspaceFrom(storeRootFromMemories(memoriesRoot));
  const stamp = stampInTimezone(ws.timezone);
  const today = stamp.ts.slice(0, 10);
  const batch = await snapshotBatch(memoriesRoot);
  const expired = await expiredFutureSightIds(memoriesRoot, today);
  const endedOpen = await endedOpenChain(memoriesRoot, today);
  const endedOpenCount = endedOpen.week.length + endedOpen.month.length + endedOpen.year.length;
  const startedWithPoolOrClarify = batch.poolLines.length + batch.clarify.length > 0;
  const nodeIdsAtStart = new Set((await listNodeIndex(memoriesRoot)).map((n) => n.id));
  const nodeCreate = collectNodeCreates(batch.events);
  const daysWritten = new Set<string>();
  const nodesWritten = new Set<string>();
  let assignedDays: Record<string, string[]> = {};

  onLog(
    `distill snapshot pool=${batch.poolLines.length} clarify=${batch.clarify.length} future=${expired.length} endedOpen=${endedOpenCount} today=${today}`,
  );

  if (!startedWithPoolOrClarify && expired.length === 0 && endedOpenCount === 0) {
    onLog("distill early-exit: nothing to distill");
    return {
      text: "early-exit: no pending pool, clarify, future-sight, or ended open chain",
      startedWithPoolOrClarify: false,
      daysWritten: [],
      nodesWritten: [],
    };
  }

  const futureSightOnly = !startedWithPoolOrClarify && expired.length > 0;
  const rollupOnly = !startedWithPoolOrClarify && expired.length === 0;

  if (startedWithPoolOrClarify) {
    for (const file of batch.clarify) {
      await absorbClarify({
        memoriesRoot,
        runner,
        onLog,
        today,
        language: ws.memory_language,
        stamp: stamp.ts,
        file,
        daysWritten,
        nodesWritten,
      });
    }
    if (batch.events.length > 0) {
      const assignments = await assignPoolDays({
        runner,
        onLog,
        today,
        language: ws.memory_language,
        timeZone: ws.timezone,
        events: batch.events,
      });
      assignedDays = assignmentDaysByEventId(assignments);
      for (const day of daysFromAssignments(assignments)) {
        await writePoolDay({
          memoriesRoot,
          runner,
          onLog,
          today,
          language: ws.memory_language,
          day,
          events: eventsForDay(batch.events, assignments, day),
        });
        daysWritten.add(day);
      }
    }
  }

  if (expired.length > 0) {
    const anchors = await listFutureSightAnchors(memoriesRoot);
    for (const id of expired) {
      const item = anchors.find((a) => a.id === id);
      if (!item) continue;
      await rewriteFutureSight({
        memoriesRoot,
        runner,
        onLog,
        today,
        language: ws.memory_language,
        stamp: stamp.ts,
        item,
        daysWritten,
      });
    }
  }

  const required = requiredChain(today, [...daysWritten], endedOpen);
  await writeRollups({
    memoriesRoot,
    runner,
    onLog,
    today,
    language: ws.memory_language,
    required,
  });

  if (!futureSightOnly && !rollupOnly) {
    await writeSkeletons(memoriesRoot, nodeCreate);
    await rewriteNodes({
      memoriesRoot,
      runner,
      onLog,
      today,
      language: ws.memory_language,
      events: batch.events,
      daysWritten: [...daysWritten],
      nodesWritten,
      nodeCreateIds: [...nodeCreate.keys()],
      nodeIdsAtStart,
    });
  }

  const chainFiles = [
    ...[...daysWritten].map((id) => ({ level: "day" as const, id })),
    ...required.weeks.map((id) => ({ level: "week" as const, id })),
    ...required.months.map((id) => ({ level: "month" as const, id })),
    ...required.years.map((id) => ({ level: "year" as const, id })),
  ];
  await rewriteThisRunChainFiles(memoriesRoot, chainFiles);

  if (!futureSightOnly && !rollupOnly) {
    await assertNoThisRunNodeCollision({
      memoriesRoot,
      nodesWritten,
      nodeCreateIds: [...nodeCreate.keys()],
    });
  }

  if (batch.poolLines.length > 0) {
    await archivePool(memoriesRoot, batch.poolLines);
    onLog(`distill archived ${batch.poolLines.length} pool lines`);
  }

  if (opts.beforeCheck) await opts.beforeCheck();
  await runDiskCheck({
    memoriesRoot,
    today,
    required,
    clarifyIds: batch.clarify.map((f) => f.id),
    nodeCreateIds: futureSightOnly || rollupOnly ? [] : [...nodeCreate.keys()],
    expiredFutureSightIds: expired,
    daysWritten: [...daysWritten],
    chainFiles,
    nodeFiles: [...new Set([...nodesWritten, ...(futureSightOnly || rollupOnly ? [] : [...nodeCreate.keys()])])],
    poolEvents: batch.events,
    assignedDays,
    checkPoolEmbeds: startedWithPoolOrClarify,
  });

  return {
    text: `distill wrote days=${[...daysWritten].sort().join(",") || "none"}`,
    startedWithPoolOrClarify,
    daysWritten: [...daysWritten].sort(),
    nodesWritten: [...nodesWritten].sort(),
  };
}

async function snapshotBatch(memoriesRoot: string): Promise<Batch> {
  const poolLines = await readJsonlLines(join(memoriesRoot, "pool", "pending.jsonl"));
  const events: PoolEvent[] = [];
  for (const line of poolLines) {
    try {
      events.push(JSON.parse(line) as PoolEvent);
    } catch {
      events.push({ raw: line });
    }
  }
  const clarify: Array<{ id: string; markdown: string }> = [];
  let names: string[] = [];
  try {
    names = await readdir(join(memoriesRoot, "clarify", "pending"));
  } catch {
    names = [];
  }
  for (const name of names.sort()) {
    if (!name.endsWith(".md") || name === ".gitkeep") continue;
    const markdown = await readFile(join(memoriesRoot, "clarify", "pending", name), "utf8");
    clarify.push({ id: name.slice(0, -3), markdown });
  }
  return { poolLines, events, clarify };
}

async function archivePool(memoriesRoot: string, batchLines: string[]): Promise<void> {
  const pendingPath = join(memoriesRoot, "pool", "pending.jsonl");
  const archivedPath = join(memoriesRoot, "pool", "archived.jsonl");
  await mkdir(join(memoriesRoot, "pool"), { recursive: true });
  const archived = await readOptional(archivedPath);
  const prefix = archived && !archived.endsWith("\n") ? `${archived}\n` : (archived ?? "");
  await writeFile(archivedPath, `${prefix}${batchLines.join("\n")}\n`, "utf8");
  const current = await readJsonlLines(pendingPath);
  const remainingCounts = new Map<string, number>();
  for (const line of batchLines) remainingCounts.set(line, (remainingCounts.get(line) ?? 0) + 1);
  const kept: string[] = [];
  for (const line of current) {
    const left = remainingCounts.get(line) ?? 0;
    if (left > 0) {
      remainingCounts.set(line, left - 1);
      continue;
    }
    kept.push(line);
  }
  await writeFile(pendingPath, kept.length ? `${kept.join("\n")}\n` : "", "utf8");
}
