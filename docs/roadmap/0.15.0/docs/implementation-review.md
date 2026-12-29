# Implementation review — 0.15.0 Close the program-writer surface

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 1 輪**
- 角色：實作審查（不改程式）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；[`how.md`](./how.md)；[`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。產品硬契約以現行 [`AGENTS.md`](../../../../AGENTS.md) 與 [`../../0.14.0/INDEX.md`](../../0.14.0/INDEX.md) 為準。
- **總評：** 0.15.0 收口已落地。Ask／future-sight／search 文案改成程式寫入者；`#/events` 仍 `POST /events`；Session A 拆到 `distill.ts` 與五個 sibling 檔，各檔低於 400 code 行；審查 prompt 與停止條件允許程式管線。不受限環境 `bun test` 全綠（133 pass／0 fail）。無未關閉 HIGH。無應修 MEDIUM。狀態維持 `in progress`，尚未出貨。

## Findings

本輪為初審。關閉＝已對上 INDEX／HOW；非阻擋＝記錄即可。

### HIGH

無。

硬契約抽樣：程式寫 vault；Pi／Grok 呼叫不帶工具；無 dream staging／approve／report UI；無 setup wizard；無 TypeScript 日記文體評分器。本版沒有把 compose 改成 `POST /ingest`，也沒有改 vault 路徑。

### MEDIUM

無。

### LOW

| ID | 狀態 | 依據 |
|----|------|------|
| L1 | **非阻擋** | `#/events` 送出鈕的 `data-action` 仍叫 `ingest`，實際 `POST /events`。INDEX 第 1 條只要求仍走 `POST /events`。與設計審查 L6 同一事實。 |
| L2 | **非阻擋** | `events.tab_consolidate` 與 `distill.title` 的 zh-Hant 仍寫「沉澱入夢」。`distill.lead` 已寫沒有 dream report。本版已定案沒把這兩個標籤列入收口。與設計審查 L7 同一事實。 |
| L3 | **非阻擋** | `server/pipeline/pipeline.test.ts` 為 395 code 行、總行 417。原則檔只要求審是否拆，不自動排程。本版沒有為拆檔把該測推過 400。與設計審查 L8 同一事實。 |

## 驗收對照

| INDEX 驗收句 | 結果 | 證據 |
|--------------|------|------|
| Ask lead 兩種語系寫出程式可附上一份被點名的 node 檔；不說 skill 跳過 node 檔 | 通過 | `web/i18n.js` 兩句與 HOW Copy 全文相同。`#/seek` 提問 lead 以 `scene-lead` 顯示。瀏覽器在暫存 demo 庫上看到 zh-Hant 與 en 兩句。`shell-ui.test.ts` 斷言新句要點，並斷言舊句「不讀節點檔」「not node files」「ask skill」已消失。 |
| Future-sight lead 兩種語系寫出此頁列出錨點、不改寫它們 | 通過 | `memory.future_lead` 兩句與 INDEX 第 3 條、HOW Copy 全文相同。`web/app.js` 以 `sr-only` 放入 DOM。`#/memory/future` 的 DOM 文字兩種語系都對上。契約測斷言新句，並斷言舊句「進入此頁會把過期項寫回待沉澱」已消失。 |
| Search lead 兩種語系不點名 Pi，且仍寫讀檔、不派模型工作 | 通過 | `seek.search_lead` 兩句與 HOW Copy 全文相同。`#/seek` 搜尋 lead 兩種語系都看得到。契約測斷言「即時讀檔，不派模型工作」與 `read files only, no model job`，並斷言「不派 Pi」「no Pi job」已消失。 |
| `#/events` 仍 `POST /events` | 通過 | `web/app.js` compose 送出仍 `api("/events")`。`web/app.js` 沒有 `/ingest`。對暫存 demo 庫 `POST /events` 回 200。畫面仍有發帖鈕。 |
| `distill.ts` 編排 Session A；五個階段在第 5 條點名的 sibling 檔；各檔最多 400 code 行 | 通過 | `runDistillSessionA` 留在 `server/pipeline/distill.ts`。Clarify、day、future-sight、rollup、nodes 分別在 `distill-clarify.ts`、`distill-day.ts`、`distill-future.ts`、`distill-rollup.ts`、`distill-nodes.ts`。五檔都有英文責任標頭。code 行：`distill.ts` 193、clarify 106、day 35、future 96、rollup 119、nodes 112。`mentionsNode` 留在 `files.ts`。`datesInText` 跟 clarify；`poolDayIds` 跟 day；`collectNodeCreates` 跟 nodes。沒有新開 `utils/`。 |
| Distill 正式路徑呼叫 `endedOpenChain`，不呼叫 `clearEndedOpenChain` | 通過 | `distill.ts` 只匯入並呼叫 `endedOpenChain`。`clearEndedOpenChain` 只留在 `open-chain.ts` 與 `open-weeks.test.ts`。 |
| 審查 prompt 與 `SKILL.md` 停止條件允許 program pipeline，仍禁止模型寫 vault、dream／approve、prose grader | 通過 | `prompts.md` 硬契約段寫程式寫 vault、模型回正文且無 vault 工具、無 dream staging／approve／report UI、無 setup wizard、程式管線允許、TypeScript 日記文體評分器不允許。HIGH 例示改為模型寫 vault、搬 approve、TypeScript 日記文體評分器。`SKILL.md` 停止條件改為主路徑必須讓模型寫 vault，或搬入 dream report／approve。 |
| `.env.example` runner 註解點名 distill、ask、ingest；orchestration 列出 `distill.ts` 與五個 sibling 檔 | 通過 | `.env.example` 寫 `Runner for server distill, ask, and ingest`。`docs/architecture/orchestration.md` 的 Anchors 與 Stage order 列都寫出 `distill.ts` 與五個 sibling 檔。 |
| `bun test` 通過；測試不讀活 vault | 通過 | 見下節。pipeline／CLI／ingest 測試用 `mkdtemp`。`store.test.ts` 的 demo pool 讀倉庫內 `demo-engram-data`。本審查未讀 `/Users/eric/workspace/engram-data`。 |

已定案抽樣：UI compose 仍機械寫 pending。Ask 文案寫程式選檔，點名時最多附一份 node。Future-sight 頁只讀，過期項由 distill 改寫。Session A 順序仍是 clarify、pool day、future-sight、週月年、nodes、archive、disk check。`server/worker/run.ts` 仍在 Session A 之後、且開始時有 pool 或 clarify 才跑 clarify-generate。`version.md` 仍是 `0.13.0`。未 commit、未 tag。INDEX 驗收框仍未勾，出貨仍等使用者說 ship。

## 測試結果

指令：倉庫根 `bun test`。PATH 含 bun。未 reset 真人 `ENGRAM_STORE_DIR`。未把真人記憶正文寫進本報告。未讀 `/Users/eric/workspace/engram-data` 的 vault 正文。瀏覽器核對用 `/tmp/engram-015-browser` 這份 demo 複本，埠 `8798`。

- 沙箱：133 則中 5 則失敗，皆在 `server/git/store-git.test.ts`（臨時目錄 `git init` 寫 `.git/hooks/` 出現 `Operation not permitted`）。與 0.15.0 收口無關。
- 不受限權限重跑：**133 pass，0 fail**（35 檔，602 expect）。含 `server/pipeline/*.test.ts`、`scripts/cli.test.ts`、`server/test/shell-ui.test.ts` 的 ask／future-sight／search lead 契約測、`server/agent/agent.test.ts`、`server/git/store-git.test.ts`。

## 修復追蹤

| ID | 級 | 狀態 | 關閉位置 |
|----|----|------|----------|
| L1 | L | 非阻擋 | — |
| L2 | L | 非阻擋 | — |
| L3 | L | 非阻擋 | — |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 第 1 輪 | 2026-12-22 | 無未關閉 HIGH。無應修 MEDIUM。L1–L3 非阻擋。不受限環境 `bun test` 133 pass／0 fail。狀態維持 `in progress`。 |
