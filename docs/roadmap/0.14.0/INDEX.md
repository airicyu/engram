# 0.14.0 — Program writes the vault; the model returns text

← [GUIDELINES](../GUIDELINES.md) · previous: [0.13.0](../0.13.0/INDEX.md) (`shipped`) · [changelog](../../../changelog.md) · [version](../../../version.md) · HOW: [docs/how.md](./docs/how.md) · WHY: [docs/reasoning.md](./docs/reasoning.md)

**Status:** `in progress`

> **Product sentence:** Distill, ask, ingest, clarify-generate, and node merge/delete are program pipelines. The program reads the vault, computes every date, path, id, move, and disk check, and calls the model only for prose or a semantic choice. The model has no vault tools. It returns markdown or JSON. The program validates that reply and writes the files. `.agents/skills/` holds the prompt text those calls load. Running `pi` at the repo root is no longer a vault writer.

> **Decisions still open before start: none.**

This INDEX replaces `AGENTS.md` Architecture rules 1 and 2, the skill-versus-server ban in `docs/code-design-principles.md`, and the orchestration ban on putting a pipeline in TypeScript. Judgment of diary style, whether to open a node, and what to ask stays in the model reply. File steps stay in the program.

## Document map

| File | Role |
|------|------|
| [INDEX.md](./INDEX.md) | WHAT |
| [docs/how.md](./docs/how.md) | Pipeline steps, reply shapes, disk checks, CLI |
| [docs/reasoning.md](./docs/reasoning.md) | Why the skill-writer model is replaced, and what is not restored from old Engram |
| [HANDOFF.md](./HANDOFF.md) | Written after the design gate |

## Compared with 0.13.0

| Behavior | 0.13.0 | 0.14.0 |
|----------|--------|--------|
| Who writes chain, nodes, pool, clarify | Skill session with file tools | Program, after a model reply |
| Distill order | One skill prompt for all of Session A | Program stages: clarify, days, weeks, months, years, nodes, future-sight, archive, disk check, then clarify-generate |
| Session A success | Stop is success; missing files do not fail | Disk check fails the job |
| Ask node read | Skill text vs prompt disagreed | Program matches id, alias, or H1 and pastes at most one node file |
| Runner tools | Pi allowlists; Grok unfiltered | Both runners pass no tools |
| CLI | `pi` loads skills and writes the vault | `bun run distill` / `ask` / `ingest` / `node` call the same pipeline as HTTP |

## Decided

| # | Topic | Decision |
|---|--------|----------|
| 1 | Writer | The program is the only vault writer for distill, ask (read-only), ingest, clarify-generate, and node merge/delete. The model reply is untrusted input. The program writes a path only when it chose that path for the call, when a clarify or nodes reply names an id that passes the id checks in decisions 7 and 8, or when a future-sight `happened` reply names a valid `YYYY-MM-DD` day. |
| 2 | Model call | `AgentRunner.run` stays one prompt in, one string out. Pi `createAgentSession` uses `noTools: "all"` and `tools: []`, and the resource loader uses `noSkills: true` and `noContextFiles: true`. Grok `Agent.prompt` uses `tools: []` and `settingSources: []`, so project skills and `AGENTS.md` are not loaded. The program pastes the needed prompt markdown into the user prompt. |
| 3 | Prompt files | The pipeline reads these files and no others for model instructions: `.agents/skills/engram-distill/chain-prose.md`, `nodes.md`, `clarify.md`, `day.md`, `rollup.md`, `future-sight.md`; `.agents/skills/engram-clarify-generate/prompt.md`; `.agents/skills/engram-ask/prompt.md`; `.agents/skills/engram-ingest/prompt.md`; `.agents/skills/engram-node/merge.md`. Each `SKILL.md` tells a human that the bun pipeline is the writer. |
| 4 | Distill stages | At job start the program snapshots pending.jsonl lines and `clarify/pending/` files. That snapshot is the batch. Lines or clarify files that arrive later stay for the next distill. Session A is a program loop, not one skill prompt. Order: absorb or dismiss every snapshot clarify file, and no later clarify file; write every required pool day; rewrite every expired future-sight item (this may create or edit day files); write required weeks, then months, then years; create `node-create` skeletons and apply node rewrites; archive the batch pool lines when the batch is non-empty; run the disk check. Future-sight-only work skips clarify, pool day writes, node skeleton/rewrite calls, archive, and Session B. It still writes every week, month, and year required by INDEX decision 6, and still runs the disk check. When pool, clarify pending, and expired future-sight are all empty, the program still computes `endedOpenChain`. If that list is empty, the job early-exits with zero model calls. If that list is non-empty, the program writes those ended week, month, and year files using decision 6, skips node skeleton and node rewrite calls, runs the disk check, and skips Session B. `endedOpenChain` is the existing function: ended week, month, or year files that still have `open: true`. |
| 5 | Day ids | A pool event contributes the local calendar date of `ts` in the workspace timezone. If the first non-empty line of `raw` is exactly `YYYY-MM-DD`, that date is also a day id. The program does not treat a date inside later prose as today. Today is the workspace-timezone calendar date at job start. |
| 6 | Chain gate | A day written this run is any day file the program wrote during clarify absorb, pool day writes, or future-sight. Those day ids are required to exist. A week has ended when its Sunday is before today. A month has ended when its `YYYY-MM` is before today's month. A year has ended when its year is before today's year. The current ISO week gets an `open: true` week file when any such day falls in that week. An ended week is rewritten when this run wrote a day in that week, or when `endedOpenChain` lists that week id. An ended month is rewritten when this run wrote a day in that month, rewrote an ended week overlapping that month, or `endedOpenChain` lists that month id. An ended year is rewritten when this run wrote a day in that year, rewrote an ended month in that year, or `endedOpenChain` lists that year id. The program reads the source files named in data-spec (week reads that week's day files; month prefers overlapping ended weeks and skips `open: true` weeks; year prefers months). The model returns the full markdown for that one file. The program writes it. Current week files keep `open: true`. Ended files do not. The program does not ask the model whether a month has "monthly meaning". `POST /distill` has no user utterance, so this version does not parse "write this month" and does not scan the vault for older missing parent files. |
| 7 | Clarify absorb | For each pending clarify file, one model call returns JSON: `decision` `absorb` or `dismiss`; on dismiss, non-empty `dismissed_because`; on absorb, `writes` as `{ "kind": "day"\|"node", "id", "markdown" }`. Day ids must be valid `YYYY-MM-DD`. Node ids must pass `sanitizeMentionId`. The program writes those files. When it writes a node file it keeps an existing integer `activity_score` from disk and ignores any score in the reply. It then sets `absorbed_at` or `dismissed_because`, writes `history/{id}.md`, and deletes the pending file. A partial answer is still absorb. The program does not invent the unanswered fact. |
| 8 | Nodes | Before the node model call, the program creates `memories/nodes/{id}/{id}.md` for every `node-create` id in the batch if the file is absent. The skeleton label is the `node-create` token label, or the id when the label is empty. The skeleton is `# {label}`, then `## Identity`, `## Relation`, `## Standing facts`, and `## Current situation`, each body empty. One model call returns JSON `{ "nodes": [{ "id", "markdown" }], "delete": ["id"] }`. Both arrays may be empty. Node ids must pass `sanitizeMentionId`. The same id must not appear in both `nodes` and `delete`. The program writes `nodes` first. When it writes a node file, it keeps an existing integer `activity_score` from disk and ignores any score in the reply. If disk has no score, it does not add one. It then deletes an id in `delete` only when that node file existed at job start, is not a this-batch `node-create` id, and the on-disk bodies of `## Standing facts` and `## Current situation` are both empty after trim; otherwise the job fails. Delete uses the existing rewrite-links delete. The program does not merge two nodes by name similarity. |
| 9 | Future-sight | The program lists ids with `anchor_end` before today. Missing `kind` is `dated` when `anchor_start` equals `anchor_end`, otherwise `intent`. For each id, one model call returns JSON with `outcome`, `sentence`, and when needed `day` or `anchor_end`. `sentence` trim must be non-empty. `dated` outcomes: `happened` (`day` a valid `YYYY-MM-DD` + `sentence`), `reschedule` (`anchor_end` on or after today + `sentence`), `drop` (`sentence`). `intent` outcomes: `renew` (`anchor_end` on or after today + `sentence`) or `drop`. Any other outcome for that `kind` fails the job. No evidence means the model must not choose `happened`. `happened` writes `sentence` into the reply `day` file. `drop` writes `sentence` into the local-today day file from job start. Missing day file: create it with first heading `##` plus the first 8 characters of `sentence`, then a blank line, then the full `sentence`. Existing day file: append one paragraph with `sentence`. Then delete the zone item. `reschedule` and `renew` update that item's `anchor_end` and body, and write back the same `kind` used for the outcome check. Do not add `## Closed`. |
| 10 | Archive and disk check | After the stages above, when the batch pool is non-empty the program appends those pending lines to `archived.jsonl` and rewrites `pending.jsonl` without those lines. Future-sight-only does not rewrite the pool. Then it fails the job if any required day file is missing, any batch clarify id is still in `pending/` or lacks exactly one of non-empty `absorbed_at` or non-empty `dismissed_because` in `history/`, any batch `node-create` id has no node file, any required ended week/month/year file is missing or still has `open: true`, the current week file is required and lacks `open: true`, or any future-sight id listed at start is still expired. The check does not grade prose. |
| 11 | Clarify-generate | After a successful Session A that started with pool or clarify work, one model call receives the day files written this run, node files written this run, and existing asking plus pending questions. The reply is JSON: `questions` (0–5 strings, one fact each). When `questions` is empty, `skip_reason` must be non-empty. When `questions` has 1–5 items, `skip_reason` may be omitted. Each question string trim must be non-empty. The program writes asking files with ids `cla_` + local `YYYYMMDD` + `_` + 6 lowercase alphanumeric characters, and applies the existing 0–5 quota. More than 5, or 0 with a blank skip reason, fails the job. On 0 questions the successful job copies trim(`skip_reason`) into `output.clarify_skip_reason`. Session B stays a separate model call from Session A. Successful distill jobs still write `output.missing_days` using the current `docs/api.md` span rule. |
| 12 | Ask | The program loads pending, both future-sight files, day files from the last 30 local days that exist, the current ISO week file if it exists, the latest month file, and the latest year file. It matches the question against node id, `aliases`, and first H1. Zero hits: no node body. One hit: paste that node file. Several hits: the job completes with a short reply that lists those ids and does not call the model. Otherwise one model call returns the answer text. Ask does not read `archived.jsonl` or `clarify/`. |
| 13 | Ingest | `POST /events` stays one mechanical pending line. A new `POST /ingest` with `{ "raw": "…" }` returns 202 and a job. Empty or missing `raw` is 400 `missing_raw` and does not enqueue. The model returns JSON `events` (1 or more `{ raw, note?, ts? }`). A present `ts` that does not parse as RFC3339 fails the job. The program assigns ids `evt_` + local `YYYYMMDD` + `_` + 6 lowercase alphanumeric characters, avoiding ids already in pending or archived, and default `ts`, then appends. Ingest events have no `attachments` field. If a returned `raw` contains a legal attachment embed, the job fails. Each returned `raw` also runs the same create-mention check as `POST /events`; an illegal id or an id that already has a live node fails the job and appends nothing. UI images stay on `POST /attachments` and `POST /events`. CLI `bun run ingest -- --raw "…"` runs the same function. |
| 14 | Node CLI | `bun run node -- merge --from ID --into ID` asks the model for the merged main-file markdown, writes it while keeping the main file's existing integer `activity_score`, runs rewrite-links merge, then deletes the from-directory. The merge prompt requires `aliases` to include the from-id and the from-file H1 when those strings are absent. `bun run node -- delete --id ID` runs rewrite-links delete only. The user must name the ids. No HTTP and no UI for merge or delete. |
| 15 | HTTP | `POST /distill` and `POST /ask` stay 202 jobs and call the new pipelines. `POST /ingest` is the new 202 job `{ job_id, status }`. Job kinds add `ingest`. Mechanical GET/POST routes stay. Store git still commits after a successful listed write or successful distill/ingest job. CLI distill and ingest also commit after success. Successful distill still writes `output.missing_days`. |
| 16 | Contracts | Update `AGENTS.md`, `docs/architecture/orchestration.md`, `docs/code-design-principles.md`, `docs/data-spec.md`, `docs/api.md`, `README.md`, and `package.json` so the program is the writer and skills are prompt text. Chain prose rules and vault paths stay. |
| 17 | Tests | `bun test` uses a fake runner and isolated temp stores. No live model. Tests cover day-id extraction, chain gate lists, disk-check failures, clarify quota, ask multi-hit without a model call, ingest id assignment, and runner `tools: []`. |

## Out of scope

- Dream staging, approve/discard, dream report, day ledger plus `.summary.md`
- A TypeScript grader for diary style, node importance, or question quality
- Changing vault paths or chain file names
- Ask reading `clarify/` or `archived.jsonl`
- UI for node merge/delete
- Vision or OCR of attachments
- Parsing a distill utterance such as "write this month", and scanning the vault for older missing week/month/year files
- Shipping, git commit, tag, or push

## Acceptance

- [ ] Every model call, including clarify-generate and node-merge, passes no tools. A unit test asserts Pi `noTools: "all"`, empty tools, `noSkills: true`, and `noContextFiles: true`, and Grok `tools: []` plus `settingSources: []` on the injected prompt input.
- [ ] Empty distill with an empty `endedOpenChain` still makes zero model calls. Empty distill with a non-empty `endedOpenChain` writes those rollups, skips Session B. Future-sight-only makes the future-sight calls, skips nodes, archive, and clarify-generate, and still writes required rollups. A `drop` reply writes `sentence` onto the job-start local today day file. Pool or clarify work runs Session A stages, disk check, then one clarify-generate call.
- [ ] A fake runner that returns valid markdown/JSON lets distill write the required day file, archive the pool line, and complete. A fake runner that returns day markdown but the test deletes the day file before the check, leaves a clarify file in pending, leaves `open: true` on a required ended week, or returns clarify/nodes JSON whose `markdown` fails the `##` / `#` shape check, fails the job.
- [ ] Day ids include `ts` local date and a first-line `YYYY-MM-DD` when present.
- [ ] `node-create` ids get a node file even when the model returns no extra nodes. A `delete` id that is a this-batch `node-create` fails the job.
- [ ] Clarify-generate writes at most 5 asking files; 0 questions with a skip reason succeeds and sets `output.clarify_skip_reason`; 0 with a blank reason fails. Successful distill still writes `output.missing_days`.
- [ ] Ask with two node hits returns those ids and does not call the runner. Ask with one hit includes that node file in the prompt.
- [ ] `POST /ingest` with blank `raw` is 400 `missing_raw`. Non-empty `raw` returns 202. `POST /ingest` and `bun run ingest` append program-assigned event ids. A returned `raw` with a legal attachment embed fails the job. `POST /events` is unchanged.
- [ ] `bun run distill`, `bun run ask -- --q`, `bun run node -- merge --from --into`, and `bun run node -- delete --id` run on a temp store with a fake runner where a model call is required. Delete rewrites links and removes the directory.
- [ ] `docs/data-spec.md`, `docs/api.md`, `docs/architecture/orchestration.md`, `docs/code-design-principles.md`, `AGENTS.md`, `README.md`, and `package.json` say the program writes the vault and the model returns text.
- [ ] `bun test` passes. Tests do not read a live vault.

## Tracks

| Order | Work |
|-------|------|
| 1 | Runner: no tools. Prompt loader. JSON/markdown reply helpers. Tests for tools and reply parse. |
| 2 | Distill pipeline stages, chain gate, archive, disk check. Fake-runner tests. |
| 3 | Clarify-generate, ask, ingest pipelines. HTTP `POST /ingest`. Fake-runner tests. |
| 4 | CLI scripts, node merge/delete CLI, skill markdown rewritten as prompt text, contract docs. |

## Anchor files

`server/agent/pi.ts`, `server/agent/grok.ts`, `server/agent/runner.ts`, `server/worker/run.ts`, `server/pipeline/`, `scripts/`, `server/index.ts`, `.agents/skills/engram-distill/`, `docs/architecture/orchestration.md`, `docs/data-spec.md`, `docs/api.md`, `docs/code-design-principles.md`, `AGENTS.md`
