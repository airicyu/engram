# 0.16.0 HANDOFF

Status on the INDEX stays `planned` until implementation starts, then `in progress`. Do not mark `shipped` unless the user says ship. Do not ship 0.14.0 or 0.15.0.

## Read first

1. `docs/roadmap/0.16.0/INDEX.md`
2. `docs/roadmap/0.16.0/docs/how.md`
3. `docs/roadmap/0.16.0/docs/reasoning.md`
4. `server/pipeline/distill-day.ts`, `server/nodes/mentions.ts`, `server/pipeline/check.ts`

## Product

Program rewrites create tokens after pool, clarify, and future-sight day writes, and appends missing day embeds. Mechanical scripts leave skill folders. Worker entry is `runPipelineJob`.

## Tracks

1. Create-token rewrite, embed append, disk check. `bun test`.
2. Script moves, rename, copy, contracts, browser check.

## Anchors

`server/pipeline/distill-day.ts`, `server/pipeline/distill-clarify.ts`, `server/pipeline/distill-future.ts`, `server/pipeline/distill.ts`, `server/pipeline/distill-nodes.ts`, `server/pipeline/check.ts`, `server/pipeline/gate.ts`, `server/pipeline/node.ts`, `server/nodes/mentions.ts`, `server/chain/open-chain.ts`, `server/nodes/rewrite-links.ts`, `scripts/reset-store.ts`, `server/worker/run.ts`, `server/index.ts`, `web/i18n.js`, `.agents/skills/engram-distill/day.md`, `.agents/skills/engram-reset/SKILL.md`, `docs/data-spec.md`, `docs/architecture/orchestration.md`, `AGENTS.md`, `package.json`, `server/pipeline/pipeline.test.ts`, `server/test/shell-ui.test.ts`, `server/test/attachments-skill.test.ts`, `server/worker/open-weeks.test.ts`, `server/test/node-rewrite.test.ts`

## Done when

INDEX acceptance boxes can be checked, `bun test` is green, status stays `in progress`.

## Do not

Ship, commit, move prompt markdown, switch compose to ingest, change vault paths.

## Paste-ready

```text
Implement docs/roadmap/0.16.0. Read INDEX.md, docs/how.md, and docs/reasoning.md. Follow the tracks in order. Do not invent behavior outside the INDEX. Do not commit.
```
