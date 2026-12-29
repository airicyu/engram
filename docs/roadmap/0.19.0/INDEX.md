# 0.19.0 — Program drops duplicate clarify questions

← [GUIDELINES](../GUIDELINES.md) · previous: [0.18.0](../0.18.0/INDEX.md) (`in progress`) · [changelog](../../../changelog.md) · [version](../../../version.md) · HOW: [docs/how.md](./docs/how.md) · WHY: [docs/reasoning.md](./docs/reasoning.md)

**Status:** `in progress`

> **Product sentence:** After 0.18.0 the program writes first-mention chain wikilinks, but clarify-generate still trusts the model not to repeat a question already in asking or pending, and not to return the same question twice. Those checks are exact string matches. This version makes the program drop those duplicate questions before it writes asking files. The model still chooses the question text. Prompt markdown stays under `.agents/skills/`. UI compose stays `POST /events`.

> **Decisions still open before start: none.**

0.14.0 through 0.18.0 are still `in progress` because the user has not said ship. This version is opened because remaining deterministic clarify-generate work still sits in the model reply. That is a soft-rule exception the user already authorized by asking to continue until the target architecture is done.

## Document map

| File | Role |
|------|------|
| [INDEX.md](./INDEX.md) | WHAT |
| [docs/how.md](./docs/how.md) | Duplicate drop, skip reason, tests |
| [docs/reasoning.md](./docs/reasoning.md) | Why duplicate drop leaves the model |
| [HANDOFF.md](./HANDOFF.md) | Implementation handoff |

## Compared with 0.18.0

| Behavior | 0.18.0 | 0.19.0 |
|----------|--------|--------|
| Repeated clarify question | Prompt asks the model not to repeat asking or pending | Program drops a returned question whose trim equals an asking or pending question |
| Same question twice in one reply | Prompt asks the model not to pad with synonyms | Program keeps the first trim and drops later exact repeats |
| All returned questions dropped | Not handled | Job succeeds with zero new asking files and a program skip reason |

## Decided

| # | Topic | Decision |
|---|--------|----------|
| 1 | Existing question text | An asking file's question text is the markdown body after optional YAML frontmatter, trimmed. A pending file's question text is that same body, or the text before a `## Answer` heading when that heading is present, trimmed. History files are not compared. |
| 2 | Drop duplicates | After the model reply is parsed, and after the existing 0–5 ceiling and non-empty trim checks, the program drops a question whose trim equals an asking or pending question text from decision 1. It also drops a later question whose trim equals an earlier kept question in the same reply. Comparison is exact trimmed string equality. The program does not treat two questions as the same because they are synonyms. The 0–5 ceiling still applies to the reply before this drop. |
| 3 | After the drop | If one to five questions remain, the program writes those asking files as today. If the reply itself had zero questions, `skip_reason` trim must still be non-empty, and the job uses that model skip reason. If the reply had one to five questions and every one was dropped, the job succeeds with zero new asking files and `output.clarify_skip_reason` equal to `duplicate questions already asking or pending`. The program does not invent a replacement question. |
| 4 | Contracts | Update `docs/data-spec.md` and `docs/api.md` so clarify-generate drops exact duplicate questions and can succeed with the program skip reason in decision 3. Add one sentence to `docs/architecture/orchestration.md` that clarify-generate drops exact duplicate questions. Also update that file's Session B lines so a reply of 1–5 questions that the drop reduces to zero uses the program skip reason in decision 3 and does not require a model `skip_reason`. `.agents/skills/engram-clarify-generate/prompt.md` may keep the do-not-repeat sentence. Do not change `AGENTS.md`. Prompt markdown stays under `.agents/skills/`. Do not change vault paths. Do not ship 0.14.0 through 0.19.0. |
| 5 | Tests | `bun test` stays green. Tests call `runClarifyGenerate` directly, or call `runDistillOrchestrated` with a pool line or pending file so Session B runs. A pending `## Answer` fixture must still sit in `clarify/pending/` when Session B reads files. A test seeds an asking file whose question is `Fictional gap?`, uses a fake reply that returns `Fictional gap?` and `New fictional gap?`, and asserts only the new question is written. A second test returns the same new question twice and asserts one asking file. A third test returns only `Fictional gap?` while that asking file exists, and asserts no new asking file and `clarify_skip_reason` `duplicate questions already asking or pending`. A fourth test seeds a pending file whose body is `Fictional gap?` then `## Answer` then `Yes.`, returns only `Fictional gap?`, and asserts no new asking file. Tests use temp stores. They do not read a live vault. |

## Out of scope

- Shipping, commit, tag, or push
- Moving prompt markdown out of `.agents/skills/`
- Switching UI compose to `POST /ingest`
- Asking the program to decide whether a fact is worth a clarify question
- Synonym or near-duplicate detection
- Changing 0.14.0 stage order, reply shapes, or vault paths
- A TypeScript diary-style grader

## Acceptance

- [ ] A fake reply that repeats an existing asking question and also returns a new question writes only the new asking file.
- [ ] A fake reply that returns the same new question twice writes one asking file.
- [ ] A fake reply whose questions are all exact duplicates of asking or pending writes no new asking file and sets `clarify_skip_reason` to `duplicate questions already asking or pending`.
- [ ] A pending file whose body is the question, then `## Answer`, then an answer, still counts as that question: a fake reply that returns only that question writes no new asking file.
- [ ] `docs/data-spec.md` and `docs/api.md` say the program drops exact duplicate clarify questions. `docs/architecture/orchestration.md` says clarify-generate drops exact duplicate questions, and that a reply of 1–5 questions reduced to zero by that drop uses the program skip reason and does not require a model `skip_reason`.
- [ ] `bun test` passes. Tests do not read a live vault.

## Tracks

| Order | Work |
|-------|------|
| 1 | Duplicate drop in clarify-generate, skip reason, contracts, tests. `bun test`. |

## Anchor files

`server/pipeline/clarify-generate.ts`, `server/worker/run.ts`, `.agents/skills/engram-clarify-generate/prompt.md`, `docs/data-spec.md`, `docs/api.md`, `docs/architecture/orchestration.md`
