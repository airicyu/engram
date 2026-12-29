# Implementation review — 0.16.0 Program finishes the remaining mechanical day steps

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 2 輪**
- 角色：實作審查（不改程式）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。產品硬契約以現行 [`AGENTS.md`](../../../../AGENTS.md) 為準。上一版 [`../../0.15.0/INDEX.md`](../../0.15.0/INDEX.md) 仍 `in progress`。
- **總評：** 第 1 輪 M1 已關。`rewriteCreateMentions` 在 `idRaw.trim() !== idRaw` 時留原 token；本輪獨立實測前後空白與 tab 前綴的 create id 都沒有被改寫。pool／clarify／future-sight 的 day 寫入、缺漏 embed、磁碟檢查、腳本搬移、`runPipelineJob`、zh-Hant「沉澱」仍對得上 INDEX。不受限環境 `bun test` 全綠（139 pass／0 fail）。無未關閉 HIGH。無應修 MEDIUM。L1–L3 維持非阻擋。狀態維持 `in progress`，尚未出貨。

## Findings（第 1 輪，保留題旨）

本輪為初審。關閉＝已對上 INDEX／HOW；仍開＝實作與已定案分叉；非阻擋＝記錄即可。

### HIGH

無。

硬契約抽樣：程式寫 vault；Pi／Grok 呼叫 `tools: []`；無 dream staging／approve／report UI；無 setup wizard；磁碟檢查只看 `node-create:` 字串與 embed 是否在檔內，不評日記文體。本版沒有把 compose 改成 `POST /ingest`，也沒有改 vault 路徑。`web/app.js` 記入仍 `api("/events")`。

### MEDIUM

#### M1 — `rewriteCreateMentions` 把 id 前後空白 trim 成合法 id — **仍開**

INDEX 第 1 條：程式把每一個**合法** `[@label](node-create:{id})` 改成 `[[nodes/{id}/{id}|label]]`；**非法 id 留原 token**。HOW Create-token rewrite 同一句。第 3 條：改寫後仍含 `node-create:`（含非法 token）則磁碟檢查失敗。[`docs/data-spec.md`](../../../../docs/data-spec.md) 寫 id 禁空白。

`parseCreateMentions` 與 `validateCreateMentionsInRaw` 在 `idRaw.trim() !== idRaw` 時把該 token 當非法。`sanitizeMentionId` 先 `trim()`，所以 `" fict-new"` 會變成 `"fict-new"`。`rewriteCreateMentions` 只呼叫 `sanitizeMentionId(idRaw)`，沒有要求原文 id 與 trim 後相同。

實測：`Met [@Fictional](node-create: fict-new).` 被改成 `Met [[nodes/fict-new/fict-new|Fictional]].`。同一字串的 `parseCreateMentions` 回空陣列。中間有空白的 `bad id` 仍留下，磁碟檢查失敗測試因此能過。前後空白這條非法 token 會被改寫吃掉，磁碟檢查看不到 `node-create:`。骨架收集走 `parseCreateMentions`，不會為該 id 建檔，day 檔卻可能出現對應 wikilink。

主路徑事件經 `POST /events` 驗證，合法 token 不受影響。這仍是第 1 條與第 3 條對「非法 id」的分叉。

建議：`rewriteCreateMentions` 與 parser 同一合法性：`idRaw.trim() !== idRaw` 或 `sanitizeMentionId` 失敗則留原 token。補一則單元測：前後空白的 create token 改寫後仍含 `node-create:`。

### LOW

| ID | 狀態 | 依據 |
|----|------|------|
| L1 | **非阻擋** | INDEX 第 7 條與驗收寫 future-sight 的 day「句子或既有正文」仍含合法 create token。`day-rewrite.test.ts` 只把 token 放在 drop 句子。`writeFutureSightSentence` 對整份 `next`（既有正文加新句）呼叫 `rewriteCreateMentions`，既有正文走同一改寫。HOW Tests 寫句子或既有正文擇一即可。 |
| L2 | **非阻擋** | INDEX 錨點列 `server/pipeline/pipeline.test.ts`。第 7 條要求的 pipeline／clarify／future-sight／disk-check 測在新建的 `server/pipeline/day-rewrite.test.ts`，用 `mkdtemp` 與假 runner。`pipeline.test.ts` 仍保留 node-create 骨架測。 |
| L3 | **非阻擋** | INDEX 第 1 條：空 label 用 id。`rewriteCreateMentions` 以 `label.trim() \|\| id` 做到。`mentions.test.ts` 只測有 label 的合法 token 與 `bad id`。 |

## Findings（第 2 輪）

關閉＝已對上 INDEX／HOW；仍開＝實作與已定案分叉；非阻擋＝記錄即可。不重編舊 ID。

### HIGH

本輪無新 HIGH。第 1 輪無 HIGH。

硬契約抽樣仍成立：程式寫 vault；Pi／Grok 呼叫 `tools: []`；無 dream staging／approve／report UI；磁碟檢查不評日記文體。`web/app.js` 記入仍 `api("/events")`。Prompt markdown 仍在 `.agents/skills/`。

### MEDIUM

#### M1 — `rewriteCreateMentions` 把 id 前後空白 trim 成合法 id — **關閉**

第 2 輪獨立核對，不採信實作自述。

`server/nodes/mentions.ts` 的 `rewriteCreateMentions` 先判斷 `idRaw.trim() !== idRaw`，成立則回傳原 token，再呼叫 `sanitizeMentionId`。這與 `parseCreateMentions`、`validateCreateMentionsInRaw` 同一合法性。

本輪在倉庫根用 bun 直接呼叫現行模組，虛構字串結果如下：

- `Met [@Fictional](node-create:fict-new).` 改成對應 wikilink，且不含 `node-create:`。
- `Met [@Fictional](node-create: fict-new).` 留原 token；`parseCreateMentions` 回空陣列。
- `Met [@Fictional](node-create:fict-new ).` 留原 token。
- 前後都有空白、以及 id 前有 tab，都留原 token。
- 同一段裡合法 token 與前空白 token 並存時，只改寫合法那一個，非法 token 仍含 `node-create:`。
- `sanitizeMentionId(" fict-new")` 仍回 `"fict-new"`，但改寫函式已不再走這條 trim。

`mentions.test.ts` 斷言前空白與後空白兩則改寫後仍是原句。`bun test` 該則通過。非法 padded token 若留在本輪 day 檔，磁碟檢查仍會因 `node-create:` 失敗。關閉。

本輪無新 MEDIUM。無應修 MEDIUM。

### LOW

| ID | 狀態 | 依據 |
|----|------|------|
| L1 | **非阻擋** | 本輪 `writeFutureSightSentence` 仍改寫整份 `next`。`day-rewrite.test.ts` 仍只把 token 放在 drop 句子。HOW Tests 仍寫擇一即可。 |
| L2 | **非阻擋** | 第 7 條要求的測仍在 `server/pipeline/day-rewrite.test.ts`。`pipeline.test.ts` 仍保留 node-create 骨架測。 |
| L3 | **非阻擋** | 本輪獨立呼叫：`Met [@](node-create:fict-new).` 與空白 label 都改成 `[[nodes/fict-new/fict-new\|fict-new]]`。`mentions.test.ts` 仍無空 label 專測。 |

本輪無新 LOW。

## 驗收對照

| INDEX 驗收句 | 結果 | 證據 |
|--------------|------|------|
| 假模型回覆仍含合法 create token 的 pool day write，寫出對應 wikilink 且無 `node-create:` | 通過 | `writePoolDay` 在 `parseChainMarkdown` 之後呼叫 `rewriteCreateMentions`。`day-rewrite.test.ts` 假 runner 回 `Met [@Fictional](node-create:fict-new).`，斷言 day 含 `[[nodes/fict-new/fict-new\|Fictional]]` 且無 `node-create:`。 |
| 假模型回覆仍含合法 create token 的 clarify day write，寫出對應 wikilink 且無 `node-create:` | 通過 | `absorbClarify` 在 `kind === "day"` 時 `rewriteCreateMentions(parseChainMarkdown(markdown))`。clarify 測寫入仍含合法 token 的 day markdown，斷言 wikilink 且無 `node-create:`。node 寫入不呼叫改寫。 |
| future-sight 寫入的 day，句子或既有正文仍含合法 create token 時，寫出對應 wikilink 且無 `node-create:` | 通過（L1） | `writeFutureSightSentence` 寫檔前改寫整份 day。future-sight 測的 drop 句子含 `[@Fictional](node-create:fict-new)`，斷言當日 day 檔有對應 wikilink 且無 `node-create:`。 |
| 假模型回覆省略合法 event embed 的 pool day write，仍寫出該 embed | 通過 | `appendMissingDayEmbeds` 用 `extractAttachEmbeds` 收 path，組成 `![[{path}]]`，缺則以 `\n{embed}\n` 追加並去重。pool 測的假 day 回覆不含 embed，事件 `raw` 含 `![[_attachments/uploads/2026-03-21/photo.jpg]]`，斷言寫出的 day 含該 embed。clarify day 不跑這步。 |
| 本輪 day 仍含 `node-create:`，或 pool-day 缺該日事件的合法 embed，磁碟檢查失敗 | 通過 | `runDiskCheck` 掃 `daysWritten` 的 `node-create:`；`checkPoolEmbeds` 在本輪有 pool 或 clarify 時，對本批 pool 事件派到的 day 查合法 embed。future-sight-only／rollup-only 時 `startedWithPoolOrClarify` 為假，跳過 embed 檢查，仍掃本輪寫過的 day。非法 token 測用 `[@x](node-create:bad id)`；缺 embed 測用 `beforeCheck` 覆寫 pool-day 檔。M1 關閉後，前後空白的非法 token 也會留在 day 檔，磁碟檢查看得到。 |
| 三支腳本在第 4 條路徑；舊 skill 路徑消失；`bun run reset` 仍指向 reset 腳本 | 通過 | `server/chain/open-chain.ts`、`server/nodes/rewrite-links.ts`、`scripts/reset-store.ts` 存在。三個 skill 資料夾下已無 `scripts/`。`package.json` `reset` 為 `bun run scripts/reset-store.ts --yes`。reset skill 指令同一路徑。`open-chain.ts` 標頭註解為 `bun run server/chain/open-chain.ts`。相對 HEAD，三支腳本除 import、CLI 註解、新檔標頭外行為相同。`open-weeks.test.ts` 與 `node-rewrite.test.ts` 已改新路徑。 |
| worker 入口為 `runPipelineJob`；`runSkillJob` 消失；zh-Hant 分頁與標題為「沉澱」 | 通過 | `server/worker/run.ts` 匯出 `runPipelineJob`；`server/index.ts` 呼叫它。`server/`、`web/`、`scripts/`、`package.json`、`AGENTS.md` 無 `runSkillJob`。`web/i18n.js` zh-Hant `events.tab_consolidate` 與 `distill.title` 為「沉澱」；en 仍為 Consolidate。`shell-ui.test.ts` 斷言這兩句，並斷言沒有「沉澱入夢」。本輪瀏覽器在 `127.0.0.1:8798`、暫存庫 `/tmp/engram-016-browser` 上，`#/events` 沉澱分頁與標題 zh-Hant 為「沉澱」、en 為 Consolidate。 |
| `docs/data-spec.md` 寫程式改寫 create token 並補 day embed；`AGENTS.md` 點名 reset 腳本 | 通過 | data-spec distill 段寫 pool day 之後補缺漏 embed，以及 pool／clarify／future-sight day write 之後改寫合法 create token、非法 id 留原 token。chain 節寫程式改寫不受第一次提及約束。`AGENTS.md` engram-reset 列寫 `Runs the reset script`。`docs/architecture/orchestration.md` 有一句 day writes rewrite create tokens and append missing embeds。 |
| `bun test` 通過；測試不讀活 vault | 通過 | 見下節。pipeline／day-rewrite／CLI 測用 `mkdtemp`。`store.test.ts` 讀倉庫內 `demo-engram-data`。本審查未讀 `/Users/eric/workspace/engram-data`。 |

已定案抽樣：`day.md` 不再要求模型改寫 create token、不再要求抄 embed、不再禁止把 token 留在草稿；仍禁發明 path、禁聲稱看見像素、禁寫 HTTP attachment URL；仍寫模型自己寫的 wikilink 在 `##` 節第一次提及用完整路徑。Prompt markdown 仍在 `.agents/skills/`。`version.md` 仍是 `0.13.0`。未 commit、未 tag。INDEX 驗收框仍未勾，出貨仍等使用者說 ship。0.14.0 與 0.15.0 仍 `in progress`。

## 測試結果

指令：倉庫根 `bun test`。PATH 含 bun。未 reset 真人 `ENGRAM_STORE_DIR`。未把真人記憶正文寫進本報告。未讀 `/Users/eric/workspace/engram-data` 的 vault 正文。瀏覽器核對用已在跑的 `ENGRAM_STORE_DIR=/tmp/engram-016-browser`、埠 `8798`。

- 沙箱：139 則中 5 則失敗，皆在 `server/git/store-git.test.ts`（臨時目錄 `git init` 寫 `.git/hooks/` 出現 `Operation not permitted`）。與 0.16.0 收口無關。
- 不受限權限重跑：**139 pass，0 fail**（36 檔，615 expect）。含 `server/pipeline/day-rewrite.test.ts` 五則、`server/nodes/mentions.test.ts` 的 padded-id 改寫斷言、`server/pipeline/pipeline.test.ts`、`server/test/shell-ui.test.ts`、`server/test/attachments-skill.test.ts`、`server/worker/open-weeks.test.ts`、`server/test/node-rewrite.test.ts`、`server/git/store-git.test.ts`。

## 修復追蹤

| ID | 級 | 狀態 | 關閉位置 |
|----|----|------|----------|
| M1 | M | 關閉 | `rewriteCreateMentions` 在 `idRaw.trim() !== idRaw` 時留原 token；`mentions.test.ts` 補前後空白測；第 2 輪獨立實測通過 |
| L1 | L | 非阻擋 | — |
| L2 | L | 非阻擋 | — |
| L3 | L | 非阻擋 | — |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 第 1 輪 | 2026-12-22 | 無未關閉 HIGH。應修 MEDIUM：M1。L1–L3 非阻擋。不受限環境 `bun test` 139 pass／0 fail。狀態維持 `in progress`。 |
| 第 2 輪 | 2026-12-22 | M1 關閉。無未關閉 HIGH。無應修 MEDIUM。L1–L3 維持非阻擋。不受限環境 `bun test` 139 pass／0 fail。狀態維持 `in progress`。 |
