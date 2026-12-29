# 0.15.0 — Close the program-writer surface

← [GUIDELINES](../GUIDELINES.md) · previous: [0.14.0](../0.14.0/INDEX.md) (`in progress`) · [changelog](../../../changelog.md) · [version](../../../version.md) · HOW: [docs/how.md](./docs/how.md) · WHY: [docs/reasoning.md](./docs/reasoning.md)

**Status:** `in progress`

> **Product sentence:** After 0.14.0 the program writes the vault. This version makes the remaining user-facing copy, leftover writer helpers, and pipeline file split match that fact. UI compose stays mechanical `POST /events`. Ask copy says the program selects files and may paste one named node. Distill Session A is split so no pipeline file stays a mixed stage list over 400 code lines. The roadmap-version design-review prompt and stop rule no longer treat a program pipeline as a HIGH violation.

> **Decisions still open before start: none.**

0.14.0 is still `in progress` because the user has not said ship. This version is opened because the remaining surface still describes the old skill writer. That is a soft-rule exception the user already authorized by asking to continue until the target architecture is done.

## Document map

| File | Role |
|------|------|
| [INDEX.md](./INDEX.md) | WHAT |
| [docs/how.md](./docs/how.md) | File split, copy strings, leftover helpers |
| [docs/reasoning.md](./docs/reasoning.md) | Why this is a close-out, not a second architecture flip |
| [HANDOFF.md](./HANDOFF.md) | Implementation handoff |

## Compared with 0.14.0

| Behavior | 0.14.0 | 0.15.0 |
|----------|--------|--------|
| UI compose | `POST /events` | Unchanged |
| Ask UI lead | Says a skill reads chain and skips nodes | Says the program selects chain, pending, future-sight, and at most one named node |
| Future-sight UI lead | Says opening the view writes expired items to pending | Says the view is read-only; distill rewrites expired items |
| Distill code | `server/pipeline/distill.ts` holds every Session A stage | Session A orchestration stays in `distill.ts`; clarify, day, future-sight, rollup, and node stages move to sibling files |
| Design-review prompt | HIGH if distill is a server pipeline | HIGH if the model writes the vault or a TypeScript prose grader appears |

## Decided

| # | Topic | Decision |
|---|--------|----------|
| 1 | UI compose | `#/events` still posts `POST /events`. Attachments stay on that mechanical path. This version does not switch compose to `POST /ingest`. |
| 2 | Ask copy | `web/i18n.js` ask lead, in `zh-Hant` and `en`, says the program reads chain, pending, and future-sight, and pastes one node file only when the question names that node. It does not say a skill skips node files. |
| 3 | Future-sight copy | `memory.future_lead` in `zh-Hant` is 「此頁列出近端與長期錨點，不改寫它們。過期項由 distill 改寫。」 In `en` it is "This page lists upcoming and long-term anchors and does not rewrite them. Distill rewrites expired items." |
| 4 | Search copy | `seek.search_lead` in both locales drops the Pi name and keeps the meaning that search is a file read with no model job. |
| 5 | Distill split | `runDistillSessionA` stays in `server/pipeline/distill.ts`. Clarify absorb, pool day write, future-sight rewrite, rollup writes, and node rewrite move to `distill-clarify.ts`, `distill-day.ts`, `distill-future.ts`, `distill-rollup.ts`, and `distill-nodes.ts`. Behavior stays the 0.14.0 INDEX. Each new file starts with an English responsibility header. After the split, `distill.ts` and each sibling stay at or under 400 code lines. |
| 6 | Leftover helper | Distill does not call `clearEndedOpenChain`. The open-chain script may keep `endedOpenChain` for listing. `clearEndedOpenChain` may remain for the existing unit test. No production distill path strips `open: true` before the rollup rewrite. |
| 7 | Review prompt | `.agents/skills/roadmap-version/prompts.md` design-review prompt, including the hard-contract paragraph and the HIGH examples, says: the program writes the vault; the model returns text and has no vault tools; no dream staging, approve, or report UI; no setup wizard. A program pipeline is allowed. A TypeScript diary-style grader is not. HIGH examples must not treat writing distill as a server pipeline as a violation. `.agents/skills/roadmap-version/SKILL.md` stop rule changes from “memory writing becomes a server engine” to “the model writes the vault, or dream report / approve is brought in.” |
| 8 | Contracts | Update `web/i18n.js`, `.env.example` runner comment so it names distill, ask, and ingest, and `docs/architecture/orchestration.md` so the Session A anchor lists `distill.ts` plus the five sibling files in decision 5. Do not change vault paths. Do not ship 0.14.0 or 0.15.0. |
| 9 | Tests | `bun test` stays green. Existing pipeline tests keep covering distill. A contract test asserts both locales of the ask lead say the program may include one named node file and do not say a skill skips node files. The same test asserts both locales of the future-sight lead say the page lists anchors and does not rewrite them. The same test asserts both locales of the search lead no longer name Pi, and still say search is a file read with no model job. Tests use temp stores or repo fixtures. They do not read a live vault. |

## Out of scope

- Shipping, commit, tag, or push
- Switching UI compose to `POST /ingest`
- UI for node merge or delete
- Changing 0.14.0 stage order, reply shapes, or vault paths
- Dream staging, approve, or a prose linter

## Acceptance

- [ ] Ask lead in both locales says the program may include one named node file. It does not say a skill skips node files.
- [ ] Future-sight lead in both locales says the page lists anchors and does not rewrite them.
- [ ] Search lead in both locales does not name Pi and still says search is a file read with no model job.
- [ ] `#/events` still posts `POST /events`.
- [ ] `server/pipeline/distill.ts` orchestrates Session A. Clarify, day, future-sight, rollup, and node stages live in the sibling files named in decision 5. Those files and `distill.ts` are each at most 400 code lines.
- [ ] Distill production code calls `endedOpenChain` and does not call `clearEndedOpenChain`.
- [ ] The roadmap-version design-review prompt and `SKILL.md` stop rule allow a program pipeline and still ban model vault writes, dream/approve, and a prose grader.
- [ ] `.env.example` runner comment names distill, ask, and ingest. `docs/architecture/orchestration.md` lists `distill.ts` and the five sibling files.
- [ ] `bun test` passes. Tests do not read a live vault.

## Tracks

| Order | Work |
|-------|------|
| 1 | Split distill stages. Keep `bun test` green. |
| 2 | UI copy, `.env.example`, design-review prompt, contract test. Browser-check `#/seek` ask lead and `#/memory` future-sight lead. |

## Anchor files

`server/pipeline/distill.ts`, `server/pipeline/distill-clarify.ts`, `server/pipeline/distill-day.ts`, `server/pipeline/distill-future.ts`, `server/pipeline/distill-rollup.ts`, `server/pipeline/distill-nodes.ts`, `web/i18n.js`, `web/app.js`, `.agents/skills/roadmap-version/prompts.md`, `.agents/skills/roadmap-version/SKILL.md`, `.env.example`, `docs/architecture/orchestration.md`, `server/test/shell-ui.test.ts`
