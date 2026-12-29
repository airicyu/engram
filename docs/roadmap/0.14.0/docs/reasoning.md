# 0.14.0 WHY

What to build is [INDEX](../INDEX.md). This file records why, and what was rejected.

## Failure mode: the skill is the operator

0.1.0 made pi-agent skills the writer so Lite would not grow a TypeScript diary engine. Later versions added gates, moves, quotas, and disk rules as skill steps. 0.12.0 then removed the program check after Session A. The model now has to remember to write, move, archive, and verify. A stop still counts as success. That is the failure this version removes.

The program can already compute today, ISO weeks, `open` flags, `node-create` ids, expired future-sight ids, and whether a file exists. Those steps do not need a model. Diary sentences, node prose, absorb versus dismiss, future-sight outcome, clarify questions, ask answers, and ingest splits still need a model.

## Why the program writes files

A model with `write` and `bash` can skip archive, leave clarify pending, or invent an attachment path. A model with no tools can only return text. The program then writes the paths it chose. Disk check after Session A makes a partial distill a failed job.

## Why stages, not one JSON plan

One reply that names every file is a smaller orchestrator and a larger failure: one bad object drops the batch. Old Engram used separate extract and rollup calls. This version does the same with day, week, month, year, node, and future-sight calls. Each call returns one file or one small JSON object.

## Why tools are empty

If the prompt already contains the excerpts, read tools only add a second, unchecked path. Empty tools make Pi and Grok the same shape: text in, text out.

## Rejected: keep skills as the writer and only restore the disk check

A check after a skill session would fail more jobs. It would still leave moves, ids, and archive to the model. The operator would stay non-deterministic.

## Rejected: restore dream staging, approve, or dual chain files

Those are product workflow. This version changes who executes file steps. Vault paths and the live single-file chain stay.

## Rejected: a TypeScript prose linter as a hard fail

Style stays in `chain-prose.md` and the model reply. The disk check looks at presence, ids, frontmatter flags, and clarify history keys.

## Rejected: keep `pi` CLI as a second writer

Two writers diverge. The bun pipeline is the writer. Skill markdown remains the prompt source.

## Rejected: parse "write this month" on `POST /distill`

The HTTP body is empty. A crontab has no utterance. Parent files are rewritten from days written this run and from ended `open: true` blocks. Asking the model to notice a spoken request would put the gate back in the skill.

## Future-sight before rollup

A future-sight sentence lands on a day file. Week, month, and year are written after that, so the rollup can see the sentence.
