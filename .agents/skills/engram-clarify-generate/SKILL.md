---
name: engram-clarify-generate
description: Clarify-generate prompt text. The bun distill pipeline writes asking files after Session A. Do not use this skill as a vault writer.
---

# Clarify-generate prompt pack

The bun pipeline is the writer. After a successful Session A that started with pool or clarify work, the program pastes `prompt.md` into a separate no-tool model call and writes 0–5 asking files.

Do not run this as a standalone vault writer. Running `pi` at the repo root is not a vault writer.
