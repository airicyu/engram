# 0.18.0 — Program writes first-mention chain wikilinks

← [GUIDELINES](../GUIDELINES.md) · previous: [0.17.0](../0.17.0/INDEX.md) (`in progress`) · [changelog](../../../changelog.md) · [version](../../../version.md) · HOW: [docs/how.md](./docs/how.md) · WHY: [docs/reasoning.md](./docs/reasoning.md)

**Status:** `in progress`

> **Product sentence:** After 0.17.0 the program keeps node aliases, but a chain write still asks the model to turn the first mention of a known node into `[[nodes/{id}/{id}|label]]`, and a model reply can still leave an HTTP attachment URL in a chain or node file. Those edits are string rules. This version makes the program rewrite first mentions on chain files written this run, and normalize valid HTTP attachment URLs on chain and node writes. Prompt markdown stays under `.agents/skills/`. UI compose stays `POST /events`.

> **Decisions still open before start: none.**

0.14.0, 0.15.0, 0.16.0, and 0.17.0 are still `in progress` because the user has not said ship. This version is opened because remaining deterministic chain-link work still sits in the model reply. That is a soft-rule exception the user already authorized by asking to continue until the target architecture is done.

## Document map

| File | Role |
|------|------|
| [INDEX.md](./INDEX.md) | WHAT |
| [docs/how.md](./docs/how.md) | Match rules, pass order, prompt leftover |
| [docs/reasoning.md](./docs/reasoning.md) | Why first-mention links leave the model |
| [HANDOFF.md](./HANDOFF.md) | Implementation handoff |

## Compared with 0.17.0

| Behavior | 0.17.0 | 0.18.0 |
|----------|--------|--------|
| Chain first-mention wikilink | `day.md` asks the model to write `[[nodes/{id}/{id}|label]]` on the first mention in a `##` section | Program rewrites the first unique mention of a known node in each `##` section of a chain file written this run |
| HTTP attachment URL in vault markdown | Model is told not to write it; import already normalizes | Program normalizes a valid HTTP attachment URL to `![[_attachments/uploads/{day}/{file}]]` on chain and node writes |
| Create-token rewrite and missing embeds | Program | Unchanged |

## Decided

| # | Topic | Decision |
|---|--------|----------|
| 1 | First-mention rewrite | After Session A has finished every chain write this run, and after node skeletons and node rewrites when those stages run, and before archive and the disk check, the program rewrites first-mention wikilinks on every chain file written this run. That set is every day id in `daysWritten`, plus every week, month, and year id the rollup stage wrote. Early-exit with zero model calls skips the pass. Future-sight-only and rollup-only still run the pass on the chain files they wrote. The rewrite uses the node index after those node writes, so a this-batch `node-create` skeleton is already a known node. An id match equals that node's id and uses id-character boundaries `[\p{L}\p{N}._-]`, the same boundaries as ask. An H1 or alias match uses the trimmed string, length at least 2, case-insensitive. The H1 is the first `#` heading, the same parse as `firstNodeHeading`; a node with no first H1 contributes no H1 string, and the program does not treat the id fallback title as an H1. If that trimmed H1 or alias consists only of `[A-Za-z0-9._-]`, the match uses Latin name boundaries `[A-Za-z0-9_-]`, not `\p{L}` and not `.`, so `Ann` does not match inside `Anna`, `ai` does not match inside `mail`, `Fictional` still matches in `Met Fictional.`, and a Latin name still matches when the adjacent character is a Han letter, as in `同日發布Beacon 1.4。` and `早上與Alice開會。`. If that trimmed H1 or alias contains any character outside `[A-Za-z0-9._-]`, the match is a case-insensitive occurrence of the full trimmed string with no extra boundary, so a `zh-Hant` name still matches when the next character is another Han letter. Ambiguity for an H1 or alias uses the trim-and-case-insensitive string: if that string matches two or more nodes, it is dropped from every node. Inside each `##` section, including the heading line, and in any text before the first `##`, the program finds the first unprotected occurrence of each node. If that region already contains a node wikilink whose target id is that node, the node counts as already linked in that region and later spoken names stay. If the first occurrence is plain text, the program replaces that one occurrence with `[[nodes/{id}/{id}|{matched text}]]`. Later occurrences in the same section stay as written. The program does not rewrite inside YAML frontmatter, inside `[[...]]`, inside `![[...]]`, or inside a leftover create token. Overlapping matches prefer the longer name. The program does not invent a link for a name that is not a unique id, H1, or alias. `day.md` and `rollup.md` no longer ask the model to write first-mention wikilinks. The model may write spoken names. The model may still write a wikilink; the program leaves an existing wikilink. Create-token rewrite stays as in 0.16.0 and still runs at each day write, before this pass. |
| 2 | HTTP attachment URLs | `writeChainFile` and `writeNodeFile` run the existing `normalizeAttachmentEmbedsInMarkdown` before the file is stored. A markdown image whose href is `GET /attachments/file?path=…` or `/api/attachments/file?path=…` and whose decoded path is a legal `_attachments/uploads/{day}/{file}` becomes `![[that path]]`. An illegal path stays unchanged. The program does not invent a path. `day.md` still forbids inventing a path, claiming to see pixels, and writing an HTTP attachment URL. |
| 3 | Disk check | After the first-mention pass, Session A disk check fails if any chain file written this run would still change under the same first-mention rewrite, or if any chain or node file written this run still contains a valid HTTP attachment URL of the form in decision 2. The check does not grade prose. |
| 4 | Contracts | Update `docs/data-spec.md` so the program writes first-mention chain wikilinks and normalizes valid HTTP attachment URLs. Add one sentence to `docs/architecture/orchestration.md` that chain writes rewrite first-mention wikilinks, and one sentence that chain and node writes normalize a valid HTTP attachment URL. Update `.agents/skills/engram-distill/day.md` and `rollup.md` so they no longer ask the model to insert those links. Do not change `chain-prose.md`, `AGENTS.md`, or `docs/api.md`. Prompt markdown stays under `.agents/skills/`. Do not change vault paths. Do not ship 0.14.0, 0.15.0, 0.16.0, 0.17.0, or 0.18.0. |
| 5 | Tests | `bun test` stays green. A pool day test uses a fake runner that returns day markdown containing the spoken H1 of an existing fictional node and no wikilink, and asserts the written day file has `[[nodes/{id}/{id}|{that H1}]]` on the first mention and leaves a later spoken mention in the same section unchanged. A second section in the same file gets its own first-mention link. An ambiguous alias shared by two fictional nodes is left as spoken text. A `zh-Hant` fixture asserts that H1 `虛構角色甲` in `虛構角色甲上午完成就診。` becomes a first-mention wikilink. A Latin fixture asserts that alias `ai` does not rewrite `mail`, and that H1 `Ann` does not rewrite `Anna`. A period fixture asserts that H1 `Fictional` in `Met Fictional.` becomes a first-mention wikilink. A Latin-next-to-Han fixture asserts that H1 `Beacon` in `同日發布Beacon 1.4。` and H1 `Alice` in `早上與Alice開會。` each become a first-mention wikilink. A fixture whose fake reply already contains `[[nodes/fict-a/fict-a|Fictional]]` leaves a later spoken `Fictional` in the same section unchanged. A clarify day write or a future-sight day write whose fake reply uses a known node's spoken H1 and no wikilink writes the matching first-mention wikilink. A pool event with a legal create token, whose fake day reply uses that token's label as a spoken name and contains neither the token nor a wikilink, writes `[[nodes/{id}/{id}|{that label}]]` on the first mention. A rollup test asserts a week, month, or year file written this run also gets the first-mention link. A chain write and a node write whose fake replies contain a valid HTTP attachment URL each store the matching `![[_attachments/uploads/…]]` embed. A disk-check test fails when a this-run chain file still lacks a required first-mention rewrite, or when a this-run chain or node file still contains a valid HTTP attachment URL. Tests use temp stores. They do not read a live vault. |

## Out of scope

- Shipping, commit, tag, or push
- Moving prompt markdown out of `.agents/skills/`
- Switching UI compose to `POST /ingest`
- Asking the program to invent a wikilink for a name that is not a unique node id, H1, or alias
- Applying the chain first-mention rule to node files
- Changing 0.14.0 stage order, reply shapes, or vault paths
- A TypeScript diary-style grader
- Dropping duplicate clarify-generate questions

## Acceptance

- [ ] A pool day write whose fake reply uses a known node's spoken H1 and no wikilink writes `[[nodes/{id}/{id}|{that H1}]]` on the first mention in that `##` section, and leaves a later spoken mention in the same section unchanged. A second `##` section gets its own first-mention link. An ambiguous alias shared by two nodes stays spoken text. H1 `虛構角色甲` in `虛構角色甲上午完成就診。` becomes a first-mention wikilink. Alias `ai` does not rewrite `mail`. H1 `Ann` does not rewrite `Anna`. H1 `Fictional` in `Met Fictional.` becomes a first-mention wikilink. H1 `Beacon` in `同日發布Beacon 1.4。` and H1 `Alice` in `早上與Alice開會。` each become a first-mention wikilink. A reply that already contains the node wikilink leaves a later spoken name in the same section unchanged.
- [ ] A clarify day write or a future-sight day write whose fake reply uses a known node's spoken H1 and no wikilink writes the matching first-mention wikilink. A pool event with a legal create token, whose fake day reply uses that token's label as a spoken name, writes the matching first-mention wikilink.
- [ ] A week, month, or year file written this run also gets the first-mention link.
- [ ] A chain write and a node write whose fake replies contain a valid HTTP attachment URL each store the matching `![[_attachments/uploads/…]]` embed.
- [ ] After the first-mention pass, the disk check fails if a this-run chain file would still change under the same rewrite, or if a this-run chain or node file still contains a valid HTTP attachment URL.
- [ ] `day.md` and `rollup.md` do not ask the model to write first-mention wikilinks. `docs/data-spec.md` says the program writes those links and normalizes valid HTTP attachment URLs. `docs/architecture/orchestration.md` says chain writes rewrite first-mention wikilinks, and that chain and node writes normalize a valid HTTP attachment URL.
- [ ] `bun test` passes. Tests do not read a live vault.

## Tracks

| Order | Work |
|-------|------|
| 1 | First-mention rewrite pass, HTTP URL normalize on chain and node writes, disk check, prompt and contract updates, tests. `bun test`. |

## Anchor files

`server/pipeline/files.ts`, `server/pipeline/distill.ts`, `server/pipeline/distill-day.ts`, `server/pipeline/distill-clarify.ts`, `server/pipeline/distill-future.ts`, `server/pipeline/distill-rollup.ts`, `server/pipeline/check.ts`, `server/markdown/embeds.ts`, `.agents/skills/engram-distill/day.md`, `.agents/skills/engram-distill/rollup.md`, `docs/data-spec.md`, `docs/architecture/orchestration.md`
