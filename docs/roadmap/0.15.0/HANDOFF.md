# 0.15.0 HANDOFF

Status on the INDEX stays `planned` until implementation starts, then `in progress`. Do not mark `shipped` unless the user says ship. Do not ship 0.14.0.

## Read first

1. `docs/roadmap/0.15.0/INDEX.md`
2. `docs/roadmap/0.15.0/docs/how.md`
3. `docs/roadmap/0.15.0/docs/reasoning.md`
4. `server/pipeline/distill.ts`, `web/i18n.js`

## Product

Close leftover skill-writer copy and split distill stages. UI compose stays `POST /events`.

## Tracks

1. Split distill stages. `bun test`.
2. UI copy, `.env.example`, design-review prompt, contract test, browser check.

## Anchors

`server/pipeline/distill.ts` and the five sibling files, `web/i18n.js`, `web/app.js`, `.agents/skills/roadmap-version/prompts.md`, `.agents/skills/roadmap-version/SKILL.md`, `.env.example`, `docs/architecture/orchestration.md`, `server/test/shell-ui.test.ts`

## Done when

INDEX acceptance boxes can be checked, `bun test` is green, status stays `in progress`.

## Do not

Ship, commit, switch compose to ingest, change vault paths.

## Paste-ready

```text
Implement docs/roadmap/0.15.0. Read INDEX.md, docs/how.md, and docs/reasoning.md. Follow the tracks in order. Do not invent behavior outside the INDEX. Do not commit.
```
