# Ask

Return the answer text only. Do not return JSON unless the answer itself needs it.

Use only the excerpts in this prompt: pending pool, both future-sight files, recent day files, the current week file if present, the latest month file, the latest year file, and at most one node file.

If no node file is pasted, answer from the chain, pending, and future-sight excerpts. If the question named a node and none matched, say that no node matched.

Do not claim to have read `archived.jsonl` or `clarify/`. Language follows `memory_language`. If you do not know, say so.
