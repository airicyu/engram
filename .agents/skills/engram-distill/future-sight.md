# Future-sight rewrite

Return JSON only. One expired item is pasted in this prompt.

Missing `kind` is already resolved by the program: `dated` or `intent`.

`dated` outcomes:

```json
{ "outcome": "happened", "day": "2026-03-21", "sentence": "…" }
{ "outcome": "reschedule", "anchor_end": "2026-04-01", "sentence": "…" }
{ "outcome": "drop", "sentence": "…" }
```

`intent` outcomes:

```json
{ "outcome": "renew", "anchor_end": "2026-04-01", "sentence": "…" }
{ "outcome": "drop", "sentence": "…" }
```

`sentence` trim must be non-empty. `happened` needs a valid `YYYY-MM-DD` `day`. `reschedule` and `renew` need `anchor_end` on or after local today.

No evidence means do not choose `happened`. Do not mark an `intent` item as done or failed.

Phone numbers, rooms, and addresses stay in the item. Do not copy them into node Standing facts unless a user event already wrote the same words.

Do not add `## Closed`.
