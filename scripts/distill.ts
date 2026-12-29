/**
 * CLI distill: same pipeline as POST /distill, then a local store commit.
 */

import type { AgentRunner } from "../server/agent/runner.ts";
import { commitStore } from "../server/git/store-git.ts";
import { runDistillOrchestrated } from "../server/worker/run.ts";
import { cliRunner, cliStore } from "./cli-store.ts";

export async function runCliDistill(runner?: AgentRunner): Promise<void> {
  const { store, memories } = cliStore();
  const result = await runDistillOrchestrated((line) => console.error(line), cliRunner(runner), memories);
  console.log(result.text);
  await commitStore(store, { op: "distill", id: "cli" });
}

if (import.meta.main) {
  await runCliDistill();
}
