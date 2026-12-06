# 0.13.0 — Agent runner: Pi and Grok

← [GUIDELINES](../GUIDELINES.md) · previous: [0.12.0](../0.12.0/INDEX.md) (`shipped`) · [changelog](../../../changelog.md) · [version](../../../version.md) · WHY: [docs/reasoning.md](./docs/reasoning.md) · HOW: [docs/how.md](./docs/how.md)

**Status:** `shipped` (2026-12-06)

> **Product sentence:** The server dispatches each skill session through one agent runner. `ENGRAM_AGENT=pi` (the default) keeps today's Pi sessions. `ENGRAM_AGENT=grok` runs the same one-prompt sessions through the Cursor TypeScript SDK (`@cursor/sdk`) on this machine, with the repo as `cwd`, so the agent can read `.agents/skills/`. Model ids stay inside the implementation that uses them. Orchestration (early exit, Session A then Session B, the 0–5 asking quota) stays in the program and does not know tool names or model strings.

> **Decisions still open before start: none.**

## Decided

| # | Topic | Decision |
|---|--------|----------|
| 1 | One runner | `server/agent/runner.ts` exports `AgentTurn` (`kind`: `ingest` \| `ask` \| `distill` \| `clarify-generate`, `prompt`, `onLog`) and `AgentRunner.run(turn) → Promise<string>`. The string is the assistant reply for that one prompt. The interface does not carry Pi tool names, `thinkingLevel`, or a model id. |
| 2 | Who calls it | `runSkillJob` moves to `server/worker/run.ts` with the prompts, the early-exit, and the Session A / Session B order from 0.12.0. Each session is one `run` call. There is still no second prompt inside Session A and no vault gap check after it. `server/index.ts` still imports `runSkillJob` only. |
| 3 | Which runner | `readSetting("ENGRAM_AGENT")` (process env, then repo `.env`). Absent or empty means `pi`. `pi` and `grok` are the only values that start a session. Anything else fails the job before a session, with the message naming the bad value. `GET /status` field `agent` is the raw setting when it is non-empty, and `"pi"` when absent or empty. A value other than `pi` or `grok` is still returned on status and still fails a job. |
| 4 | Pi implementation | `server/agent/pi.ts` keeps the current Pi session: in-memory session, retry 2, then dispose. `ENGRAM_PI_THINKING`, when non-empty, is the `thinkingLevel` (`off`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`). An unknown value fails the job before the session. When it is absent or blank, the level stays the one resolved from the explicit model string, or `high`. Tool lists stay inside this file: `ask` → read (`read`, `grep`, `find`, `ls`); `ingest` and `clarify-generate` → those plus `edit` and `write`; `distill` → those plus `bash`. `pi_model` resolution is unchanged (`ENGRAM_PI_MODEL`, then `PI_MODEL`, then `workspace.yaml` `pi_model`, else the Pi default). |
| 5 | Grok implementation | `server/agent/grok.ts` calls `Agent.prompt` from `@cursor/sdk` once per turn. `local.cwd` is the repo root. `local.settingSources` is `["project"]` so `.agents/skills/` loads. Do not pass `"all"`. Runtime is local only. Pass `apiKey` from `CURSOR_API_KEY` in the process environment when that variable is non-empty (not from the repo `.env`). When it is absent, omit `apiKey` so the SDK uses its stored login (`Cursor.auth.login()`, `~/.cursor/sdk/auth.json`). That store is not the Grok CLI or app login. A thrown SDK error or a run status other than finished fails the job with that error text. The reply is the run result text; empty text fails the job. |
| 6 | Grok model | `readSetting("ENGRAM_GROK_MODEL")`, then a `grok_model:` line in `{store}/workspace.yaml`, then `{ id: "auto" }`. The value is a Cursor model id, never a `pi_model` string. `GET /status` includes `grok_model` as that string or `null` when neither source set one (`null` means the session uses `auto`). A new `workspace.yaml` (reset, missing file) does not write `grok_model`. `demo-engram-data/workspace.yaml` omits it. `pi_model` is not read and not cleared. |
| 7 | Grok thinking and params | Grok sessions pass the model id and only the params whose env is non-empty: `ENGRAM_GROK_CONTEXT` → `context`, `ENGRAM_GROK_REASONING_EFFORT` → `reasoning_effort`, `ENGRAM_GROK_FAST` → `fast` (`false` is non-fast). A missing or blank value omits that param. They do not send the Pi string `high`. The log line is `thinking sdk-default`. Pi sessions still log `thinking high` or the resolved level. |
| 8 | Grok tools | The Grok runner does not filter tools. Ask on Grok is not a hard read-only session. The prompt still says to follow `engram-ask`. This version does not add a server write fence. |
| 9 | Dependency | `package.json` depends on `@cursor/sdk`. Pi stays a dependency. Tests never call a live model or the network. |

## Out of scope

- Cursor cloud agents, PRs, or a resume handle across jobs
- A hard tool allowlist or a server-side write fence for Grok
- Setting a Grok reasoning effort outside `ENGRAM_GROK_REASONING_EFFORT`
- Replacing the interactive `pi` CLI, or loading skills from anywhere other than this repo's `.agents/skills/`
- Changing skill prose, the vault layout, or the distill / clarify-generate order
- Reading `pi_model` as a Grok model id
- A git commit, tag, or push

## Acceptance

- [x] `ENGRAM_AGENT` unset selects the Pi runner. `grok` selects the Grok runner. Another value fails before a session.
- [x] Distill with pool or clarify work calls the runner twice (distill, then clarify-generate). Empty work and no expired future-sight calls it zero times. Future-sight only calls it once. A test uses a fake runner and does not import either SDK.
- [x] Pi tool lists stay in `server/agent/pi.ts`. `thinkingLevel` is `ENGRAM_PI_THINKING` when set, otherwise the model string's level or `high`. `pi_model` resolution is unchanged.
- [x] Grok `Agent.prompt` uses repo-root `cwd`, `settingSources: ["project"]`, and model id `auto` when `grok_model` is unset. `CURSOR_API_KEY` is passed only when set; otherwise `apiKey` is omitted. Non-empty context, reasoning, and fast env values are the only params.
- [x] `GET /status` returns `agent` (unset → `"pi"`; any non-empty setting echoed, including a value that will fail a job) plus `pi_model` and `grok_model` (`null` when unset).
- [x] `docs/architecture/orchestration.md`, `docs/api.md`, `docs/data-spec.md`, `AGENTS.md`, and `README.md` name both runners and the `ENGRAM_AGENT` switch. The shared distill pipeline does not say every session passes `thinkingLevel` `high`. Pi documents its level. Grok documents `thinking sdk-default`.
- [x] `bun test` passes. Tests use an isolated temp store and do not read a live vault.

## Tracks

| Order | Work |
|-------|------|
| 1 | Add `AgentRunner`. Move prompts and `runSkillJob` to `server/worker/run.ts`. Move the Pi session into `server/agent/pi.ts`. Fake-runner tests for the distill call counts. |
| 2 | Add `server/agent/grok.ts`, the `@cursor/sdk` dependency, `ENGRAM_AGENT` / `grok_model` resolution, and `GET /status` fields. Unit-test resolution and the missing-key failure without a live call. |
| 3 | Update orchestration, API, data-spec, `AGENTS.md`, and `README.md`. |

## Anchor files

`server/agent/runner.ts`, `server/agent/select.ts`, `server/agent/pi.ts`, `server/agent/grok.ts`, `server/worker/run.ts`, `server/index.ts`, `docs/architecture/orchestration.md`, `docs/api.md`, `docs/data-spec.md`, `AGENTS.md`, `README.md`
