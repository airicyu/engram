# 0.16.0 — Program finishes the remaining mechanical day steps

← [GUIDELINES](../GUIDELINES.md) · previous: [0.15.0](../0.15.0/INDEX.md) (`in progress`) · [changelog](../../../changelog.md) · [version](../../../version.md) · HOW: [docs/how.md](./docs/how.md) · WHY: [docs/reasoning.md](./docs/reasoning.md)

**Status:** `in progress`

> **Product sentence:** After 0.15.0 the program writes the vault, but a day write still asks the model to rewrite `node-create` tokens and to copy attachment embeds. Mechanical scripts still live under skill folders, and the worker entry is still named `runSkillJob`. This version moves those remaining deterministic steps into the program. Prompt markdown stays under `.agents/skills/`. UI compose stays `POST /events`.

> **Decisions still open before start: none.**

0.14.0 and 0.15.0 are still `in progress` because the user has not said ship. This version is opened because remaining deterministic work still sits in the model reply or in skill folders. That is a soft-rule exception the user already authorized by asking to continue until the target architecture is done.

## Document map

| File | Role |
|------|------|
| [INDEX.md](./INDEX.md) | WHAT |
| [docs/how.md](./docs/how.md) | Rewrite rules, script moves, leftover names |
| [docs/reasoning.md](./docs/reasoning.md) | Why these steps leave the model |
| [HANDOFF.md](./HANDOFF.md) | Implementation handoff |

## Compared with 0.15.0

| Behavior | 0.15.0 | 0.16.0 |
|----------|--------|--------|
| Day `node-create` tokens | Model rewrites them to wikilinks | Program rewrites every legal create token after a pool, clarify, or future-sight day write |
| Day attachment embeds | Model copies the exact embed | Program appends any missing legal embed from that day's events |
| Mechanical scripts | Live under `.agents/skills/` | Live under `server/` or `scripts/` |
| Worker entry | `runSkillJob` | `runPipelineJob` |
| Distill UI title | zh-Hant still says 沉澱入夢 | zh-Hant says 沉澱 |

## Decided

| # | Topic | Decision |
|---|--------|----------|
| 1 | Create-token rewrite | After the model returns day markdown for a pool day write or a clarify day write, and after a future-sight write creates or appends a day file, the program rewrites every legal `[@label](node-create:{id})` token in that day file to `[[nodes/{id}/{id}|label]]`. An empty label uses the id. An illegal id is left unchanged. `day.md` no longer asks the model to rewrite those tokens or to keep them out of the day file. The model may leave a create token from the pasted events in the diary draft. The program rewrites every legal token, so the same section may contain more than one identical wikilink. `day.md` still tells the model that a wikilink it writes itself uses `[[nodes/{id}/{id}|label]]` on the first mention in a `##` section. |
| 2 | Attachment embeds | After a pool day write, the program collects legal attachment paths from the events assigned to that day, forms each exact `![[_attachments/uploads/{day}/{file}]]` embed, and appends any missing embed as its own paragraph. Duplicate embeds from several events are appended once. An event assigned to two day ids contributes its embeds to both day files. The program does not invent a path. `day.md` still forbids inventing a path and claiming to see pixels. It no longer asks the model to copy the embed. Clarify day writes have no pool events, so this step does not run there. |
| 3 | Disk check | Session A disk check fails if any day file written this run still contains `node-create:` after the rewrite, including an illegal token the rewrite left in place, or if a pool-day file is missing a legal embed from an event assigned to that day. Future-sight-only and rollup-only runs skip the embed check. The check does not grade prose. |
| 4 | Script moves | Move `.agents/skills/engram-distill/scripts/open-chain.ts` to `server/chain/open-chain.ts`. Move `.agents/skills/engram-node/scripts/rewrite-links.ts` to `server/nodes/rewrite-links.ts`. Move `.agents/skills/engram-reset/scripts/reset-store.ts` to `scripts/reset-store.ts`. Update every import, including `server/worker/open-weeks.test.ts` and `server/test/node-rewrite.test.ts`, `package.json` `reset`, the reset skill command, and the moved `open-chain.ts` CLI comment. Delete the old script files. Behavior of those scripts stays the same. |
| 5 | Names | Rename `runSkillJob` to `runPipelineJob` in `server/worker/run.ts` and `server/index.ts`. If current program files or this version's contract files still say `runSkillJob`, change those names too. Historical roadmap prose stays. `web/i18n.js` zh-Hant `events.tab_consolidate` and `distill.title` become 「沉澱」. English stays Consolidate. |
| 6 | Contracts | Update `docs/data-spec.md` so the program rewrites every legal create token and appends missing day embeds, and so the first-mention rule does not apply to those program rewrites. Update `AGENTS.md` so reset is the reset script. Add one sentence to `docs/architecture/orchestration.md` that day writes rewrite create tokens and append missing embeds. Prompt markdown stays under `.agents/skills/`. Do not change vault paths. Do not ship 0.14.0, 0.15.0, or 0.16.0. |
| 7 | Tests | `bun test` stays green. A pipeline test writes a pool event with a create token and a legal embed, uses a fake runner that returns day markdown without rewriting either, and asserts the written day file has the wikilink, the embed, and no `node-create:` token. A clarify test asserts a clarify day reply that still contains a legal create token is written as the matching wikilink with no `node-create:`. A future-sight test asserts that a day file written or appended by future-sight, whose sentence or existing body still contains a legal create token, is written as the matching wikilink with no `node-create:`. A disk-check test fails the job when a this-run day file still contains `node-create:` after rewrite, or when a pool-day file is missing a legal embed from that day's events. `server/test/shell-ui.test.ts` asserts the zh-Hant distill tab and title say 沉澱 and no longer requires 沉澱入夢. `server/test/attachments-skill.test.ts` still requires `day.md` to forbid inventing a path and claiming to see pixels, and no longer requires `day.md` to contain an embed example or a `node-create` rewrite sentence. Existing tests that import the moved scripts use the new paths. Tests use temp stores or repo fixtures. They do not read a live vault. |

## Out of scope

- Shipping, commit, tag, or push
- Moving prompt markdown out of `.agents/skills/`
- Switching UI compose to `POST /ingest`
- A TypeScript diary-style grader
- Changing 0.14.0 stage order, reply shapes, or vault paths
- Dream staging, approve, or a prose linter

## Acceptance

- [ ] A pool day write whose fake model reply still contains a legal create token writes the matching wikilink and no `node-create:` token.
- [ ] A clarify day write whose fake model reply still contains a legal create token writes the matching wikilink and no `node-create:` token.
- [ ] A future-sight day write whose sentence or existing body still contains a legal create token writes the matching wikilink and no `node-create:` token.
- [ ] A pool day write whose fake model reply omits a legal event embed still writes that embed.
- [ ] Disk check fails when a this-run day file still contains `node-create:` after rewrite, or when a pool-day file is missing a legal embed from that day's events.
- [ ] `open-chain.ts`, `rewrite-links.ts`, and `reset-store.ts` live at the paths in decision 4. The old skill script paths are gone. `bun run reset` still points at the reset script.
- [ ] `runPipelineJob` is the worker entry. `runSkillJob` is gone. zh-Hant distill tab and title say 沉澱.
- [ ] `docs/data-spec.md` says the program rewrites create tokens and appends missing day embeds. `AGENTS.md` names the reset script.
- [ ] `bun test` passes. Tests do not read a live vault.

## Tracks

| Order | Work |
|-------|------|
| 1 | Program rewrite of create tokens and missing embeds, plus disk-check rules. `bun test`. |
| 2 | Move scripts, rename `runSkillJob`, update distill copy, contracts, and tests. Browser-check `#/events` distill tab. |

## Anchor files

`server/pipeline/distill-day.ts`, `server/pipeline/distill-clarify.ts`, `server/pipeline/distill-future.ts`, `server/pipeline/distill.ts`, `server/pipeline/check.ts`, `server/nodes/mentions.ts`, `server/chain/open-chain.ts`, `server/nodes/rewrite-links.ts`, `scripts/reset-store.ts`, `server/worker/run.ts`, `server/index.ts`, `web/i18n.js`, `.agents/skills/engram-distill/day.md`, `docs/data-spec.md`, `docs/architecture/orchestration.md`, `AGENTS.md`, `package.json`, `server/pipeline/pipeline.test.ts`, `server/test/shell-ui.test.ts`, `server/test/attachments-skill.test.ts`
