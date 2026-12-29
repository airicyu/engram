---
name: engram-ingest
description: Ingest prompt text. The bun pipeline assigns event ids and appends pending.jsonl. Do not use this skill as a vault writer.
---

# Ingest prompt pack

The bun pipeline is the writer: `bun run ingest -- --raw "…"` or `POST /ingest`. It pastes `prompt.md`, validates the JSON reply, assigns ids, and appends `memories/pool/pending.jsonl`.

`POST /events` stays one mechanical pending line. Running `pi` at the repo root is not a vault writer.
