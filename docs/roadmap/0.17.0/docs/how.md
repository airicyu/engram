# 0.17.0 HOW

What to build is [INDEX](../INDEX.md). This file is the shape of the code.

## Alias union

Add a helper next to `parseAliases` in `server/pipeline/files.ts`. It takes markdown and a list of alias strings. The union is `parseAliases(markdown)` plus that list. The helper returns markdown whose frontmatter `aliases` is that union. Trim each alias. Drop a trim-empty string. Treat two aliases as the same only when the trimmed strings are exactly equal; keep both when they differ only by case. Write the list as YAML block items, one alias per line. A plain string may be unquoted. If a string needs quoting for YAML, write a block item that current `parseAliases` can read back. If the union is empty, omit the `aliases` key. Keep other frontmatter keys. If the markdown has no YAML frontmatter and the union is non-empty, add frontmatter that contains the `aliases` list. If the union is empty, leave the markdown without an `aliases` key. `writeNodeFile` already strips and restores `activity_score`; run the alias union before that score restore, or after it, as long as the written file keeps both the kept score and the unioned aliases.

`writeNodeFile` reads the previous file when it exists. Pass `parseAliases(previous)` as the helper list, so the helper unions reply aliases from the markdown with aliases already on disk. Clarify absorb, distill skeletons and rewrites, and merge writes of the main file already call `writeNodeFile`, so they pick this up without a second path. `rewriteNodeLinks` and `scripts/node-sidecars.ts` stay in-place edits and do not call this union.

## Merge

In `runNodeMerge`, after `parseNodeMarkdown` and before `writeNodeFile`, compute required aliases:

- `parseAliases(intoMd)`
- `parseAliases(fromMd)`
- the from-id
- the from-file first H1 text when that H1 trim is non-empty. Parse the first `#` heading the same way `listNodeIndex` does, but if there is no first H1, do not add an H1 string and do not use the id fallback title as an H1

Pass those strings into the helper together with the reply markdown. The helper also reads aliases already in the reply markdown. Then call `writeNodeFile`, which also unions aliases already on the into-file. Doing the union twice is fine if the result is the same set. Written alias order is not an acceptance condition.

Do not add the into-id unless it was already an alias string on one of the files or in the reply.

## `merge.md`

Delete the sentence that requires frontmatter `aliases` to include the from-id and the from-file H1. Keep the fold-the-four-sections instruction and the `activity_score` instruction. Do not change `nodes.md` or `clarify.md` in this version.

## Tests

Add a `writeNodeFile` or distill/clarify node-write test: previous file has integer `activity_score` `41` and `aliases` containing `fict-alias`, fake reply markdown has no YAML frontmatter and no `aliases`, written file still contains `fict-alias` and `activity_score: 41`.

Add a second node-write assertion: previous file has `fict-alias`, fake reply markdown includes alias `fict-new`, written file contains both `fict-alias` and `fict-new`.

Extend the existing merge pipeline test, or add one next to it: from-file `# Side Name` with alias `fict-from`, from-id `side`, into-id `main` with alias `fict-into`, fake merge reply with alias `fict-reply`. Assert the written main file aliases include `fict-from`, `fict-into`, `fict-reply`, `side`, and `Side Name`. Also keep or add a merge whose fake reply is `# Merged` with no YAML frontmatter, and assert the written main file aliases include `fict-from`, `fict-into`, `side`, and `Side Name`.

Update `server/test/node-rewrite.test.ts` so it no longer requires `merge.md` to contain `aliases`. It may still require `nodes.md` to contain `alias`.
