/**
 * CLI node merge or delete. Merge needs a model call. Delete does not.
 */

import type { AgentRunner } from "../server/agent/runner.ts";
import { runNodeDelete, runNodeMerge } from "../server/pipeline/node.ts";
import { arg, cliRunner, cliStore } from "./cli-store.ts";

export async function runCliNode(runner?: AgentRunner): Promise<void> {
  const { memories } = cliStore();
  const mode = process.argv[2];
  if (mode === "merge") {
    const text = await runNodeMerge({
      memoriesRoot: memories,
      runner: cliRunner(runner),
      onLog: (line) => console.error(line),
      fromId: arg("--from"),
      intoId: arg("--into"),
    });
    console.log(text);
    return;
  }
  if (mode === "delete") {
    console.log(await runNodeDelete({ memoriesRoot: memories, id: arg("--id") }));
    return;
  }
  throw new Error("usage: bun run node -- merge --from ID --into ID | delete --id ID");
}

if (import.meta.main) {
  await runCliNode();
}
