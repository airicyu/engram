import { expect, test } from "bun:test";
import { requiredChain } from "./gate.ts";

test("chain gate lists current week and ended parents", () => {
  const endedOpen = { week: [], month: [], year: [] };
  const current = requiredChain("2026-12-22", ["2026-12-22"], endedOpen);
  expect(current.currentWeek).toBeTruthy();
  expect(current.weeks).toContain(current.currentWeek);
  expect(current.months).toEqual([]);
  expect(current.years).toEqual([]);

  const ended = requiredChain("2026-12-22", ["2026-11-02"], endedOpen);
  expect(ended.weeks.length).toBe(1);
  expect(ended.months).toContain("2026-11");
  expect(ended.years).toEqual([]);
});
