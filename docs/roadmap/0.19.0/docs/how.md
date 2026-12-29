# 0.19.0 HOW

What to build is [INDEX](../INDEX.md). This file is the shape of the code.

## Question text

Read each `clarify/asking/*.md` and `clarify/pending/*.md`. Strip a leading YAML frontmatter fence. For a pending file, if the remaining body contains a line that is exactly `## Answer`, keep only the text before that line. An asking file uses the whole body after frontmatter. Trim the result. That string is the existing question text.

## Drop

In `runClarifyGenerate`, after the current parse, ceiling, and non-empty checks:

1. Build the set of existing question texts from asking and pending.
2. Walk the reply questions in order. Keep a question when its trim is not in that set and has not already been kept in this reply. Add each kept trim to the set.

If the reply array length was greater than 5, still fail before the drop. If a reply item is missing or trim-empty, still fail.

## Write or skip

If the kept list has 1–5 items, write asking files as today.

If the reply array was empty, keep the current skip-reason rule.

If the reply array had 1–5 items and the kept list is empty, return `{ text: "duplicate questions already asking or pending", skipReason: "duplicate questions already asking or pending" }` and write no asking file. `runDistillOrchestrated` already copies `skipReason` into `output.clarify_skip_reason`.

## Tests

Add cases next to the existing clarify-generate tests, using `mkdtemp`. Call `runClarifyGenerate` directly, or call `runDistillOrchestrated` with a pool line or pending file so Session B runs. Do not seed only an asking file and then run a full distill: Session B would not start. A pending `## Answer` fixture must still sit in `clarify/pending/` when Session B reads files; a direct `runClarifyGenerate` call is enough for that fixture. Cover an asking duplicate plus a new question, a repeated new question, an all-duplicate reply, and a pending file whose body is `Fictional gap?\n\n## Answer\n\nYes.\n`.
