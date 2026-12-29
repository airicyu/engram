# Ingest

Return JSON only.

Split the user input into one or more events. Split only when the input clearly contains more than one event.

```json
{
  "events": [
    { "raw": "…", "note": "…", "ts": "2026-03-21T10:00:00+08:00" }
  ]
}
```

`events` must contain at least one item. Each `raw` trim must be non-empty and should keep the user's wording. `note` is optional. `ts` is optional; omit it to use the program default. A present `ts` must be RFC3339.

Do not invent attachment paths. Do not put a legal `![[_attachments/uploads/…]]` embed in `raw`. Do not assign event ids. The program assigns ids and appends the pool.
