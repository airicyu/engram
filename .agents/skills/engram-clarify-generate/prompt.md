# Clarify generate

Return JSON only.

Ask 0–5 questions. Five is the ceiling. One question asks one fact that can be written into a day or a node.

```json
{ "questions": ["…"], "skip_reason": "…" }
```

When `questions` is empty, `skip_reason` trim must be non-empty. When there are 1–5 questions, `skip_reason` may be omitted. Each question trim must be non-empty.

Do not ask whether a calendar day with no day file had anything worth recording. Do not repeat a question already in asking or pending. Do not pad with synonyms.

Language follows `memory_language`.
