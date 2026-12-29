# 0.16.0 HOW

What to build is [INDEX](../INDEX.md). This file is the shape of the code.

## Create-token rewrite

Add `rewriteCreateMentions(markdown: string): string` next to the existing parser in `server/nodes/mentions.ts`. It replaces every legal create token with `[[nodes/{id}/{id}|label]]`. An empty label uses the id. An illegal id stays as the original token.

Call it in `writePoolDay` and in the clarify day-write path after `parseChainMarkdown` and before `writeChainFile`. After a future-sight write creates or appends a day file, read that day file, rewrite create tokens, and write it back. Do not rewrite node markdown.

## `day.md`

Delete the sentence that tells the model to insert the same exact embed. Delete the create-mention rewrite sentence and the sentence that forbids pasting a `node-create:` token into the day file. Keep the rule that the model must not invent attachment paths, claim to see pixels, or write HTTP attachment URLs. The model may leave a create token from the pasted events in the diary draft.

Keep a first-mention sentence for wikilinks the model writes itself: in a `##` section, the first mention of a node uses `[[nodes/{id}/{id}|label]]`, and later mentions in that section may use the spoken name. Program rewrites of create tokens are not bound by that first-mention rule.

## Attachment embeds

In `writePoolDay`, after the create-token rewrite, collect legal paths from each assigned event `raw` with `extractAttachEmbeds`. That helper returns paths such as `_attachments/uploads/2026-03-21/photo.jpg`. Form `![[{path}]]` before comparing or appending. Append each missing embed as `\n{embed}\n`. Deduplicate. An event assigned to that day contributes its embeds even when the upload folder date differs from the diary day. Do not remove embeds the model already wrote. Do not add an embed that was not on those events. Do not write a bare path into the day file.

Clarify day writes skip this step.

## Disk check

Pass this-run day ids and the pool events used for pool-day writes into `runDiskCheck`, or re-read the written day files and those events. Fail when:

- a this-run day file, including a day written by clarify, pool, or future-sight, still contains the substring `node-create:`
- a pool-day file written this run is missing a legal embed from an event assigned to that day

Future-sight-only and rollup-only runs skip the embed check because they did not write pool days. They still run the `node-create:` check on any day file they wrote.

## Script moves

| From | To |
|------|----|
| `.agents/skills/engram-distill/scripts/open-chain.ts` | `server/chain/open-chain.ts` |
| `.agents/skills/engram-node/scripts/rewrite-links.ts` | `server/nodes/rewrite-links.ts` |
| `.agents/skills/engram-reset/scripts/reset-store.ts` | `scripts/reset-store.ts` |

Fix relative imports inside the moved files. Update `distill.ts`, `distill-nodes.ts`, `node.ts`, `gate.ts`, `server/worker/open-weeks.test.ts`, `server/test/node-rewrite.test.ts`, `package.json`, and `.agents/skills/engram-reset/SKILL.md`. Change the moved `open-chain.ts` header comment to `bun run server/chain/open-chain.ts`. Delete the old files and empty `scripts/` folders under those skills.

## Names and copy

Rename `runSkillJob` to `runPipelineJob` in program files and in this version's contract files. Do not rewrite historical roadmap prose.

`web/i18n.js`:

- `events.tab_consolidate` zh-Hant: 「沉澱」
- `distill.title` zh-Hant: 「沉澱」

## Tests

Add one pipeline test with a fake runner that returns `## Fictional\n\nMet [@Fictional](node-create:fict-new).\n` for a pool event whose `raw` contains that create token and `![[_attachments/uploads/2026-03-21/photo.jpg]]`. Assert the day file contains `[[nodes/fict-new/fict-new|Fictional]]`, the embed, and no `node-create:`.

Add a clarify test whose fake absorb reply writes a day file that still contains a legal create token. Assert the written day file has the wikilink and no `node-create:`.

Add a future-sight test whose fake reply sentence, or the existing day body, still contains `[@Fictional](node-create:fict-new)`. Assert the written day file has `[[nodes/fict-new/fict-new|Fictional]]` and no `node-create:`.

Add a disk-check failure test. One way is a fake day reply that contains an illegal create token such as `[@x](node-create:bad id)`, which the rewrite leaves in place. Another way is `beforeCheck` removing a required embed from a pool-day file. Either failure is enough if the other rule is covered by a second assertion or a second test.

Update `server/test/shell-ui.test.ts` so it expects zh-Hant 「沉澱」 and does not require 「沉澱入夢」.

Update `server/test/attachments-skill.test.ts` so it still requires `day.md` to forbid inventing a path and claiming to see pixels, and does not require an embed example or a `node-create` rewrite sentence.

Keep the existing node-create skeleton test.

## Browser

After the copy change, open `#/events`, switch to the distill tab, and confirm the zh-Hant tab and title say 沉澱.
