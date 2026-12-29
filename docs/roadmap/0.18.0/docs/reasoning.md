# 0.18.0 WHY

What to build is [INDEX](../INDEX.md). This file records why, and what was rejected.

## Why first-mention links still sat in the model reply

0.16.0 moved create-token rewrite and missing embeds into the program because those edits are string rules. The remaining day prompt still asks the model to write `[[nodes/{id}/{id}|label]]` the first time a `##` section names a known node. The program already has the node index: id, aliases, and H1. A missed link leaves a spoken name where the graph and later reads expect a path.

Rollup files follow the same chain rule. Asking the model again on week, month, and year writes repeats the same miss.

## Why the pass runs after node writes

Day writes currently happen before skeletons. A this-batch create is not yet a node file at day-write time. Create-token rewrite already covers the token form. Spoken names of that new node can be linked after the skeleton exists, in one pass over every chain file written this run.

## Rejected: rewrite at each chain write only

A rewrite at day-write time would miss a node created later in the same job, including a clarify node write and a this-batch skeleton. One pass after node writes sees the finished index.

## Rejected: fail the job when a first mention is not a wikilink

A disk check can catch a missing link. The write would still depend on the model to insert a path the program can compute. The program writes the link and keeps the job successful. The disk check then confirms the pass ran.

## Rejected: link every later mention

The data-spec rule is first mention in that `##` section. Later spoken names stay. The program follows that rule.

## Rejected: invent links from partial names

This version matches unique id, H1, and alias strings already on the node index. It does not guess a node from a shorter spoken fragment.

## Rejected: ship earlier versions inside this one

Ship still waits for the user.
