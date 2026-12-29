# Server layout

Bun HTTP entry: [`index.ts`](./index.ts) (`bun run dev`). CLI scripts live in `scripts/`.

```
server/
  index.ts              # routes + static web
  config/
    paths.ts            # ENGRAM_STORE_DIR, port, vault path helpers
  vault/
    memories.ts         # pool, chain, nodes, clarify, attachments, search, graph
    index.ts            # public vault API
  pipeline/             # distill, ask, ingest, node writer
  chain/
    time.ts             # ISO week ids, YYYY-Www-MMDD
  nodes/
    id.ts               # node id validation
    score.ts            # activity_score frontmatter
    mentions.ts         # node-create tokens
  future-sight/
    index.ts            # upcoming / longTerm zones
  jobs/
    index.ts            # job JSON under {store}/jobs
  worker/
    run.ts              # job entry into pipelines
  agent/
    pi.ts               # no-tool Pi runner
    grok.ts             # no-tool Grok runner
    until-format.ts     # resend format errors until the reply parses
    debug.ts            # optional ENGRAM_DEBUG JSONL conversation log
  git/
    store-git.ts        # local-only store commits
  markdown/
    embeds.ts           # wikilink normalize (import, vault)
  test/                 # integration + contract tests
```

The program writes the vault. The model returns markdown or JSON. Prompt text lives under `.agents/skills/`.
