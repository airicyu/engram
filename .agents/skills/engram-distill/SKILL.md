---
name: engram-distill
description: Distill prompt text for the Engram bun pipeline. The program writes the vault. Do not use this skill as a vault writer.
---

# Distill prompt pack

The bun pipeline is the writer: `bun run distill` or `POST /distill`. This directory holds prompt markdown the program pastes into no-tool model calls.

| File | Step |
|------|------|
| `clarify.md` | Absorb or dismiss one pending clarify file |
| `assign.md` | Assign each pool event to the day or days the content belongs to |
| `day.md` | Full markdown for one day |
| `rollup.md` | Full markdown for one week, month, or year |
| `chain-prose.md` | Chain prose rules |
| `nodes.md` | Node rewrite JSON |
| `future-sight.md` | One expired future-sight item |

The program snapshots the batch, asks the model to assign pool events to days, writes those day files, runs the chain gate from the days written this run, archives the pool, and runs the disk check. Session B is `engram-clarify-generate`. Do not write `clarify/asking/` from these prompts.

Running `pi` at the repo root is not a vault writer.
