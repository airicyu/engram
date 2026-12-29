# 0.15.0 HOW

What to build is [INDEX](../INDEX.md). This file is the shape of the code.

## Distill split

Keep `runDistillSessionA` in `server/pipeline/distill.ts`. Move stage functions without changing 0.14.0 behavior:

| File | Moves |
|------|--------|
| `distill-clarify.ts` | Snapshot clarify absorb/dismiss and history write |
| `distill-day.ts` | Pool day write |
| `distill-future.ts` | Expired future-sight rewrite and day sentence write |
| `distill-rollup.ts` | Week, month, year writes and source listing |
| `distill-nodes.ts` | `node-create` skeletons and the nodes JSON call |

Shared snapshot, archive, disk check, and early-exit stay in `distill.ts`. Helpers already in `files.ts`, `gate.ts`, `check.ts`, `prompt.ts`, and `reply.ts` stay there.

A function used by only one stage moves with that stage. A function used by two or more stages stays in `distill.ts` or in the existing `files.ts` / `gate.ts`. Do not add a `utils/` folder. `datesInText` moves with clarify if only clarify uses it. `mentionsNode` is used by both clarify absorb and node rewrite, so it stays in `distill.ts` or in `files.ts` / `gate.ts`. `collectNodeCreates` and node-only mention helpers move with nodes if only nodes uses them. `poolDayIds` moves with day writes if only that stage uses it.

Count code lines only. If a moved file is still over 400, split that stage again. Do not change reply shapes.

## Copy

`web/i18n.js`:

- `seek.ask_lead` zh-Hant: 「口語提問。程式讀記憶鏈、待沉澱與未來視；問題點名某個節點時才附上那一份主檔。送出後鎖定至回答完成。」
- `seek.ask_lead` en: "Ask in plain language. The program reads chain, pending, and future-sight, and includes one node file only when the question names that node. UI locks until the job finishes."
- `memory.future_lead` zh-Hant: 「此頁列出近端與長期錨點，不改寫它們。過期項由 distill 改寫。」
- `memory.future_lead` en: "This page lists upcoming and long-term anchors and does not rewrite them. Distill rewrites expired items."
- `seek.search_lead` zh-Hant: 「關鍵字搜尋記憶鏈、節點與待沉澱；即時讀檔，不派模型工作。」
- `seek.search_lead` en: "Keyword search over chain, nodes, and pending—read files only, no model job."

`#/events` compose still calls `POST /events`.

## Leftover helper

`server/pipeline/distill.ts` imports `endedOpenChain` only. It does not import `clearEndedOpenChain`.

## Review prompt

In `.agents/skills/roadmap-version/prompts.md`, replace both the design-review hard-contract paragraph and the HIGH example sentence that currently treats writing distill as a server pipeline as a violation. Use the INDEX decision 7 sentences.

In `.agents/skills/roadmap-version/SKILL.md`, change the stop rule that currently says memory writing must not become a server engine. The new stop rule is: stop if the model writes the vault, or if dream report / approve is brought in.

## Tests

Add assertions to `server/test/shell-ui.test.ts` for both locales of the new ask lead, future-sight lead, and search lead. Assert the new key phrases and assert the old skill / pending-write / Pi phrases are gone. For search lead, assert both locales still say search is a file read with no model job, not only that the Pi name is gone. Keep existing pipeline tests.

## Browser

After the copy change, open `#/seek` and confirm the visible ask lead. For `#/memory` future-sight, the lead is `sr-only`; check the i18n string and the DOM text, and do not require making that lead a visible paragraph. Compose on `#/events` still succeeds through `POST /events`.
