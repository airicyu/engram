# 0.13.0 WHY

What to build is [INDEX](../INDEX.md). This file only records why, and what was rejected.

## Why a runner instead of a second copy of the job loop

0.12.0 left every server session as one prompt. Distill no longer continues in the same session, and the program no longer checks the vault after Session A. The remaining model-shaped work is open, prompt, text, close. Pi tool names and `pi_model` strings do not belong on that seam: Grok cannot honor the Pi allowlist, and a Pi provider id is not a Cursor model id. Each implementation keeps its own model config and its own tools. The program keeps early-exit, Session B, and the asking quota.

## Why Grok is local and one-shot

The vault is on this machine. A cloud agent would run against a clone and would not see the store. `Agent.prompt` matches one prompt per session and disposes the run. A long-lived agent is not needed after 0.12.0 removed the Session A continue.

## Why project settings, not all settings

The distill skill now tells the model to read `chain-prose.md` and `nodes.md` under `.agents/skills/`. The server prompt does not inline those files. The SDK's default `settingSources: []` loads neither. `"all"` would also load the operator's user, team, and MDM settings into a memory job. `["project"]` is the source that makes this repo's skills visible without that ambient config.

## Why Grok ask is not hard read-only

The SDK call this version uses has no tool allowlist. A server write fence would classify which paths a skill may touch and would put that judgment in the program. The ask skill text remains the instruction. Pi ask stays on the read tool list.

## Rejected

- Passing `thinkingLevel: "high"` into the Cursor model id. That string is a Pi field. Grok sessions leave reasoning at the SDK default.
- Using `pi_model` when `ENGRAM_AGENT=grok`. The two id spaces are different. An unset Grok model is `auto`, not the Pi default.
- One prompt that both distills and writes asking files. 0.12.0 kept Session B as a second session for that reason. This version only changes who runs each session.
