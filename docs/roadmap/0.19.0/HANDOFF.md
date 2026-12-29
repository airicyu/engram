# 0.19.0 HANDOFF

Status on the INDEX stays `planned` until implementation starts, then `in progress`. Do not mark `shipped` unless the user says ship. Do not ship 0.14.0 through 0.19.0.

## Read first

1. `docs/roadmap/0.19.0/INDEX.md`
2. `docs/roadmap/0.19.0/docs/how.md`
3. `docs/roadmap/0.19.0/docs/reasoning.md`
4. `server/pipeline/clarify-generate.ts`, `server/worker/run.ts`

## Product

Program drops exact duplicate clarify questions already in asking or pending, and later repeats in the same reply. The model still chooses question text.

## Tracks

1. Duplicate drop, skip reason, contracts, tests.

## Anchors

`server/pipeline/clarify-generate.ts`, `server/worker/run.ts`, `.agents/skills/engram-clarify-generate/prompt.md`, `docs/data-spec.md`, `docs/api.md`, `docs/architecture/orchestration.md`

## Done when

INDEX acceptance boxes can be checked, `bun test` is green, status stays `in progress`.

## Do not

Ship, commit, move prompt markdown, switch compose to ingest, invent a question, detect synonyms, change vault paths, add a TypeScript diary-style grader.

## Paste-ready

```text
Implement docs/roadmap/0.19.0. Read INDEX.md, docs/how.md, and docs/reasoning.md. Follow the tracks in order. Do not invent behavior outside the INDEX. Do not commit.
```
