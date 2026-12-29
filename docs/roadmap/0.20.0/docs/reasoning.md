# 0.20.0 WHY

What to build is [INDEX](../INDEX.md). This file records why, and what was rejected.

## Why these checks still sat in the model reply

The program already reads the current week file, already knows `open: true`, already measures Standing facts and Current situation, and already has every live node id, H1, and alias. Whether a week file is open, whether two section bodies are empty, and whether two identity strings are equal are mechanical. A missed open-week sentence, a leftover empty node, or a second file for the same name is a vault or answer defect, not a prose choice.

## Rejected: fail the job when the model omits the open-week sentence

The answer text is still useful. Prepending the sentence keeps the job successful and makes the contract hold even when the model forgets.

## Rejected: require the model to list empty nodes in `delete`

Emptiness is already the delete condition. Listing the id is a second copy of that check. The program can delete the eligible node after the rewrite.

## Rejected: merge colliding nodes

Architecture still forbids merging two nodes by name. A collision fails the job so a person can name the ids for `bun run node -- merge`.

## Rejected: synonym detection

Near-duplicate names are a judgment. This version compares exact id strings and trim-equal H1 or alias strings only.

## Rejected: ship earlier versions inside this one

Ship still waits for the user.
