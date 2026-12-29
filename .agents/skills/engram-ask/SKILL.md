---
name: engram-ask
description: Ask prompt text. The bun pipeline selects files and calls the model with no tools. Do not use this skill as a vault reader that opens files itself.
---

# Ask prompt pack

The bun pipeline is the reader: `bun run ask -- --q "…"` or `POST /ask`. It pastes `prompt.md` plus the selected excerpts. The model returns the answer text.

Ask does not read `archived.jsonl` or `clarify/`. Running `pi` at the repo root is not the ask path.
