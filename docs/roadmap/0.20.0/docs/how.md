# 0.20.0 HOW

What to build is [INDEX](../INDEX.md). This file is the shape of the code.

## Ask open-week prepend

In `runAsk`, after the model reply is trimmed and found non-empty:

1. Compute the current ISO week id from local today, the same way ask already loads that week file.
2. Read that week file. If it is missing, or `fileIsOpen` is false, return the model text unchanged.
3. Choose the sentence from `memory_language` as INDEX decision 1 writes it.
4. If the model text already contains that exact sentence, return the model text unchanged.
5. Otherwise return the sentence, then a blank line, then the model text.

The several-hit path returns before the model call and does not run this prepend. `prompt.md` drops the open-week instruction. `server/test/clarify-skill.test.ts` drops the assertions that the ask prompt contains `open: true` and `in progress through today`.

## Empty-node delete

In `rewriteNodes`, keep the current write loop and the current explicit `delete` loop. After those loops, list node ids that:

- are in `opts.nodeIdsAtStart`
- are not in `opts.nodeCreateIds`
- are in `opts.nodesWritten`
- still have a node file
- have empty `sectionBody(..., "Standing facts")` and empty `sectionBody(..., "Current situation")`

Delete each of those ids with the existing rewrite-links delete. `nodes.md` drops the sentence that tells the model when to put an id in `delete`. The reply may still send `delete: []`.

## Identity collision

After `rewriteNodes` returns, and after `rewriteThisRunChainFiles`, and before archive, `runDistillSessionA` loads `listNodeIndex`. Build each live node's identity keys:

- the id, marked as an id key
- the first H1 from `firstNodeHeading`, trimmed, when length is at least 2, marked as a name key, stored lowercased
- each alias, trimmed, when length is at least 2, marked as a name key, stored lowercased

A collision is two different node ids that share an id key, or two different node ids that share a name key. An id key does not collide with a name key. Fail the job when such a pair exists and at least one of the two ids is in `nodesWritten` or in the this-batch `node-create` id list. Throw an error that names both ids. Do not merge. Skip this check on future-sight-only and rollup-only runs.

Clarify absorb that writes a node adds that id to `nodesWritten`, so a colliding absorb write is caught by the same check after the node stage.

## Tests

Add cases next to the existing pipeline tests, using `mkdtemp`. Distill cases seed a pool line so the node stage runs. Cover an open current week with a fake ask reply that omits the sentence, a closed or missing week that leaves the fake reply unchanged, an existing node rewritten to empty sections with `delete: []`, a pool `raw` with `[@Fictional](node-create:fict-new)` whose fake nodes reply writes `fict-new` with empty sections, a new node whose H1 equals an existing H1, and a new node whose H1 `fictional` equals an existing alias `Fictional` while that existing node's H1 is `Other fictional`.
