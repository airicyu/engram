/**
 * CLI ask: same pipeline as POST /ask. Read-only.
 */

import type { AgentRunner } from "../server/agent/runner.ts";
import { runAsk } from "../server/pipeline/ask.ts";
import { arg, cliRunner, cliStore } from "./cli-store.ts";

export async function runCliAsk(runner?: AgentRunner): Promise<void> {
  const { memories } = cliStore();
  const text = await runAsk({
    memoriesRoot: memories,
    runner: cliRunner(runner),
    onLog: (line) => console.error(line),
    question: arg("--q"),
  });
  console.log(text);
}

if (import.meta.main) {
  await runCliAsk();
}
