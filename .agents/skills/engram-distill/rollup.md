# Week, month, or year write

Return the full markdown for the one chain file named in this prompt. Do not return JSON. Do not write a preamble or process narration.

Read `chain-prose.md`. Replace the whole file. The first non-empty line after optional YAML frontmatter must be a `##` topic heading.

Use only the source files pasted in this prompt. A week reads that week's day files. A month prefers overlapping ended week files and uses day files for days not covered by those weeks. A year prefers month files.

Take a selection. Do not concatenate lower-level files into a digest. Drop leftover "this week so far" wording when the block has ended.

Write spoken names. The program inserts first-mention wikilinks for known nodes.

The program adds or strips `open: true`. Do not discuss the flag.
