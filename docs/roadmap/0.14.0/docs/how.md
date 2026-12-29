# 0.14.0 HOW

What to build is [INDEX](../INDEX.md). This file is the shape of the code.

## Layout

Add `server/pipeline/` as the writer:

| File | Responsibility |
|------|----------------|
| `reply.ts` | Parse a model string as JSON (raw or one fenced block) or as markdown. Reject empty markdown. |
| `prompt.ts` | Read one prompt markdown file from the INDEX decision 3 list and join it with labeled vault excerpts. |
| `distill.ts` | Session A stages, archive, disk check. |
| `clarify-generate.ts` | Session B. |
| `ask.ts` | File selection, node match, answer call. |
| `ingest.ts` | Split reply, id assignment, append. |
| `node.ts` | Merge markdown call plus rewrite-links; delete is rewrite-links only. |
| `gate.ts` | Required ids are INDEX decision 6 in full: days written this run, current-week short draft, ended week/month/year from those days or `endedOpenChain`, then the month/year cascade. Ended means Sunday before today, `YYYY-MM` before today's month, or year before today's year. |
| `check.ts` | Disk check after Session A. |

`server/worker/run.ts` calls these pipelines. It no longer sends `Follow the skill …` as the whole prompt. `server/index.ts` still imports `runSkillJob` only.

CLI scripts: `scripts/distill.ts`, `scripts/ask.ts`, `scripts/ingest.ts`, `scripts/node.ts`. `package.json` adds `distill`, `ask`, `ingest`, and `node` scripts that call those files with `selectAgent()`.

## Prompt files

| Step | File |
|------|------|
| Clarify absorb | `.agents/skills/engram-distill/clarify.md` |
| Day write | `.agents/skills/engram-distill/day.md` plus `chain-prose.md` |
| Week / month / year | `.agents/skills/engram-distill/rollup.md` plus `chain-prose.md` |
| Nodes | `.agents/skills/engram-distill/nodes.md` |
| Future-sight | `.agents/skills/engram-distill/future-sight.md` |
| Clarify-generate | `.agents/skills/engram-clarify-generate/prompt.md` |
| Ask | `.agents/skills/engram-ask/prompt.md` |
| Ingest | `.agents/skills/engram-ingest/prompt.md` |
| Node merge | `.agents/skills/engram-node/merge.md` |

`day.md` tells the model to insert the same exact `![[_attachments/uploads/{day}/{file}]]` when the event is day-related, never to invent a path, never to claim it sees pixels, and to turn `[@label](node-create:{id})` into `[[nodes/{id}/{id}|label]]` on first mention. It does not paste the `node-create:` token into the day file.

## Runner

`pi.ts`: `DefaultResourceLoader` with `noSkills: true` and `noContextFiles: true`. `createAgentSession({ noTools: "all", tools: [], … })`. Drop per-kind tool lists.

`grok.ts`: pass `tools: []` and `local: { cwd: repoRoot, settingSources: [] }` into `Agent.prompt`.

`runner.ts` kinds: `ingest` \| `ask` \| `distill` \| `clarify-generate` \| `node-merge`. Distill stages all use kind `distill`. The kind is a log label.

## Reply parse

JSON calls: trim the reply; if it is not JSON, take the first ` ```json ` fence. `JSON.parse`. Missing required keys fail the job.

Markdown calls: trim; if the whole reply is one markdown fence, unwrap it. The first non-empty line after optional YAML frontmatter must be a `##` heading for chain files. Node files must contain a first heading line starting with `#`. This is file shape, not a prose grade.

Clarify `writes[].markdown` and nodes `nodes[].markdown` are the full file body, not a patch. Day markdown uses the chain `##` shape. Node markdown must have a `#` heading. A failed shape check fails the job. A `dismiss` reply with a non-empty `writes` array fails the job.

Clarify writes may name any valid day id and any `sanitizeMentionId` node id. Future-sight `happened` may write the valid `day` in the reply. Other stages may write only the id the program chose for that call, plus node ids returned in the nodes-stage JSON that pass `sanitizeMentionId`.

## Distill stage inputs

At job start, snapshot pending lines and clarify pending files. Later arrivals are not in this batch. Compute expired future-sight ids and `endedOpenChain`. If the batch is empty, there is no expired future-sight, and `endedOpenChain` is empty, return without a model call. If the batch is empty, there is no expired future-sight, and `endedOpenChain` is non-empty, run only the week/month/year writes required by INDEX decision 6, skip node skeletons and the nodes call, then the disk check, and skip Session B. `endedOpenChain` lists ended week, month, and year files that still have `open: true`. If the batch is empty and future-sight is expired, skip clarify, pool days, node skeletons, node rewrite, and archive; still run future-sight, decision 6 rollups, and the disk check; skip Session B. Each model prompt includes vault excerpts, local today, `memory_language`, and the step prompt file.

1. **Clarify.** One call per snapshot pending file. Do not read clarify files that arrived after the snapshot. Prompt: that file, current markdown of day files whose ids appear in the question or answer as `YYYY-MM-DD` plus the last 7 existing day files, and node files whose id, alias, or H1 appears in the clarify text. Reply JSON:

```json
{
  "decision": "absorb",
  "writes": [
    { "kind": "day", "id": "2026-03-21", "markdown": "## …" },
    { "kind": "node", "id": "fict-a", "markdown": "# …" }
  ]
}
```

or `{ "decision": "dismiss", "dismissed_because": "…" }`.

History file: copy the pending markdown, set exactly one of local RFC3339 `absorbed_at` or trim-non-empty `dismissed_because`, write `history/{id}.md`, then delete the pending file.

2. **Days.** One call per pool day id from INDEX decision 5. Prompt: existing day file or empty, pool events for that day, `day.md`, `chain-prose.md`. Reply: full day markdown.

3. **Future-sight.** One call per expired id. Prompt: that item, day files for `anchor_start`–`anchor_end` and today, `future-sight.md`. Reply JSON:

```json
{ "outcome": "happened", "day": "2026-03-21", "sentence": "…" }
```

`outcome` is `happened` \| `reschedule` \| `drop` \| `renew`. `dated` accepts `happened`, `reschedule`, `drop`. `intent` accepts `renew`, `drop`. Any other pair fails the job. `sentence` trim empty fails. `happened` requires a valid `day`. `reschedule` and `renew` require `anchor_end` on or after today. `happened` writes to `day`. `drop` writes to local today. Missing `kind` uses INDEX decision 9. After `reschedule` or `renew`, write that same `kind` back. Program write rules are INDEX decision 9.

4. **Weeks / months / years.** One call per required id from `gate.ts`. A day written during clarify, pool days, or future-sight counts as written this run. Prompt: source files listed in INDEX decision 6, `rollup.md`, `chain-prose.md`. Reply: full markdown. Program adds or strips `open: true`.

5. **Skeletons.** Program writes missing `node-create` files with the INDEX decision 8 skeleton. No model call.

6. **Nodes.** Skip this call and the skeleton step on future-sight-only and on empty-batch `endedOpenChain` rollup. Otherwise one call. Prompt: batch events, every day file written this run, node index (id, aliases, H1), full markdown of nodes written this run or mentioned by wikilink, alias, H1, or `node-create` in the batch, `nodes.md`. Reply JSON `{ "nodes": [{ "id", "markdown" }], "delete": ["id"] }`. The same id in both arrays fails. Program writes `nodes`, keeping an existing integer `activity_score` from disk and ignoring any score in the reply, then reads disk and rejects a `delete` id that fails INDEX decision 8. "Existed before this batch" means the node file existed at job start. Empty Standing facts or Current situation means the section body after the heading trims to empty.

7. **Archive.** Mechanical. Skip when the batch pool was empty. Append the snapshot batch lines to `archived.jsonl`. Rewrite `pending.jsonl` to keep only lines that were not in the snapshot.

8. **Disk check.** Mechanical. Failure throws; the job is `failed`. Session B does not run.

Clarify-generate prompt: day and node files written this run, asking and pending clarify files, `prompt.md`. Reply JSON `{ "questions": ["…"], "skip_reason": "…" }`. `skip_reason` is required only when `questions` is empty. Asking ids use `cla_` + local `YYYYMMDD` + `_` + 6 characters from `abcdefghijklmnopqrstuvwxyz0123456789`. Each question trim must be non-empty. Each question becomes `memories/clarify/asking/{id}.md` with frontmatter `id` and local RFC3339 `ts`, then a blank line, then the question string.

## Ask selection

`ASK_DAY_WINDOW = 30` local days ending today. Include a day file only when it exists. Current ISO week file if it exists. Latest month id and latest year id if any exist. Full pending.jsonl and both future-sight files.

Node match: a node id matches when the question contains `nodes/{id}/{id}` or the id as a substring bounded by a character that is not a Unicode letter, number, `.`, `_`, or `-`. An alias or H1 matches when its trim length is at least 2 and the question contains that string, case-insensitive. Several hits: the job text lists the ids in `memory_language` (`zh-Hant`: 「問題對上多個節點：」 plus the ids) and does not call the model.

## Ingest

`POST /ingest` body `{ "raw": "…" }`. Trim empty → 400 `{ "error": "missing_raw" }`. Success → 202 `{ "job_id", "status": "queued" }`.

Model reply JSON `{ "events": [{ "raw": "…", "note": "…", "ts": "…" }] }`. Empty `events` fails. Each `raw` trim non-empty. If `ts` is absent, use program now. If `ts` is present and does not parse as RFC3339, fail the job and append nothing. Ids are `evt_` + local `YYYYMMDD` + `_` + 6 characters from `abcdefghijklmnopqrstuvwxyz0123456789`, retried when the id already exists in pending or archived. If `extractAttachEmbeds(raw)` is non-empty, fail the job. Run `validateCreateMentionsInRaw` on each returned `raw` against live node ids; failure fails the job and appends nothing.

## Node merge

If either node file is absent, the CLI exits non-zero and writes nothing. Prompt: both node files, `merge.md`. Reply: full main-file markdown. Program writes the main file, keeping that file's existing integer `activity_score`, then `rewriteNodeLinks` merge, then `rm` the from directory. Delete of a missing id also exits non-zero.

## Disk check messages

Throw `Error` with a short English reason, no vault prose: `missing day 2026-03-21`, `clarify still pending cla_…`, `missing node …`, `missing week …`, `ended block still open …`, `open week missing flag …`, `future-sight still expired …`.

## Tests

Temp store. Fake runner inspects `turn.prompt` and returns canned JSON or markdown. Pi unit tests assert `noTools: "all"`, `tools: []`, `noSkills: true`, and `noContextFiles: true`. Do not call Pi or Grok SDKs except the existing injected Grok prompt tests, which must now expect `tools: []` and `settingSources: []`.
