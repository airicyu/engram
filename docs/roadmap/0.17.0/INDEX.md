# 0.17.0 — Program keeps and writes node aliases

← [GUIDELINES](../GUIDELINES.md) · previous: [0.16.0](../0.16.0/INDEX.md) (`in progress`) · [changelog](../../../changelog.md) · [version](../../../version.md) · HOW: [docs/how.md](./docs/how.md) · WHY: [docs/reasoning.md](./docs/reasoning.md)

**Status:** `in progress`

> **Product sentence:** After 0.16.0 the program writes day mechanical tokens, but a `writeNodeFile` node write still trusts the model to keep `aliases`, and merge still asks the model to add the from-id and the from-file H1. Those strings are mechanical. This version makes `writeNodeFile` keep existing aliases, and makes merge add the from-id and from-file H1. In-place rewrite-links and sidecar score writes stay as they are. Prompt markdown stays under `.agents/skills/`. UI compose stays `POST /events`.

> **Decisions still open before start: none.**

0.14.0, 0.15.0, and 0.16.0 are still `in progress` because the user has not said ship. This version is opened because remaining deterministic alias work still sits in the model reply. That is a soft-rule exception the user already authorized by asking to continue until the target architecture is done.

## Document map

| File | Role |
|------|------|
| [INDEX.md](./INDEX.md) | WHAT |
| [docs/how.md](./docs/how.md) | Alias union, merge required strings, prompt leftover |
| [docs/reasoning.md](./docs/reasoning.md) | Why aliases leave the model |
| [HANDOFF.md](./HANDOFF.md) | Implementation handoff |

## Compared with 0.16.0

| Behavior | 0.16.0 | 0.17.0 |
|----------|--------|--------|
| Node write aliases | Model reply is written as returned; a missing `aliases` list drops the old names | Program unions aliases already on disk with aliases in the reply |
| Merge aliases | `merge.md` asks the model to add from-id and from-file H1 | Program adds from-id, from-file H1, and aliases from both files |
| `activity_score` | Program keeps the disk integer | Unchanged |

## Decided

| # | Topic | Decision |
|---|--------|----------|
| 1 | Keep aliases on node write | Every `writeNodeFile` write of `memories/nodes/{id}/{id}.md` keeps the alias strings already on that file, then adds any alias strings in that markdown's frontmatter `aliases` list. That path covers distill skeletons and rewrites, clarify absorb node writes, and merge writes of the main file. `rewriteNodeLinks` and `scripts/node-sidecars.ts` stay in-place edits and do not re-run this union. Each alias is trimmed before the union. A trim-empty string is dropped. Duplicates are stored once by exact trimmed string; two aliases that differ only by case are both kept. Order is previous aliases first, then new reply aliases that were not already present. If the markdown being written has no YAML frontmatter and the union is non-empty, the program adds frontmatter that contains the `aliases` list. An empty union writes no `aliases` key. The program still keeps an existing integer `activity_score` and still ignores a score in the reply. |
| 2 | Merge aliases | After the model returns the merged main-file markdown, and before the file is written, the program unions: aliases already on the into-file, aliases already on the from-file, aliases in the reply, the from-id, and the from-file first H1 text when that H1 trim is non-empty. If the from-file has no first H1, the program does not add an H1 string and does not treat the from-id fallback title as an H1. It does not add the into-id as an alias of itself unless that string was already an alias on one of the files or in the reply. Merge write order is not an acceptance condition. `merge.md` no longer asks the model to edit `aliases`. The model still returns the full main-file markdown. The program still keeps the into-file `activity_score`, still runs rewrite-links merge, and still deletes the from-directory. |
| 3 | Contracts | Update `docs/data-spec.md` so node writes keep aliases and merge aliases are a program step. Update `.agents/skills/engram-node/merge.md` so it no longer asks the model to write aliases. Add one sentence to `docs/architecture/orchestration.md` that node writes keep aliases and merge adds the from-id and from H1. Do not change `.agents/skills/engram-distill/nodes.md` or `clarify.md` for this version. Do not change `AGENTS.md` or `docs/api.md`. Prompt markdown stays under `.agents/skills/`. Do not change vault paths. Do not ship 0.14.0, 0.15.0, 0.16.0, or 0.17.0. |
| 4 | Tests | `bun test` stays green. A unit or pipeline test writes a node whose on-disk file already has aliases and an integer `activity_score`, uses a fake reply with no YAML frontmatter that omits `aliases`, and asserts the written file still has those aliases and that score. A second node-write assertion uses a fake reply that includes a new alias absent from disk and asserts the written file keeps the old alias and the new alias. A merge test uses a fake reply whose aliases include `fict-reply`, a from-file whose H1 is not the from-id, a from-file alias, and an into-file alias different from the from-file alias, and asserts the written main file aliases include both old aliases, `fict-reply`, the from-id, and the from-file H1. A merge whose fake reply has no YAML frontmatter still writes both files' previous aliases, the from-id, and the from-file H1. `server/test/node-rewrite.test.ts` no longer requires `merge.md` to contain `aliases`. Tests use temp stores. They do not read a live vault. |

## Out of scope

- Shipping, commit, tag, or push
- Moving prompt markdown out of `.agents/skills/`
- Switching UI compose to `POST /ingest`
- Asking the program to invent a new alias that was not on disk, in the reply, the from-id, or the from H1
- Changing 0.14.0 stage order, reply shapes, or vault paths
- A TypeScript diary-style grader

## Acceptance

- [ ] A node write whose fake reply has no YAML frontmatter and omits `aliases` keeps the aliases and integer `activity_score` already on that file. A node write whose fake reply adds a new alias keeps the old alias and the new alias.
- [ ] A merge whose fake reply includes a new alias writes a main file whose aliases include both files' previous aliases, that reply alias, the from-id, and the from-file H1. A merge whose fake reply has no YAML frontmatter still writes both files' previous aliases, the from-id, and the from-file H1.
- [ ] `merge.md` does not ask the model to edit `aliases`. `docs/data-spec.md` says the program keeps aliases on node writes and adds merge aliases. `docs/architecture/orchestration.md` says node writes keep aliases and merge adds the from-id and from H1.
- [ ] `bun test` passes. Tests do not read a live vault.

## Tracks

| Order | Work |
|-------|------|
| 1 | Keep aliases on `writeNodeFile`. Merge unions the required alias strings. Update `merge.md`, contracts, and tests. `bun test`. |

## Anchor files

`server/pipeline/files.ts`, `server/pipeline/node.ts`, `server/pipeline/distill-nodes.ts`, `server/pipeline/distill-clarify.ts`, `.agents/skills/engram-node/merge.md`, `docs/data-spec.md`, `docs/architecture/orchestration.md`, `server/pipeline/pipeline.test.ts`, `server/test/node-rewrite.test.ts`
