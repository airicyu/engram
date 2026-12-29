# 0.20.1 — Distill assigns pool events to the day the content belongs to

← [GUIDELINES](../GUIDELINES.md) · previous: [0.20.0](../0.20.0/INDEX.md) (`in progress`) · [changelog](../../../changelog.md) · [version](../../../version.md)

**Status:** `shipped` (2026-12-29)

> **Product sentence:** After 0.14.0 the program chose pool day ids from `ts` and from a first line that was exactly `YYYY-MM-DD`. Backfill whose true day lived in the event text was written to the send day. This version asks the model to assign each pool event to the calendar day or days the content belongs to. The program validates those ids, writes those day files, and runs the existing week, month, and year gate from the days written this run. Prompt markdown stays under `.agents/skills/`. UI compose stays `POST /events`.

> **Decisions still open before start: none.**

0.14.0 through 0.20.0 are still `in progress` because the user has not said ship those versions. This patch is opened and shipped because the user asked to ship this backfill fix as 0.20.1.

## Compared with 0.20.0

| Behavior | 0.20.0 | 0.20.1 |
|----------|--------|--------|
| Pool day ids | `ts` local date, plus a first line that is exactly `YYYY-MM-DD` | Model assigns each event to the day or days the content belongs to |
| Backfill | A leading `D/M` or a date inside the sentence stayed on the send day | The assigned day is written; the send day is written only when an event is assigned to it |
| Week / month / year after backfill | Gate followed the send-day ids | Gate follows the assigned days written this run |

## Decided

| # | Topic | Decision |
|---|--------|----------|
| 1 | Day assign | After clarify absorb, and before pool day writes, one model call receives the batch pool events. The reply is JSON `{ "events": [{ "id", "days": ["YYYY-MM-DD"] }] }`. Every batch event id appears exactly once. Each `days` array has at least one valid day id. The model assigns each event to the calendar day or days the content belongs to. `ts` is the send time. Backfill is normal. When the event does not indicate another day, the model uses the local calendar date of `ts`. The program writes a day file only for a day named in that reply, and pastes only the events assigned to that day. The program does not assign a pool event from `ts` or from a first-line date. |
| 2 | Chain gate | `daysWritten` for the chain gate is the assigned days from decision 1, plus any day written by clarify absorb or future-sight. An ended week, month, or year is rewritten when this run wrote a day in that block, under the existing gate. The current ISO week gets an `open: true` draft when this run wrote a day in that week. An open month or year is still not written. |
| 3 | Disk check | After a pool day write, the program appends missing legal attachment embeds from the events assigned to that day. The disk check uses those same assigned days. |
| 4 | Contracts | Update `docs/data-spec.md`, `docs/architecture/orchestration.md`, `AGENTS.md`, and `.agents/skills/engram-distill/` so day assignment is a model reply and path writes stay in the program. Add `.agents/skills/engram-distill/assign.md`. `day.md` uses the events assigned to that day. Do not change vault paths. Do not change `docs/api.md` `missing_days`, which still uses the span of parseable `ts` dates. |
| 5 | Tests | `bun test` stays green. A parse test rejects a missing event id and an invalid day id. A backfill test seeds a pool event whose `ts` is a later send day, uses a fake assign reply that names an ended day in 2020, and asserts that day file exists, the send-day file does not, and the ended week, month, and year files are rewritten. A second backfill test assigns an event to the first day of the current month when that day is not today, and asserts the current month file is not written. Tests use temp stores. They do not read a live vault. |

## Out of scope

- Shipping 0.14.0 through 0.20.0
- Changing `output.missing_days`
- Asking the program to parse `D/M` or other date wording in TypeScript
- Giving the model vault tools
- Changing vault paths
- Commit, tag, or push

## Acceptance

- [x] A pool event whose fake assign reply names a day other than the `ts` local date writes that named day file and does not write the send-day file.
- [x] That backfill rewrites the ended week, month, and year of the assigned day.
- [x] A backfill into the current month writes the assigned day and does not write the current month file.
- [x] `docs/data-spec.md` says the model assigns the day from event content and that `ts` is the send time. `docs/architecture/orchestration.md` names the pool day-assign stage. `.agents/skills/engram-distill/assign.md` is the assign prompt.
- [x] `bun test` passes. Tests do not read a live vault.

## Tracks

| Order | Work |
|-------|------|
| 1 | Day-assign call, assigned day writes, chain gate from those days, prompt and contract updates, tests. `bun test`. |

## Anchor files

`server/pipeline/distill-assign.ts`, `server/pipeline/distill.ts`, `server/pipeline/distill-day.ts`, `server/pipeline/check.ts`, `.agents/skills/engram-distill/assign.md`, `.agents/skills/engram-distill/day.md`, `docs/data-spec.md`, `docs/architecture/orchestration.md`
