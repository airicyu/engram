/**
 * CLI ingest: same pipeline as POST /ingest, then a local store commit.
 */

import type { AgentRunner } from "../server/agent/runner.ts";
import { commitStore } from "../server/git/store-git.ts";
import { runIngest } from "../server/pipeline/ingest.ts";
import { arg, cliRunner, cliStore } from "./cli-store.ts";

export async function runCliIngest(runner?: AgentRunner): Promise<void> {
  const { store, memories } = cliStore();
  const result = await runIngest({
    memoriesRoot: memories,
    runner: cliRunner(runner),
    onLog: (line) => console.error(line),
    raw: arg("--raw"),
  });
  console.log(result.text);
  await commitStore(store, { op: "ingest", id: "cli" });
}

if (import.meta.main) {
  await runCliIngest();
}
