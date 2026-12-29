---
name: engram-node
description: Merge or delete a node the user named. The bun CLI is the writer. Do not merge two nodes by name similarity.
---

# Node merge or delete

The bun pipeline is the writer:

```bash
bun run node -- merge --from ID --into ID
bun run node -- delete --id ID
```

The user must name the ids. Merge pastes `merge.md` and both node files into a no-tool model call, writes the main file, rewrites wikilinks, then deletes the from-directory. Delete only rewrites links and removes the directory.

No HTTP and no UI. Running `pi` at the repo root is not a vault writer.
