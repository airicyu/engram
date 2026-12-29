# 0.16.0 WHY

What to build is [INDEX](../INDEX.md). This file records why, and what was rejected.

## Why the model still did mechanical day edits

0.14.0 moved file writes into the program. The day prompt still asked the model to turn a create token into a wikilink and to copy an attachment embed. Those two edits are string rules. A missed rewrite leaves `node-create:` in the diary, or drops a photo the user already attached. The program already parses both tokens.

## Rejected: fail the job when the model forgets

A disk check can catch a leftover token or a missing embed. It still leaves the success of a mechanical edit to the model. The program can apply the edit and then check.

## Rejected: rewrite create tokens before the model call

Pasting already-rewritten events would hide the user's create intent from the day writer. The diary still needs the label. Rewriting the model reply keeps the prompt honest and makes the file legal.

## Future-sight day writes

A future-sight sentence can land on a day file this run already wrote, or create a new day file. The disk check looks at every day written this run, so the same rewrite runs after that future-sight write. Leaving that path out would fail a 0.14.0 success path.

## Rejected: move prompt markdown out of `.agents/skills/`

0.14.0 kept those files as the prompt source. Moving them is a path rename. This version moves only executable scripts that the program already imports.

## Rejected: ship earlier versions inside this one

Ship still waits for the user.
