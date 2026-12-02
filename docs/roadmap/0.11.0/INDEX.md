# 0.11.0 — Pi model falls through to the Pi agent default

← [GUIDELINES](../GUIDELINES.md) · previous: [0.10.0](../0.10.0/INDEX.md) (`shipped`) · [changelog](../../../changelog.md) · [version](../../../version.md) · HOW: [docs/how.md](./docs/how.md) · WHY: [docs/reasoning.md](./docs/reasoning.md)

**Status:** `shipped` (2026-12-02)

> **Product sentence:** The Bun server passes a Pi model only when `ENGRAM_PI_MODEL`, `PI_MODEL`, or `workspace.yaml` `pi_model` sets one. When none of those is set, the distill and ask sessions use the Pi agent's own default model and do not substitute `openrouter/~deepseek/deepseek-flash-latest`.

> **Decisions still open before start: none.**

## Decided

| # | Topic | Decision |
|---|--------|----------|
| 1 | Precedence | The server reads `ENGRAM_PI_MODEL` (`.env` or the process environment; the legacy name `ENGRAM_LITE_PI_MODEL` still counts), then `PI_MODEL` from the process environment only, then `pi_model` in `{store}/workspace.yaml`. The first non-empty value is the explicit model. `PI_MODEL` is not read from the repo `.env`. |
| 2 | Unset | When all three are empty or absent, `readWorkspace().pi_model` is `null`. The server does not fill in `openrouter/~deepseek/deepseek-flash-latest` or any other model string. |
| 3 | Explicit session | When `pi_model` is a string, the session still resolves that string with `resolveCliModel` and passes the resolved model. Thinking level stays that resolution's level, or `low` when the string does not name one. Settings stay in memory and only set retry (enabled, 2 attempts). A resolve error fails the job. |
| 4 | Default session | When `pi_model` is `null`, `createAgentSession` is called without `model` and without `thinkingLevel`. Settings are loaded with `SettingsManager.create` for the repo root and the Pi agent directory, so Pi's default provider, default model, and default thinking level apply. Retry is overlaid in memory (enabled, 2 attempts) and is not written back to the Pi settings files. |
| 5 | Log | An explicit model logs `model {provider}/{id}` and any resolver warning. An unset model logs `model pi default`, then after the session exists logs `model {provider}/{id}` for the model Pi selected. |
| 6 | Status | `GET /status` returns `pi_model: null` when unset, and the explicit string when set. |
| 7 | New workspace file | A `workspace.yaml` created because the file was missing (reset) contains timezone and `memory_language` only. It does not write `pi_model`. An existing file is still left unchanged, including a `pi_model` line already there. |
| 8 | Demo store | `demo-engram-data/workspace.yaml` omits `pi_model`, so a checkout that uses the demo store also follows the Pi default. |
| 9 | Contracts | `docs/data-spec.md`, `docs/api.md`, `README.md`, and `AGENTS.md` describe this order and the Pi-default fallthrough. They do not name a built-in OpenRouter model as the server default. |

## Out of scope

- Choosing, installing, or authenticating a provider (OpenRouter, a subscription, or any other)
- Changing the interactive `pi` CLI, or writing `~/.pi/agent/settings.json`
- A new Engram model catalog, alias, or `~` custom-id syntax beyond what `resolveCliModel` already does for an explicit string
- Changing retry counts, tool lists, or skill prompts
- Removing a `pi_model` line from an existing store, including a live store
- Shipping 0.10.0, or changing node rewrite rules

## Acceptance

- [x] With no `ENGRAM_PI_MODEL`, `ENGRAM_LITE_PI_MODEL`, or `PI_MODEL`, a temp store whose `workspace.yaml` has no `pi_model` makes `readWorkspace().pi_model` `null`. The same call with `pi_model` set returns that string. An env value wins over the file.
- [x] The server source no longer contains `openrouter/~deepseek/deepseek-flash-latest` as a fallback model.
- [x] The unset path does not pass `model` or `thinkingLevel` into `createAgentSession`, and loads Pi settings from the agent directory. The explicit path still passes the resolved model.
- [x] `GET /status` documents `pi_model` as `null` when unset.
- [x] `docs/data-spec.md`, `README.md`, and `AGENTS.md` describe the same fallthrough.
- [x] `demo-engram-data/workspace.yaml` has no `pi_model` line.
- [x] A missing `workspace.yaml` created by reset has no `pi_model` line.
- [x] `bun test` passes. Tests use an isolated temp store and do not read a live vault's diary text.

## Tracks

| Order | Work |
|-------|------|
| 1 | `readWorkspace`, status field, reset template, demo `workspace.yaml`, and the contract sentences in `docs/data-spec.md`, `docs/api.md`, `README.md`, `AGENTS.md`. Unit test for null versus explicit versus env. |
| 2 | `openPiSession`: explicit model path unchanged in behavior; unset path omits `model` and `thinkingLevel` and uses `SettingsManager.create` plus an in-memory retry overlay. Log lines as in decision 5. |

## Anchor files

`server/vault/memories.ts`, `server/worker/pi.ts`, `server/config/paths.ts`, `server/index.ts`, `server/vault/store.test.ts`, `.agents/skills/engram-reset/scripts/reset-store.ts`, `demo-engram-data/workspace.yaml`, `docs/data-spec.md`, `docs/api.md`, `README.md`, `AGENTS.md`

## Document map

| File | Role |
|------|------|
| INDEX.md | WHAT |
| docs/how.md | HOW the two session paths are built |
| docs/reasoning.md | WHY there is no Engram-owned default model |
