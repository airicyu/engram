# 0.20.0 — Program finishes remaining mechanical ask and node checks

← [GUIDELINES](../GUIDELINES.md) · previous: [0.19.0](../0.19.0/INDEX.md) (`in progress`) · [changelog](../../../changelog.md) · [version](../../../version.md) · HOW: [docs/how.md](./docs/how.md) · WHY: [docs/reasoning.md](./docs/reasoning.md)

**Status:** `in progress`

> **Product sentence:** After 0.19.0 the program drops duplicate clarify questions, but three mechanical checks still sit in the model reply. Ask still trusts the model to say that an `open: true` week file is a draft through today. Distill still trusts the model to list an empty node in `delete`. Distill still trusts the model not to open a second node whose id, H1, or alias is already used. This version makes the program prepend the open-week sentence, delete an eligible empty node after the nodes call, and fail the job when a this-run node write collides on an exact identity string. The model still writes the ask answer, the node prose, and whether a fact belongs on a node. Prompt markdown stays under `.agents/skills/`. UI compose stays `POST /events`.

> **Decisions still open before start: none.**

0.14.0 through 0.19.0 are still `in progress` because the user has not said ship. This version is opened because remaining deterministic ask and node work still sits in the model reply. That is a soft-rule exception the user already authorized by asking to continue until the target architecture is done.

## Document map

| File | Role |
|------|------|
| [INDEX.md](./INDEX.md) | WHAT |
| [docs/how.md](./docs/how.md) | Open-week prepend, empty-node delete, identity collision, tests |
| [docs/reasoning.md](./docs/reasoning.md) | Why these checks leave the model |
| [HANDOFF.md](./HANDOFF.md) | Implementation handoff |

## Compared with 0.19.0

| Behavior | 0.19.0 | 0.20.0 |
|----------|--------|--------|
| Ask open-week notice | `prompt.md` asks the model to say the week is in progress through today | Program prepends a fixed sentence when the current week file has `open: true` |
| Empty node after distill | Model must list the id in `delete`; program checks emptiness | Program deletes an eligible empty node after the nodes call, even when `delete` omits it |
| Second node for a used name | `nodes.md` asks the model not to open a second file | Program fails the job when a this-run node shares an exact id, H1, or alias with another live node |

## Decided

| # | Topic | Decision |
|---|--------|----------|
| 1 | Ask open-week sentence | After the ask model call returns a non-empty answer, the program reads the current ISO week file for local today. When that file exists and `fileIsOpen` is true, the program prepends one sentence and a blank line, unless the answer already contains that exact sentence. `memory_language` `zh-Hant` uses `本週週記是本週至今的短稿，不是已收成的週記。` `zh-Hans` uses `本周周记是本周至今的短稿，不是已收成的周记。` Any other `memory_language` uses `This week's note is a draft through today, not a finished week.` Several node hits still return the id list and skip the model, and that path does not prepend. A missing week file, or a week file that is not open, does not prepend. `.agents/skills/engram-ask/prompt.md` no longer asks the model to mention the open flag. The model still writes the rest of the answer. |
| 2 | Empty-node delete | After the nodes reply is written, and after the existing `delete` array is applied with the current checks, the program deletes every node that existed at job start, is not a this-batch `node-create` id, was written this run (clarify absorb or the nodes reply), and whose on-disk `## Standing facts` and `## Current situation` bodies are both empty after trim. Delete uses the existing rewrite-links delete. A this-batch `node-create` id is not auto-deleted, even when those sections are empty. A node that this run did not write is left unchanged, even when those sections are already empty. An explicit `delete` id still fails the job under the current rules when the node is missing, is a this-batch `node-create` id, did not exist at job start, is also in `nodes`, or still has a non-empty Standing facts or Current situation body. `.agents/skills/engram-distill/nodes.md` no longer asks the model to list empty nodes in `delete`. The `delete` array may stay empty. The model still decides the node prose, including whether those sections are empty. |
| 3 | Node identity collision | After the node stage, including the empty-node delete in decision 2, and after the this-run chain first-mention pass, and before archive, the program fails the job when two live nodes share an identity string and at least one of those two nodes was written this run or is a this-batch `node-create` id. An identity string is the node id, compared exactly; or the first H1 after trim, when that trim has length at least 2, compared case-insensitively; or an alias after trim, when that trim has length at least 2, compared case-insensitively. An id collides only with another node's id, using exact equality. An H1 or alias collides with another node's H1 or alias when the trimmed strings are equal case-insensitively. An id does not collide with another node's H1 or alias. The program does not merge the two nodes. A collision that already existed between two nodes this run did not write does not fail the job. Future-sight-only and rollup-only runs skip the node stage and skip this check. Clarify absorb node writes are included because they add ids to `nodesWritten`. |
| 4 | Contracts | Update `docs/data-spec.md` so ask prepends the open-week sentence, distill deletes an eligible empty node without requiring the model `delete` list, and a this-run node identity collision fails the job. Add one sentence each to `docs/architecture/orchestration.md` for those three program checks. Update `.agents/skills/engram-ask/prompt.md` and `.agents/skills/engram-distill/nodes.md` as decisions 1 and 2 say. `server/test/clarify-skill.test.ts` no longer requires the ask prompt to mention `open: true` or `in progress through today`. Do not change `AGENTS.md` or `docs/api.md`. Prompt markdown stays under `.agents/skills/`. Do not change vault paths. Do not ship 0.14.0 through 0.20.0. |
| 5 | Tests | `bun test` stays green. Distill tests seed a pool line so the node stage runs. An ask test seeds the current ISO week file for local today with `open: true`, uses a fake reply that does not mention the open week, and asserts the returned text starts with the `zh-Hant` sentence from decision 1. A second ask test uses a missing current week file, or a current week file without `open: true`, and asserts the fake reply is returned unchanged. A distill test seeds an existing fictional node, uses a fake nodes reply that rewrites that node with empty Standing facts and Current situation and an empty `delete` array, and asserts the node directory is gone. A second distill test seeds a pool `raw` that contains `[@Fictional](node-create:fict-new)`, uses a fake nodes reply that writes `fict-new` with empty Standing facts and Current situation, and asserts that node file remains. A collision test seeds node `fict-a` with H1 `Fictional`, uses a fake nodes reply that writes new id `fict-b` with H1 `Fictional`, and asserts the job fails. A second collision test seeds node `fict-a` with H1 `Other fictional` and alias `Fictional`, uses a fake nodes reply that writes new id `fict-b` with H1 `fictional`, and asserts the job fails. The existing H1 `Other fictional` must not equal `Fictional` even after a case-insensitive compare. Tests use temp stores. They do not read a live vault. |

## Out of scope

- Shipping, commit, tag, or push
- Moving prompt markdown out of `.agents/skills/`
- Switching UI compose to `POST /ingest`
- Merging two nodes by name similarity
- Asking the program to decide whether a fact is worth a node
- Synonym or near-duplicate node-name detection
- Changing 0.14.0 stage order, reply shapes, or vault paths
- A TypeScript diary-style grader
- Prepending the open-week sentence on the several-hit ask path

## Acceptance

- [ ] An ask whose current week file has `open: true`, and whose fake reply does not mention that week, returns text that starts with `本週週記是本週至今的短稿，不是已收成的週記。` when `memory_language` is `zh-Hant`.
- [ ] An ask whose current week file is absent or not open returns the fake reply unchanged.
- [ ] A distill whose fake nodes reply empties an existing node's Standing facts and Current situation, and whose `delete` array is empty, removes that node directory.
- [ ] A pool event with `node-create:fict-new`, whose fake nodes reply writes `fict-new` with empty Standing facts and Current situation, still has that node file after distill.
- [ ] A distill whose fake nodes reply writes a new node whose H1 equals an existing node's H1 fails the job. A distill that seeds an existing node whose H1 is `Other fictional` and whose alias is `Fictional`, and whose fake nodes reply writes a new node with H1 `fictional`, also fails the job.
- [ ] `docs/data-spec.md` says the program prepends the open-week ask sentence, deletes an eligible empty node, and fails a this-run node identity collision. `docs/architecture/orchestration.md` names those three program checks. The ask prompt no longer asks the model to mention `open: true`. `nodes.md` no longer asks the model to list an empty node in `delete`.
- [ ] `bun test` passes. Tests do not read a live vault.

## Tracks

| Order | Work |
|-------|------|
| 1 | Ask open-week prepend, empty-node delete, identity collision check, prompt and contract updates, tests. `bun test`. |

## Anchor files

`server/pipeline/ask.ts`, `server/pipeline/distill-nodes.ts`, `server/pipeline/distill.ts`, `server/pipeline/files.ts`, `.agents/skills/engram-ask/prompt.md`, `.agents/skills/engram-distill/nodes.md`, `docs/data-spec.md`, `docs/architecture/orchestration.md`
