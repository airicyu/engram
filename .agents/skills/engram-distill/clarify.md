# Clarify absorb

Return JSON only.

The program pasted one pending clarify file. Decide whether the answer or aside can be written as a fact.

- `absorb`: write only the facts that were actually answered. Do not invent the unanswered part. A partial answer is still absorb.
- `dismiss`: the file has no usable fact, is an explicit refusal, or is not a fact. Do not invent chain or node prose.

Absorb shape:

```json
{
  "decision": "absorb",
  "writes": [
    { "kind": "day", "id": "2026-03-21", "markdown": "## …\n" },
    { "kind": "node", "id": "fict-a", "markdown": "# …\n" }
  ]
}
```

`writes` may be empty. Day `markdown` is the full day file. The first non-empty line after optional YAML frontmatter must be a `##` heading. Node `markdown` is the full node file and must contain a `#` heading.

Dismiss shape:

```json
{ "decision": "dismiss", "dismissed_because": "short reason" }
```

`dismissed_because` trim must be non-empty. A dismiss reply must not include `writes`.

Do not write `clarify/asking/`. Do not mention pool archive.
