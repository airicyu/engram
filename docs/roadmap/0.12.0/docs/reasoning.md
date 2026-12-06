# 0.12.0 WHY

What to build is [INDEX](../INDEX.md). This file only records why, and what was rejected.

## Failure mode: the model stops after the day file

Session A used to prompt again when week, month, year, archive, or clarify files were missing. That continue existed because a flash model at low thinking often ended the turn after writing the day. The skill already contained the gate. Repeating the gate in the prompt did not keep the turn open.

## What changed instead of another continue

The skill is now a single order, with prose examples and node rewrite detail in files read at the step that needs them. The server passes `thinkingLevel` `high` unless the model string names a level. The program no longer checks the vault after Session A. A partial distill can now count as success. That is accepted for this version. The skill tells the model to check the disk before it replies. Nothing in the server enforces that check.

## Rejected: one prompt for distill and clarify-generate

0.3.0 measured that a single prompt which says to generate questions after distill stops with zero asking files. Session B stays a separate session. Raising thinking does not reopen that decision.

## Rejected: keep the disk gate and only shorten the skill

The gate was the second prompt. Shipping the shorter skill while still listing missing files and prompting again would leave the two-step Session A this version removes.
