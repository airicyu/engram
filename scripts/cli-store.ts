/**
 * Shared CLI store path and optional runner injection for tests.
 */

import { join } from "node:path";
import type { AgentRunner } from "../server/agent/runner.ts";
import { selectAgent } from "../server/agent/select.ts";
import { memoriesDir, readSetting, storeDir } from "../server/config/paths.ts";
import { fakeCliRunner } from "./fake-runner.ts";

export function cliStore(): { store: string; memories: string } {
  const flag = process.argv.indexOf("--store");
  const store = flag >= 0 ? process.argv[flag + 1] : storeDir;
  if (!store || store.startsWith("--")) throw new Error("missing --store");
  return { store, memories: join(store, "memories") };
}

export function cliRunner(injected?: AgentRunner): AgentRunner {
  if (injected) return injected;
  if (readSetting("ENGRAM_TEST_FAKE_RUNNER") === "1") return fakeCliRunner;
  return selectAgent();
}

export function arg(flag: string): string {
  const i = process.argv.indexOf(flag);
  const value = i >= 0 ? process.argv[i + 1] : "";
  if (!value || value.startsWith("--")) throw new Error(`missing ${flag}`);
  return value;
}

export { memoriesDir };
