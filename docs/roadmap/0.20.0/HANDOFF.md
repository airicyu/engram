# 0.20.0 HANDOFF

Status on the INDEX stays `planned` until implementation starts, then `in progress`. Do not mark `shipped` unless the user says ship. Do not ship 0.14.0 through 0.20.0.

## Read first

1. `docs/roadmap/0.20.0/INDEX.md`
2. `docs/roadmap/0.20.0/docs/how.md`
3. `docs/roadmap/0.20.0/docs/reasoning.md`
4. `server/pipeline/ask.ts`, `server/pipeline/distill-nodes.ts`, `server/pipeline/distill.ts`, `server/pipeline/files.ts`, `server/pipeline/reply.ts`

## Product

Program prepends the open-week ask sentence, deletes an eligible empty node after the nodes call, and fails a this-run node identity collision. The model still writes the ask answer and the node prose.

## Tracks

1. Open-week prepend, empty-node delete, identity collision, contracts, tests.

## Anchors

`server/pipeline/ask.ts`, `server/pipeline/distill-nodes.ts`, `server/pipeline/distill.ts`, `server/pipeline/files.ts`, `.agents/skills/engram-ask/prompt.md`, `.agents/skills/engram-distill/nodes.md`, `docs/data-spec.md`, `docs/architecture/orchestration.md`

## Done when

INDEX acceptance boxes can be checked, `bun test` is green, status stays `in progress`.

## Do not

Ship, commit, move prompt markdown, switch compose to ingest, merge nodes by name, invent node prose, detect synonyms, change vault paths, add a TypeScript diary-style grader.

## Paste-ready

```text
Implement docs/roadmap/0.20.0. Read INDEX.md, docs/how.md, and docs/reasoning.md. Follow the tracks in order. Do not invent behavior outside the INDEX. Do not commit.
```
