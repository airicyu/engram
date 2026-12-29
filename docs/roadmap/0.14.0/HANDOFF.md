# 0.14.0 HANDOFF

Status on the INDEX stays `planned` until implementation starts, then `in progress`. Do not mark `shipped` unless the user says ship.

## Read first

1. `docs/roadmap/0.14.0/INDEX.md`
2. `docs/roadmap/0.14.0/docs/how.md`
3. `docs/roadmap/0.14.0/docs/reasoning.md`
4. `server/worker/run.ts`, `server/agent/pi.ts`, `server/agent/grok.ts`, `docs/architecture/orchestration.md`

## Product

The program writes the vault. The model has no tools and returns markdown or JSON. Distill is a staged pipeline with a disk check. Skills are prompt files. CLI `bun run distill|ask|ingest|node` uses the same pipeline as HTTP.

## Tracks

1. Runner: no tools, no skills, no context files. Prompt loader. Reply parse. Tests.
2. Distill stages, chain gate, archive, disk check. Fake-runner tests.
3. Clarify-generate, ask, ingest. `POST /ingest`. Fake-runner tests.
4. CLI, node merge/delete, prompt markdown files, contract docs.

## Do not

Dream staging, approve, prose linter, vault path changes, live-vault tests, commit, tag, or push.

## Done when

INDEX acceptance boxes are checked, `bun test` is green, status stays `in progress`.

## Paste-ready

```text
Implement docs/roadmap/0.14.0. Read INDEX.md, docs/how.md, and docs/reasoning.md. Follow the tracks in order. Do not invent behavior outside the INDEX. Do not commit.
```
