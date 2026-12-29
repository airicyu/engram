# Control-plane orchestration

← [`AGENTS.md`](../../AGENTS.md) · current version contract: [`docs/roadmap/0.14.0/INDEX.md`](../roadmap/0.14.0/INDEX.md)

## Sentence

The program owns the pipeline. The model returns markdown or JSON. Distill then clarify-generate stay two model calls. `ENGRAM_AGENT` chooses Pi or Grok (unset means `pi`). Both runners pass no tools. Each model call is a session that stays open until the reply passes the format check.

## Why these steps stay in the program

| Program step | Why the model must not own it |
|--------------|-------------------------------|
| HTTP → job / 202, one worker | Retry, logs, and no two writers on one vault |
| Snapshot pending lines and clarify files | Later arrivals belong to the next distill |
| Day-assign reply checks, ISO weeks, `open` flags, `node-create` ids, expired future-sight ids | The model names the day; the program validates ids and writes paths |
| Write, move, archive, disk check | A stop must not count as success |
| Whether to run clarify-generate | Session B runs only after Session A started with pool or clarify work |
| Asking quota 0–5 | Count is mechanical; question text stays in the model reply |
| Duplicate clarify questions | Exact trim equality against asking and pending is mechanical |
| Ask file selection and node match | Several hits list ids and skip the model |
| Ingest ids and append | The model splits events; the program assigns ids |

The model still decides which day a pool event belongs to, diary sentences, node prose, absorb versus dismiss, future-sight outcome, clarify questions, ask answers, and ingest splits.

Day writes rewrite every legal create token and append any missing legal attachment embed.

Chain markdown parse drops text before the first `##`, including a heading glued to the same line. A reply with no `##` still fails. Day and rollup prompts end with the chain reply rule.

When a reply fails the format check for that call, the program sends the format error back in the same session and waits for another reply. It repeats until the reply passes. The format check is JSON parse, chain `##`, node `#`, or a non-empty ask answer. The job log records `reply format rejected` and does not include the reply prose.

Clarify-generate drops exact duplicate questions.

Chain writes rewrite first-mention wikilinks for unique known node names.

Chain and node writes normalize a valid HTTP attachment URL.

Ask prepends a fixed sentence when the current week file has `open: true`.

Distill deletes an eligible empty node after the nodes call.

Distill fails the job when a this-run node shares an exact identity string with another live node.

## `POST /distill`

```
POST /distill
  → 409 if a distill job is already queued or running
  → 202 + job
  → worker:
       snapshot pending.jsonl and clarify/pending/
       compute expired future-sight ids and endedOpenChain
       if snapshot empty, no expired future-sight, and endedOpenChain empty → early exit, zero model calls
       if snapshot empty and endedOpenChain non-empty → rewrite those week/month/year files, disk check, skip Session B
       if snapshot empty and future-sight expired → future-sight calls, required rollups, disk check, skip nodes, archive, and Session B
       otherwise Session A stages:
         clarify absorb/dismiss
         pool day assign
         pool day writes
         future-sight
         week, then month, then year
         node-create skeletons, then one nodes call
         archive snapshot pool lines
         disk check (failure fails the job; Session B does not run)
       Session B: one clarify-generate call
         drop exact duplicate questions already in asking or pending, and later repeats in the same reply
         0 questions in the reply need a non-empty skip_reason → output.clarify_skip_reason
         1–5 questions in the reply that the drop reduces to 0 → output.clarify_skip_reason `duplicate questions already asking or pending`; no model skip_reason required
         1–5 questions remain after the drop → write those asking files
         more than 5, or 0 in the reply with a blank reason → job failed
```

Anchors: `server/pipeline/distill.ts`, `server/pipeline/distill-clarify.ts`, `server/pipeline/distill-assign.ts`, `server/pipeline/distill-day.ts`, `server/pipeline/distill-future.ts`, `server/pipeline/distill-rollup.ts`, `server/pipeline/distill-nodes.ts`, `server/worker/run.ts`, `server/agent/pi.ts`, `server/agent/grok.ts`, `server/index.ts`.

## Other pipelines

- `POST /ask` and `bun run ask`: program selects files; several node hits list ids; otherwise one answer call. When the current week file has `open: true`, the program prepends the open-week sentence.
- `POST /ingest` and `bun run ingest`: one split call; program assigns ids and appends.
- `bun run node`: merge is one markdown call plus rewrite-links; delete is rewrite-links only. Node writes keep aliases, and merge adds the from-id and from H1.

## What the program must not decide

- Which day a pool event belongs to, diary style, whether a fact is worth a node, and what clarify question to ask
- A TypeScript prose grader
- Dream staging, approve/discard, or a second chain file

## Where to change behavior

| Behavior | Change |
|----------|--------|
| Question wording | `.agents/skills/engram-clarify-generate/prompt.md` |
| Diary / node prose | `.agents/skills/engram-distill/chain-prose.md`, `day.md`, `rollup.md`, `nodes.md` |
| Pool day assignment | `.agents/skills/engram-distill/assign.md` |
| Stage order, quota, disk check | `server/pipeline/distill.ts`, `server/pipeline/distill-clarify.ts`, `server/pipeline/distill-assign.ts`, `server/pipeline/distill-day.ts`, `server/pipeline/distill-future.ts`, `server/pipeline/distill-rollup.ts`, `server/pipeline/distill-nodes.ts`, `server/worker/run.ts`, this file |
| Runner flags | `server/agent/pi.ts` or `server/agent/grok.ts` |
| HTTP shape | `docs/api.md` and `server/index.ts` |
