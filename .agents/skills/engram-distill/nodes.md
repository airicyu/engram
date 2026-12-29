# Node rewrite

Return JSON only:

```json
{ "nodes": [{ "id": "fict-a", "markdown": "# …\n" }], "delete": [] }
```

Both arrays may be empty. `markdown` is the full node file and must contain a `#` heading. The same id must not appear in both `nodes` and `delete`.

The program already created a skeleton for every this-batch `node-create` id. Do not delete a this-batch `node-create` id.

Rewrite Standing facts and Current situation as whole sections for a node this reply writes. Current situation is one present picture. Standing facts are still-true bullets. Change Identity or Relation only when identity or relation changed. Do not open a second file for a known id, alias, or H1.

The program deletes an eligible empty node after this reply. The `delete` array may stay empty.

The program keeps an existing integer `activity_score` and ignores any score in the reply. Do not merge two nodes by name similarity.
