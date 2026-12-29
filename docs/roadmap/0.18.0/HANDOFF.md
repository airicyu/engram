# 0.18.0 HANDOFF

Status on the INDEX stays `planned` until implementation starts, then `in progress`. Do not mark `shipped` unless the user says ship. Do not ship 0.14.0, 0.15.0, 0.16.0, or 0.17.0.

## Read first

1. `docs/roadmap/0.18.0/INDEX.md`
2. `docs/roadmap/0.18.0/docs/how.md`
3. `docs/roadmap/0.18.0/docs/reasoning.md`
4. `server/pipeline/distill.ts`, `server/pipeline/files.ts`, `server/markdown/embeds.ts`

## Product

Program writes first-mention chain wikilinks for unique known node names. An H1 or alias whose trimmed string consists only of `[A-Za-z0-9._-]` uses Latin name boundaries `[A-Za-z0-9_-]`. An H1 or alias whose trimmed string contains any character outside that set matches as the full trimmed string. Program normalizes valid HTTP attachment URLs on chain and node writes. The model writes spoken names and prose.

## Tracks

1. First-mention pass, HTTP normalize, disk check, prompt and contract updates, tests.

## Anchors

`server/pipeline/files.ts`, `server/pipeline/distill.ts`, `server/pipeline/distill-day.ts`, `server/pipeline/distill-clarify.ts`, `server/pipeline/distill-future.ts`, `server/pipeline/distill-rollup.ts`, `server/pipeline/check.ts`, `server/markdown/embeds.ts`, `.agents/skills/engram-distill/day.md`, `.agents/skills/engram-distill/rollup.md`, `docs/data-spec.md`, `docs/architecture/orchestration.md`

## Done when

INDEX acceptance boxes can be checked, `bun test` is green, status stays `in progress`.

## Do not

Ship, commit, move prompt markdown, switch compose to ingest, change vault paths, invent a link for an unknown name, apply chain first-mention to node files, add a TypeScript diary-style grader.

## Paste-ready

```text
Implement docs/roadmap/0.18.0. Read INDEX.md, docs/how.md, and docs/reasoning.md. Follow the tracks in order. Do not invent behavior outside the INDEX. Do not commit.
```
