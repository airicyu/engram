# Day assign

Return JSON only:

```json
{ "events": [{ "id": "evt_20260321_aaaaaa", "days": ["2026-03-20"] }] }
```

Assign every pasted pool event to the calendar day or days the content belongs to. Perceive that day from the event text. `ts` is when the user sent the event, not necessarily when it happened.

Backfill is normal. The user may name the true day in any wording, including a leading `YYYY-MM-DD`, a leading day and month, a festival name, or a date later in the sentence.

When the event does not indicate another day, use the local calendar date of `ts` in the workspace timezone.

`events` must contain every pasted event id exactly once. Do not invent an id. `days` must contain at least one valid `YYYY-MM-DD`. Use more than one day only when that one event clearly belongs to more than one day.

Do not write day files. The program writes the paths.
