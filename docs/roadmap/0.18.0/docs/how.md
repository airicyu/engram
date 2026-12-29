# 0.18.0 HOW

What to build is [INDEX](../INDEX.md). This file is the shape of the code.

## Match list

Build the match list from `listNodeIndex` after node skeletons and node rewrites. Each node contributes:

- its `id`, matched with the same id-character boundaries as ask (`[\p{L}\p{N}._-]`)
- its first H1 from `firstNodeHeading`, after trim, when that trim has length at least 2. If there is no first H1, contribute no H1 string. Do not use the id fallback title as an H1
- each alias, after trim, when that trim has length at least 2

An H1 or alias whose trimmed string consists only of `[A-Za-z0-9._-]` matches case-insensitively and uses Latin name boundaries `[A-Za-z0-9_-]`, not `\p{L}` and not `.`. Adjacent Han letters and a sentence period are not Latin name boundary characters. An H1 or alias whose trimmed string contains any character outside `[A-Za-z0-9._-]` matches as a case-insensitive occurrence of the full trimmed string, with no extra boundary.

Ambiguity for an H1 or alias uses the trim-and-case-insensitive string. If that string belongs to two or more nodes, drop it from every node. Keep other unique strings of those nodes.

## First-mention rewrite

Add one helper. It takes chain markdown and the match list. It returns markdown.

Leave a leading YAML frontmatter fence unchanged. Split the rest into regions: any text before the first line that starts with `##`, then each section whose heading line starts with `##` through the line before the next such heading or the end of the file. This matches `parseChainMarkdown`, which accepts `##Topic` with no space. The heading line is part of that section and may be rewritten.

Before scanning a region, if that region already contains `[[nodes/{id}/{id}]]` or `[[nodes/{id}/{id}|…]]` for a node, mark that node linked in the region.

In each region, scan left to right. Skip a span that is already inside `[[...]]`, `![[...]]`, or a leftover `[@…](node-create:…)` token. At each remaining index, take the longest match-list string that matches at that index under the Match list rules. If two strings of that length match different nodes, skip one character and continue. If the match belongs to a node that has not yet been linked in this region, and the occurrence is plain text, replace it with `[[nodes/{id}/{id}|{matched text}]]` and mark that node linked in this region. If that node is already linked in this region, leave the later occurrence and advance past the match.

Fictional fixture: existing node `fict-a` with H1 `Fictional`. Fake day reply:

```markdown
## Meet

Met Fictional at the fictional pier. Later Fictional left.

## Other

Fictional called.
```

Written day contains `[[nodes/fict-a/fict-a|Fictional]]` once in `## Meet`, still contains the later `Fictional` in that section, and contains `[[nodes/fict-a/fict-a|Fictional]]` once in `## Other`.

Ambiguous fixture: nodes `fict-a` and `fict-b` both have alias `Twin`. The spoken `Twin` stays unchanged.

`zh-Hant` fixture: node `fict-a` with H1 `虛構角色甲`. Fake day reply `## 體檢\n\n虛構角色甲上午完成就診。\n`. Written day contains `[[nodes/fict-a/fict-a|虛構角色甲]]`.

Latin boundary fixtures: alias `ai` leaves `mail` unchanged. H1 `Ann` leaves `Anna` unchanged.

Period fixture: H1 `Fictional` in `Met Fictional.` becomes `[[nodes/fict-a/fict-a|Fictional]]`.

Latin-next-to-Han fixtures: H1 `Beacon` in `同日發布Beacon 1.4。` becomes `[[nodes/beacon/beacon|Beacon]]`. H1 `Alice` in `早上與Alice開會。` becomes `[[nodes/alice/alice|Alice]]`.

Existing-link fixture: fake reply already contains `[[nodes/fict-a/fict-a|Fictional]]`, then later `Fictional` in the same section. The later spoken name stays unchanged.

## When the pass runs

In `runDistillSessionA`, after the node stage when that stage runs, and after rollups, rewrite every chain file written this run: each `daysWritten` day, and each week, month, and year the rollup stage wrote. Track those rollup ids in the distill result or a local set. Then archive when the batch pool is non-empty, then the disk check.

Create-token rewrite and missing-embed append stay at the day-write sites. The first-mention pass runs after those writes.

## HTTP URL normalize

Call `normalizeAttachmentEmbedsInMarkdown` from `writeChainFile` and `writeNodeFile` before `writeText`. Import already uses that helper. Do not add a second URL parser.

## Disk check

After the first-mention pass, for each chain file written this run, run the same rewrite again with the same match list built after node writes. If the result differs from the file on disk, fail. For each chain file written this run, and for each node id written by `writeNodeFile` this run, fail if `normalizeAttachmentEmbedsInMarkdown` would still change the file. Track those node ids in a set that includes skeletons, clarify node writes, and nodes-reply writes.

## Prompts

In `day.md`, delete the Wikilinks paragraph that asks the model to write first-mention links. Keep the create-token sentence that the model may leave a create token in the draft. Add one sentence: write spoken names; the program inserts first-mention wikilinks for known nodes.

In `rollup.md`, add the same spoken-name sentence. Do not ask the model to insert wikilinks.

Do not change `chain-prose.md`. Wikilinks in its good examples show the vault shape after the program write. They are not an instruction that the model must insert those links.

## Tests

Put the first-mention cases next to the other pipeline tests, or in a new `server/pipeline/chain-links.test.ts`, using `mkdtemp`. Cover the day fixture, the second section, the ambiguous alias, the `zh-Hant` fixture, the Latin boundary fixtures, the period fixture, the Latin-next-to-Han fixtures, the existing-link fixture, a clarify day or future-sight day, a this-batch create-token label, one rollup file, HTTP normalize on a chain write and on a node write, and the two disk-check failures.

Update any contract test that still requires `day.md` to contain the first-mention wikilink instruction.
