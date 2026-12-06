# 0.12.0 — Distill finishes in one Session A prompt

← [GUIDELINES](../GUIDELINES.md) · previous: [0.11.0](../0.11.0/INDEX.md) (`shipped`) · [changelog](../../../changelog.md) · [version](../../../version.md) · WHY: [docs/reasoning.md](./docs/reasoning.md)

**Status:** `shipped` (2026-12-06)

> **Product sentence:** Session A runs `engram-distill` once. The skill's ordered steps own day, week, month, year, nodes, future-sight, and archive. The program does not inspect the vault afterward and does not prompt the same session again. Session B is still a separate Pi session for `engram-clarify-generate`. Every server Pi session passes `thinkingLevel` `high` unless the explicit model string resolves another level.

> **Decisions still open before start: none.**

## Decided

| # | Topic | Decision |
|---|--------|----------|
| 1 | One Session A prompt | `runDistillSession` calls `createAgentSession` once and sends `promptDistillOnly`. There is no second prompt in that session. A stop is success for Session A. Missing week, month, year, archive, or clarify files do not fail the job and do not skip Session B. |
| 2 | Prompt contents | `promptDistillOnly` carries the store path, local today, and the ban on `memories/clarify/asking/`. It does not restate the chain gate, archive steps, or future-sight rules. Those live in `engram-distill`. |
| 3 | Skill shape | `.agents/skills/engram-distill/SKILL.md` is the order: absorb clarify, read the pool, write days, write week then month then year, then nodes, then future-sight, then archive, then a disk check by the model before it replies. Chain prose and examples are in `chain-prose.md`, read before any chain write. Node rewrite rules are in `nodes.md`, read before any node write. The skill still does not create asking files. |
| 4 | No distill gate | `server/worker/distill-gate.ts` and `distill-gate.test.ts` are gone. `expiredFutureSightIds` lives in `server/future-sight/index.ts`. The program still uses it to skip Session A when the pool and clarify pending are empty and nothing is past `anchor_end`, and to run Session A without Session B when only future-sight is expired. |
| 5 | Thinking | Every `createAgentSession` from the server passes `thinkingLevel`. The level is the one resolved from an explicit model string, or `high` when that string does not name one and when no model is set. The session logs `thinking high` (or the resolved level). 0.11.0's explicit-path default of `low`, and its unset path that omitted `thinkingLevel`, no longer apply. |
| 6 | Dead entry points | `server/store.ts` is removed. Callers import `server/vault/index.ts`. `scripts/seed-vip-pending.ts` is removed. `ENGRAM_LITE_*` names still resolve through `readSetting` when the current `ENGRAM_*` name is absent. |
| 7 | Sessions that stay | `POST /distill` is still two Pi sessions when there is pool or clarify work: Session A distill, then Session B clarify-generate with the existing 0–5 quota. Empty work with no expired future-sight still skips both. |

## Out of scope

- Folding clarify-generate into the distill prompt or the distill skill
- A program check that fails the job when chain files are missing
- Changing chain prose rules, node rewrite rules, or the vault file layout
- Removing the `ENGRAM_LITE_*` fallback in `readSetting`
- Choosing a model, or rewriting an existing store's `pi_model`
- A git commit, tag, or push

## Acceptance

- [x] `server/worker/pi.ts` sends one distill prompt and does not call a gap list or a continue prompt.
- [x] `promptDistillOnly` names the store, local today, and the asking ban, and does not restate the week, month, or year gate.
- [x] `engram-distill` `SKILL.md` points at `chain-prose.md` and `nodes.md` and keeps the ordered steps in decision 3.
- [x] `expiredFutureSightIds` is exported from `server/future-sight/index.ts`. `server/worker/distill-gate.ts` is absent.
- [x] Server sessions pass `thinkingLevel`, defaulting to `high`.
- [x] `server/store.ts` and `scripts/seed-vip-pending.ts` are absent. The import test loads `validateEventAttachments` from `server/vault/index.ts`.
- [x] `docs/architecture/orchestration.md`, `docs/data-spec.md`, and `AGENTS.md` match decisions 1, 2, and 5.
- [x] `bun test` passes. Tests use an isolated temp store and do not read a live vault's diary text.

## Tracks

| Order | Work |
|-------|------|
| 1 | Split distill skill prose into `chain-prose.md` and `nodes.md`. Point the contract test at `chain-prose.md`. |
| 2 | Pass `thinkingLevel` `high` by default on every server Pi session. |
| 3 | Delete the Session A continue path, `distill-gate.ts`, and its tests. Move `expiredFutureSightIds` to `server/future-sight/index.ts`. Shorten `promptDistillOnly`. |
| 4 | Delete `server/store.ts` and `scripts/seed-vip-pending.ts`. Update orchestration, data-spec, and `AGENTS.md`. |

## Anchor files

`.agents/skills/engram-distill/SKILL.md`, `.agents/skills/engram-distill/chain-prose.md`, `.agents/skills/engram-distill/nodes.md`, `server/worker/pi.ts`, `server/future-sight/index.ts`, `server/test/chain-prose-contract.test.ts`, `docs/architecture/orchestration.md`, `docs/data-spec.md`, `AGENTS.md`
