# 0.15.0 WHY

What to build is [INDEX](../INDEX.md). This file records why, and what was rejected.

## Why a close-out version

0.14.0 moved vault writes into the program. The UI still tells the user that a skill answers questions and skips node files. The future-sight page still says opening it writes pending. `distill.ts` holds every Session A stage in one long file. The design-review prompt still treats a program pipeline as a HIGH violation. Those leftovers would send the next agent back to the old architecture.

## Rejected: switch UI compose to POST /ingest

`POST /events` is the mechanical one-line write, including attachments. `POST /ingest` rejects attachment embeds. Mixing those paths in the compose box would make photo posts fail or need a second protocol. Ingest stays CLI and `POST /ingest`.

## Rejected: ship 0.14.0 inside this version

Ship still waits for the user. This version only closes leftover surface after the writer flip.

## Rejected: delete `clearEndedOpenChain`

The existing open-weeks test still covers the helper. Distill production code must not call it. Deleting the helper is not required to close the architecture.
