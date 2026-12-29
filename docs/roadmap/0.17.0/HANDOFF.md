# 0.17.0 HANDOFF

Status on the INDEX stays `planned` until implementation starts, then `in progress`. Do not mark `shipped` unless the user says ship. Do not ship 0.14.0, 0.15.0, or 0.16.0.

## Read first

1. `docs/roadmap/0.17.0/INDEX.md`
2. `docs/roadmap/0.17.0/docs/how.md`
3. `docs/roadmap/0.17.0/docs/reasoning.md`
4. `server/pipeline/files.ts`, `server/pipeline/node.ts`

## Product

Program keeps aliases on node writes. Merge adds the from-id and from-file H1. The model no longer owns that list.

## Tracks

1. Alias union on write, merge required aliases, prompt and contract updates, tests.

## Anchors

`server/pipeline/files.ts`, `server/pipeline/node.ts`, `server/pipeline/distill-nodes.ts`, `server/pipeline/distill-clarify.ts`, `.agents/skills/engram-node/merge.md`, `docs/data-spec.md`, `docs/architecture/orchestration.md`, `server/pipeline/pipeline.test.ts`, `server/test/node-rewrite.test.ts`

## Done when

INDEX acceptance boxes can be checked, `bun test` is green, status stays `in progress`.

## Do not

Ship, commit, move prompt markdown, switch compose to ingest, change vault paths, add a TypeScript diary-style grader.

## Paste-ready

```text
Implement docs/roadmap/0.17.0. Read INDEX.md, docs/how.md, and docs/reasoning.md. Follow the tracks in order. Do not invent behavior outside the INDEX. Do not commit.
```
