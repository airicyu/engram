import { expect, test } from "bun:test";
import { handlerRunner } from "./runner.ts";
import { runUntilParsed } from "./until-format.ts";

test("format retry resends the parse error until the reply parses", async () => {
  const prompts: string[] = [];
  const runner = handlerRunner((turn) => {
    prompts.push(turn.prompt);
    if (prompts.length === 1) return "not json";
    if (prompts.length === 2) return "still not json";
    return '{"ok":true}';
  });
  const parsed = await runUntilParsed(
    runner,
    { kind: "distill", prompt: "Return JSON only.", onLog: () => {} },
    (text) => JSON.parse(text) as { ok: boolean },
  );
  expect(parsed).toEqual({ ok: true });
  expect(prompts).toHaveLength(3);
  expect(prompts[1]).toContain("did not match the required format");
  expect(prompts[2]).toContain("did not match the required format");
});
