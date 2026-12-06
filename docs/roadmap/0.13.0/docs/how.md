# 0.13.0 HOW

What to build is [INDEX](../INDEX.md). This file is the shape of the code.

## Call path

`server/index.ts` imports `runSkillJob` from `server/worker/run.ts`.

`run.ts` holds the prompt strings and the 0.12.0 distill order. It asks `server/agent/select.ts` for one `AgentRunner` at the start of the job and calls `run` once per session. It does not import `@earendil-works/pi-coding-agent` or `@cursor/sdk`.

`select.ts` reads `ENGRAM_AGENT`. It returns the Pi runner or the Grok runner. An unknown value throws before either SDK is used. The error message includes that value.

## Pi

`server/agent/pi.ts` is the body that used to live in `server/worker/pi.ts` (`openPiSession`, tool lists, `lastAssistantText`). `clarifyQuotaResult`, `countDistillWork`, and `CLARIFY_GENERATE_MAX` stay next to the orchestrator in `server/worker/run.ts` (quota tests move with them if the exports move). Behavior matches 0.12.0: one `createAgentSession`, one `prompt`, `dispose`.

## Grok

`server/agent/grok.ts` builds one `Agent.prompt` call:

- `apiKey`: `process.env.CURSOR_API_KEY` when non-empty. Not `readSetting`. When absent, omit the field. The SDK then uses a key stored by `Cursor.auth.login()`, not the Grok CLI login.
- `model`: `{ id }` from `readSetting("ENGRAM_GROK_MODEL")`, else the `grok_model:` line, else `{ id: "auto" }`. Append `params` only for non-empty `ENGRAM_GROK_CONTEXT` (`context`), `ENGRAM_GROK_REASONING_EFFORT` (`reasoning_effort`), and `ENGRAM_GROK_FAST` (`fast`). `false` is non-fast.
- `local`: `{ cwd: repoRoot, settingSources: ["project"] }`.

Log `model <id>` and `thinking sdk-default` before the call. A thrown SDK error fails the job with that error text. A run whose status is not finished fails the job with the SDK status and error text. On success, return the result text. Trim is not applied before the empty check; a whitespace-only result is empty and fails. Do not log the prompt or the reply body.

`readWorkspace` grows `grok_model: string | null` beside `pi_model`. Same precedence style as `choosePiModel`, with env name `ENGRAM_GROK_MODEL` only (no `PI_MODEL` analogue). Reset's created `workspace.yaml` stays timezone and `memory_language` only.

## Status

`GET /status` adds `agent` and `grok_model`. `pi_model` stays. Unset `ENGRAM_AGENT` is `agent: "pi"`. `pi` and `grok` are returned as set. Any other string is returned as `agent` so the operator can see it, and a job still fails before a session. Document that in `docs/api.md`.

## Tests

Isolated temp stores only.

- Runner selection and `grok_model` precedence, including env over file and `null` → `auto` at the Grok boundary (assert the id the module would pass; do not call `Agent.prompt`).
- Missing `CURSOR_API_KEY` throws before the SDK call. Inject the prompt function in tests so the module can be loaded without a network call.
- Fake `AgentRunner`: distill call counts from decision 2 of the 0.12.0 order (zero, one, or two runs).

## Docs

`docs/architecture/orchestration.md` says two agent sessions, not two Pi sessions, and names the runner switch. It does not say every session passes `thinkingLevel` `high`. Pi's level stays in the Pi paragraph. Grok's line is `thinking sdk-default`. `docs/api.md` documents `agent` and `grok_model` on `GET /status`. `docs/data-spec.md` documents optional `grok_model`. `AGENTS.md` and `README.md` document `ENGRAM_AGENT` and that tokens stay out of the repo `.env` (`CURSOR_API_KEY` is process env only).
