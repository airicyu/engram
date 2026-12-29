# 0.17.0 WHY

What to build is [INDEX](../INDEX.md). This file records why, and what was rejected.

## Why aliases still sat in the model reply

Ask matches a question against node id, aliases, and H1. Merge is supposed to leave the from-id and the from-file display name as aliases so later ask and distill can still find the surviving node. Those strings are already on disk. Copying them is a list union, the same kind of mechanical keep as `activity_score`.

A node rewrite that returns markdown without frontmatter currently drops aliases. The next ask then misses a name the vault already knew.

## Rejected: fail the job when aliases are missing

A disk check can catch a missing from-id. The merge would still depend on the model to copy strings the program already has. The program can write the union and keep the job successful.

## Rejected: keep asking the model and also union

Leaving the prompt sentence would keep two writers for the same list. The program union is enough. The model may still return aliases; the program keeps them and adds the required strings.

## Rejected: invent aliases from diary prose

This version copies strings already on the two node files, the from-id, and the from H1. It does not scan day files for new names.

## Rejected: ship earlier versions inside this one

Ship still waits for the user.
