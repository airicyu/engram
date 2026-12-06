# 0.13.0 HANDOFF

Status on the INDEX is `in progress` once implementation starts. Do not mark `shipped` unless the user says ship.

## Read first

1. `docs/roadmap/0.13.0/INDEX.md`
2. `docs/roadmap/0.13.0/docs/how.md`
3. `docs/roadmap/0.13.0/docs/reasoning.md`
4. `server/worker/pi.ts` (the session body to move) and `docs/architecture/orchestration.md`

## Product

One `AgentRunner` per job. `ENGRAM_AGENT` unset or `pi` keeps Pi. `grok` uses `@cursor/sdk` `Agent.prompt` locally with `settingSources: ["project"]`. Model strings stay inside each implementation. Distill is still one prompt, then a separate clarify-generate session when there is pool or clarify work.

## Tracks

1. Runner interface, `server/worker/run.ts`, Pi file move, fake-runner call counts.
2. Grok runner, dependency, `grok_model`, status fields, missing-key test with an injected prompt.
3. orchestration, API, data-spec, `AGENTS.md`, `README.md`.

## Do not

Cloud agents, a Grok tool fence, a Grok reasoning parameter, skill prose edits, reading `pi_model` as a Grok id, commit or tag.

## Done when

INDEX acceptance boxes are checked, `bun test` is green, status stays `in progress`.

## Paste-ready

```text
Implement docs/roadmap/0.13.0. Read INDEX.md, docs/how.md, and docs/reasoning.md. Follow the tracks in order. Do not invent behavior outside the INDEX. Do not commit.
```
