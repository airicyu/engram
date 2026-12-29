# Day write

Return the full markdown for one day file. Do not return JSON. Do not write a preamble or process narration.

Read `chain-prose.md` in this prompt. Replace the whole file. The first non-empty line after optional YAML frontmatter must be a `##` topic heading.

Use the pasted pool events assigned to this day and the existing day file when one is present.

Attachments: Never invent a path. Never claim to see pixels. Do not write HTTP attachment URLs.

Write spoken names. The program inserts first-mention wikilinks for known nodes.

The model may leave a create token from the pasted events in the diary draft.

Do not write week, month, year, node, pool, or clarify files. The program writes the path.
