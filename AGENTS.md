# Engram — agent guide

This repo is **Engram**, a personal memory prototype. **The program writes the vault.** The model returns markdown or JSON and has no vault tools. `.agents/skills/` holds prompt text. `bun run distill|ask|ingest|node` and the optional Bun server call the same pipelines. Running `pi` at the repo root is not a vault writer.

The repo stands alone. Do not depend on another product repo. There is **no** dream staging, approve/discard, activities/short-term split, or in-process cron.

Current shipped version: [`version.md`](version.md). Unscheduled ideas: [`docs/roadmap/backlog/INDEX.md`](docs/roadmap/backlog/INDEX.md). Deliver one version with [`.agents/skills/roadmap-version/SKILL.md`](.agents/skills/roadmap-version/SKILL.md).

## Language

**Replies to the user are Traditional Chinese written prose.** Proper names, paths, APIs, and file names stay in English.

**Documents default to English** unless the user says otherwise, or a spec already requires another language. That includes `INDEX.md`, `reasoning.md`, `how.md`, `HANDOFF.md`, and other roadmap prose. Identifiers, paths, commands, JSON keys, and enums are English.

Write `docs/design-review.md` and `docs/implementation-review.md` in Traditional Chinese.

Roadmap prose already written (through the open version) stays as it was written. Do not rewrite it only to change language.

Memory text language is `memory_language` in `workspace.yaml`, default `zh-Hant`. Timezone is `workspace.yaml`, then `ENGRAM_TZ`, then `Asia/Hong_Kong`.

---

## Repo layout (intent)

| Path | Role |
|------|------|
| [`.agents/skills/`](.agents/skills/) | Prompt markdown for no-tool model calls |
| [`server/`](server/) | Bun pipelines: read, mechanical write, 202 dispatch, vault writes after a model reply |
| [`web/`](web/) | Static UI (hash routes). No React, no Vite |
| [`docs/data-spec.md`](docs/data-spec.md) | Vault contract |
| [`docs/api.md`](docs/api.md) | HTTP contract |
| [`docs/architecture/orchestration.md`](docs/architecture/orchestration.md) | Why a control-plane pipeline is in the program |
| [`docs/code-design-principles.md`](docs/code-design-principles.md) | File size, headers, folder cuts for `server/` and `web/` |
| [`docs/roadmap/`](docs/roadmap/GUIDELINES.md) | Version contracts |
| [`changelog.md`](changelog.md) / [`version.md`](version.md) | Ship log and current shipped version |
| `{store}/memories/` | Vault (Obsidian opens this). Default store `./demo-engram-data` via `ENGRAM_STORE_DIR` |

| Vault path | Role |
|------------|------|
| `memories/pool/pending.jsonl` | Events not yet distilled (`archived.jsonl` after) |
| `memories/clarify/{asking,pending,history}/` | Clarify questions, answers, absorbed |
| `memories/chain/days\|weeks\|months\|years/` | Day / week / month / year narrative |
| `memories/nodes/{id}/{id}.md` | One understanding file per subject. Optional frontmatter `aliases:` |
| `memories/_attachments/uploads/{day}/` | Images, written straight to the final directory |
| `memories/future-sight/upcoming.md`, `longTerm.md` | Future-sight zones |
| `{store}/jobs/` | Dispatch state. Not in the vault. Store git ignores it |

---

## What to read first

| Situation | Read |
|-----------|------|
| Implementing a scheduled version | That version's `docs/roadmap/X.Y.Z/INDEX.md` and its links. Follow [`docs/roadmap/GUIDELINES.md`](docs/roadmap/GUIDELINES.md) and [`docs/roadmap/agent-workflow.md`](docs/roadmap/agent-workflow.md) |
| User names a version or `/roadmap-version` | [`.agents/skills/roadmap-version/SKILL.md`](.agents/skills/roadmap-version/SKILL.md) |
| How a memory file is shaped | [`docs/data-spec.md`](docs/data-spec.md) |
| HTTP | [`docs/api.md`](docs/api.md) |
| Why distill then clarify-generate is two sessions | [`docs/architecture/orchestration.md`](docs/architecture/orchestration.md) |
| How to split a server or UI file | [`docs/code-design-principles.md`](docs/code-design-principles.md) |

**Priority:** a version INDEX decision > GUIDELINES architecture bans > [`docs/code-design-principles.md`](docs/code-design-principles.md) (privacy and path checks, then smallest design, then file layout) > [`docs/data-spec.md`](docs/data-spec.md) and [`docs/api.md`](docs/api.md).

---

## Architecture rules

These hold until an INDEX explicitly replaces one.

1. **The program writes the vault.** Distill, ask, ingest, clarify-generate, and node merge/delete are program pipelines. The model has no tools. Judgment of which day a pool event belongs to, diary style, whether to open a node, and what to ask stays in the model reply. The program validates those day ids. Paths, ids, moves, archive, and disk checks stay in the program. When a reply fails the format check, the program sends that error back in the same session until the reply passes.
2. **Do not put memory understanding into TypeScript.** The program may orchestrate stages and validate reply shape. It does not grade prose, invent diary sentences, or decide clarify questions.
3. **A fixed pipeline needs its own note** (order, why those steps are in the program, what the program must not decide). Authority: [`docs/architecture/orchestration.md`](docs/architecture/orchestration.md).
4. **No** dream staging, approve/discard, or dream report. Store git is local-only, commits only after a successful server-listed write or successful distill/ingest job or CLI, and never pushes.
5. **Distill gate.** Authority: `server/pipeline/distill-assign.ts`, `server/pipeline/gate.ts`, and [`docs/data-spec.md`](docs/data-spec.md) (when to write day / week / month / year). The model assigns each pool event to the day or days the content belongs to. The program writes those day files. Week, month, and year follow the days written this run. Day is required. An open week may exist. An open month or year may not.
6. **Nodes.** Do not merge two nodes by name similarity. Merge and delete only when the user names the ids, via `bun run node`. Do not maintain `activity_score` in distill.
7. **UI** stays static files under `web/`. Do not add React or Vite.

### Privacy (hard)

Real personal memory is a runtime store only (gitignored or outside the repo). Tests use `mkdtemp` or another isolated path. `demo-engram-data/` may contain only obviously fictional people and plots.

Do not copy a real vault into tests, demos, fixtures, or roadmap prose. If demo data is identifiable as a real person, clear it and report that. This is an incident, not a style nit.

### Skills

| Skill pack | Role |
|------------|------|
| `engram-ingest` | Prompt text for `POST /ingest` and `bun run ingest`. UI / `POST /events` stays mechanical and does not create clarify questions |
| `engram-distill` | Prompt text for Session A. The program absorbs clarify, assigns pool events to days, writes chain and nodes, archives the pool, and disk-checks. Does **not** write `asking` |
| `engram-clarify-generate` | Second distill call: 0–5 one-fact questions in `clarify/asking/` (skip if Session A had no pool or clarify work; 5 is the ceiling) |
| `engram-ask` | Prompt text. The program selects chain, pending, and future-sight, and pastes at most one node file |
| `engram-node` | Prompt text for merge. CLI merge or delete when the user names the ids. No UI, no HTTP |
| `engram-reset` | Empty the store after confirmation. Runs the reset script |

Chain prose: `.agents/skills/engram-distill/chain-prose.md` and [`docs/data-spec.md`](docs/data-spec.md) (分題材、寫成文).

### Server (optional)

`bun run dev` → `127.0.0.1` and `ENGRAM_PORT` (else `8797`). CLI: `bun run distill`, `bun run ask -- --q`, `bun run ingest -- --raw`, `bun run node`.

- Sync reads: `GET /search`, `/clarify/*`, `/nodes/graph`, `/attachments/file`, chain, nodes, pool, jobs.
- Mechanical writes: `POST /events`, `POST /attachments`, clarify submit / delete / aside.
- 202 dispatch: `POST /distill`, `POST /ask`, and `POST /ingest`.

No in-process cron. A system crontab may `POST /distill`. `ENGRAM_AGENT` selects the runner (`pi` or `grok`, default `pi`). Each model call opens a session, and a format-check failure is sent back in that same session until the reply passes. Pi model for the Pi runner: `ENGRAM_PI_MODEL` / `PI_MODEL`, then `workspace.yaml` `pi_model`. If neither is set, the Pi session uses the Pi agent default (`~/.pi/agent/settings.json`). An explicit value does not change the interactive `pi` CLI. Pi sessions pass `thinkingLevel` `high` unless the explicit model string resolves a level, or `ENGRAM_PI_THINKING` sets one (`off`, `minimal`, `low`, `medium`, `high`, `xhigh`, `max`). A blank `ENGRAM_PI_THINKING` leaves that resolution in place. Grok model: `ENGRAM_GROK_MODEL`, then `workspace.yaml` `grok_model`, else Cursor model id `auto`. `ENGRAM_GROK_CONTEXT`, `ENGRAM_GROK_REASONING_EFFORT`, and `ENGRAM_GROK_FAST` are sent as `context`, `reasoning_effort`, and `fast` only when non-empty. Grok sessions log `thinking sdk-default` and do not send a Pi thinking level. `ENGRAM_DEBUG` (`1`, `true`, `yes`, or `on`) appends each agent prompt and reply as one JSON line to `{store}/jobs/debug.log`. Unset leaves debug off. That file can contain vault prose and stays out of job JSON and the terminal. `CURSOR_API_KEY` is process environment only. When it is unset, the Grok runner omits `apiKey` and the SDK uses the login stored by `Cursor.auth.login()` (`~/.cursor/sdk/auth.json`), not the interactive Grok CLI login.

UI hashes: `#/events` `#/seek` `#/clarify` `#/memory`.

---

## Working habits

- **Do not commit unless the user asks.** **Do not push unless the user asks.**
- **Branches.** Do not pre-open a version branch named `vX.Y.Z`. Develop on `main`, or on a feature branch when the work should land later. Commit only when the user asks. Merge a feature branch into `main` only when the user asks. When a version is ready, the user creates the git tag by hand (for example `vX.Y.Z`). Do not create that tag, and do not push, unless the user asks. Open a merge request only when the user asks.
- Anything discussed in chat but not written into the roadmap or a contract file **does not exist** for the next agent.
- When a contract changes, update `docs/data-spec.md`, `docs/api.md`, this file, and the related skills in the same work. Change `version.md` and `changelog.md` only when that version ships.
- Do not reset a real `ENGRAM_STORE_DIR` unless the user asks.

### Cutting a version

`version.md` is the latest **shipped** version. A version's status (`planned`, `in progress`, `shipped`) lives on that version's INDEX.

Write the INDEX as `planned`. Set it to `in progress` when implementation starts. On a `roadmap-version` run, this session does that work after the design gate and `HANDOFF.md`.

Only after the user says ship: check the acceptance boxes, set that INDEX to `shipped`, set `version.md`, add the changelog section, and delete the backlog file. The contract files named above already match the change.

If the previous version is not `shipped`, do not open a new version. This is a soft rule: remind the user, do not hard-block. If they still want it opened, open it.

While a version is `in progress`, further work for that effort goes into that INDEX. Do not open the next version number for it.
