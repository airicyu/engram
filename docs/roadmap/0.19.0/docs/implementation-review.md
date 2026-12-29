# Implementation review — 0.19.0 Program drops duplicate clarify questions

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 1 輪初審**
- 角色：實作審查（不改程式）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。產品硬契約以現行 [`AGENTS.md`](../../../../AGENTS.md) 為準。上一版 [`../../0.18.0/INDEX.md`](../../0.18.0/INDEX.md) 仍 `in progress`。
- 現行程式抽樣：`server/pipeline/clarify-generate.ts`、`server/pipeline/clarify-dedupe.test.ts`、`server/worker/run.ts`、`server/index.ts`、`server/pipeline/files.ts`（`listMarkdownIds`）、`server/vault/memories.ts`（`parseFrontmatter`、`submitClarifyAnswer`）、`server/pipeline/pipeline.test.ts`、`server/worker/clarify-quota.test.ts`、`.agents/skills/engram-clarify-generate/prompt.md`、`docs/data-spec.md`、`docs/api.md`、`docs/architecture/orchestration.md`、`AGENTS.md`、`web/app.js`
- **總評：** 實作對上 INDEX 已定案與驗收主路徑。程式在解析、0–5 上限與非空檢查之後，以 trim 後字串相等丟棄 asking／pending 已有題與同一回覆較後重複題；全數丟棄時 job 成功並寫程式 skip reason。無未關閉 HIGH。無應修 MEDIUM。L1–L6 非阻擋。不受限環境 `bun test` 全綠（159 pass／0 fail）。狀態維持 `in progress`，尚未出貨。驗收框仍未勾，待使用者說 ship。

## Findings（第 1 輪）

本輪為初審。關閉＝已對上 INDEX／HOW；仍開＝實作與已定案分叉；非阻擋＝記錄即可。只認 working tree 與本輪測試，不認 chat。未讀 `/Users/eric/workspace/engram-data`。未對真人 `ENGRAM_STORE_DIR` 跑 reset。

### HIGH

無。

硬契約抽樣：程式寫 vault；`server/agent/pi.ts` 與 `server/agent/grok.ts` 仍 `tools: []`；無 dream staging／approve／report UI；無 setup wizard；無 TypeScript 日記文體評分器。`web/app.js` 記入仍 `api("/events")`。Prompt markdown 仍在 `.agents/skills/`。本版沒有改 vault 路徑，也沒有把 compose 改成 `POST /ingest`。`docs/api.md` 無本版新路由。`version.md` 仍是 `0.13.0`。`AGENTS.md` 未寫本版去重句，對上 INDEX 第 4 條 Do not change `AGENTS.md`。去重是模型回覆之後的字串比對。程式不判斷事實值不值得問，也不做同義詞偵測。

對上已定案的主路徑：

- `runClarifyGenerate` 先解析 JSON。非字串或 trim 空則失敗。超過 5 題在去重前失敗。0 題且模型 `skip_reason` trim 空則失敗；0 題且有 skip 則沿用模型原因。1–5 題才呼叫去重。
- 既有題幹讀 `clarify/asking/*.md` 與 `clarify/pending/*.md`。asking 取可選 YAML frontmatter 之後的整段正文再 trim。pending 同樣取 frontmatter 之後正文；若有一行 `## Answer`（現行 `/^## Answer\s*$/m`）則只留該行之前再 trim。history 不讀。本輪實測無 frontmatter 的 asking 正文仍可取出；asking 正文若含 `## Answer` 仍整段當題幹。
- 比對是 trim 後字串相等。asking 或 pending 已有則丟。同一回覆保留先出現的 trim，較後相同則丟。本輪實測 `  Fictional gap?  ` 對上既有 `Fictional gap?`；大小寫不同的 `fictional gap?` 與同義句 `Is there a fictional gap?` 不丟。
- 去重後剩 1–5 題則照舊寫 asking 檔。回覆 1–5 題且全丟則不寫新檔，回傳 `{ text, skipReason }` 皆為 `duplicate questions already asking or pending`。`runDistillOrchestrated` 把 `skipReason` 複製成 `clarifySkipReason`。`server/index.ts` 成功時寫入 `output.clarify_skip_reason`。本輪另跑暫存庫 pool 列加既有 asking：orchestrated distill 得到該 `clarifySkipReason`，asking 仍只有種子那一份。
- 本輪實測：回覆 6 題且其中一題已在 asking，仍丟 `max is 5`，種子 asking 不被改寫。空回覆無 skip 仍失敗。空回覆有模型 skip 時，即使 asking 已有題，仍用模型原因。只存在 history 的同文題會寫成新 asking。pending 無 `## Answer` 的 aside 形正文，回覆同文則丟棄。
- `.agents/skills/engram-clarify-generate/prompt.md` 仍保留 Do not repeat a question already in asking or pending。第 4 條允許。
- `docs/data-spec.md` asking 列寫程式丟棄 trim 後完全相同的回覆題，以及全數丟棄時的程式 skip reason。`docs/api.md` 寫程式丟棄完全重複回覆題，以及 1–5 題去重後為 0 時的 `clarify_skip_reason`。`docs/architecture/orchestration.md` 有 clarify-generate drops exact duplicate questions，Session B 寫 1–5 題去重後為 0 時用程式 skip reason、不要求模型 `skip_reason`。

`server/pipeline/clarify-dedupe.test.ts` 四則直接呼叫 `runClarifyGenerate`，暫存庫，虛構 `Fictional gap?`／`New fictional gap?`。對上 INDEX 第 5 條四則 fixture。pending `## Answer` 檔在呼叫當下仍位於 `clarify/pending/`。

### MEDIUM

無。

### LOW

| ID | 狀態 | 依據 |
|----|------|------|
| L1 | **非阻擋** | INDEX 第 5 條第三則與驗收寫 `clarify_skip_reason`。直接呼叫 `runClarifyGenerate` 時斷言的是 `skipReason`。HOW Write or skip 已寫 orchestrator 複製。本輪 orchestrated 抽樣得到同一程式句。不擋第 5 條允許的直接呼叫入口。 |
| L2 | **非阻擋** | INDEX 第 1 條寫 `## Answer` heading。HOW 寫一行恰好 `## Answer`。現行 pending 截斷用 `/^## Answer\s*$/m`，行尾空白仍算該標題。submit 寫入恰好 `## Answer`。驗收 fixture 用恰好該行。 |
| L3 | **非阻擋** | 第 2 條比對是 exact trimmed string equality。大小寫不同、內部空白不同，不會丟。本輪實測大小寫不同會另寫 asking。不擋已定案。 |
| L4 | **非阻擋** | aside 落在 `clarify/pending/`，正文是人寫的 raw，沒有 `## Answer`。第 1 條把 pending 正文當題幹。本輪實測 aside 形正文 `Fictional gap?` 會讓同文回覆被丟。少見。不擋第 5 條 fixture。 |
| L5 | **非阻擋** | 第 2 條：0–5 上限仍套在去重前的回覆。既有 `pipeline.test.ts` 用六則互異題鎖上限。本輪另測六題且含 asking 重複，仍失敗。去重測本身未再鎖這條。 |
| L6 | **非阻擋** | 第 5 條第一則只要求只寫新題。現行測斷言新題存在，且含舊題、不含新題的 asking 檔仍為 1。本輪另數 asking 檔為 2。不擋驗收句。 |

## 驗收對照

| INDEX 驗收句 | 通過／失敗 | 證據（測／檔） |
|--------------|------------|----------------|
| A fake reply that repeats an existing asking question and also returns a new question writes only the new asking file. | 通過 | `clarify-dedupe.test.ts`：`clarify-generate drops an asking duplicate and keeps a new question`。本輪另數 asking 檔為 2，且新題只寫一份。 |
| A fake reply that returns the same new question twice writes one asking file. | 通過 | `clarify-generate writes one asking file when the reply repeats a new question`。 |
| A fake reply whose questions are all exact duplicates of asking or pending writes no new asking file and sets `clarify_skip_reason` to `duplicate questions already asking or pending`. | 通過 | `clarify-generate skips when every returned question is an asking duplicate` 斷言 `skipReason` 與 asking 仍為種子 1 份。pending 全重複見下一列，該則亦斷言同一 `skipReason`。本輪 orchestrated 抽樣得到 `clarifySkipReason` 同一句。 |
| A pending file whose body is the question, then `## Answer`, then an answer, still counts as that question: a fake reply that returns only that question writes no new asking file. | 通過 | `clarify-generate treats a pending question before ## Answer as the existing question`。fixture 正文為 `Fictional gap?`、`## Answer`、`Yes.`，檔在 `clarify/pending/`。 |
| `docs/data-spec.md` and `docs/api.md` say the program drops exact duplicate clarify questions. `docs/architecture/orchestration.md` says clarify-generate drops exact duplicate questions, and that a reply of 1–5 questions reduced to zero by that drop uses the program skip reason and does not require a model `skip_reason`. | 通過 | `docs/data-spec.md` asking 列。`docs/api.md` distill 成功輸出段。`docs/architecture/orchestration.md` 開篇句與 Session B 行。第 4 條要求的 data-spec／api 程式 skip reason 亦已寫入。 |
| `bun test` passes. Tests do not read a live vault. | 通過 | 不受限環境 159 pass／0 fail。`clarify-dedupe.test.ts` 用 `mkdtemp`。本輪未讀真人庫。 |

INDEX 驗收框仍未勾。依 Cutting a version，勾選與 `shipped` 等使用者說 ship。

## 測試結果

指令：倉庫根 `bun test`。PATH 含 bun。未 reset 真人 store。

| 環境 | 結果 |
|------|------|
| 沙箱 | 154 pass／5 fail。`server/git/store-git.test.ts` 出現 `Operation not permitted`（`git init` hooks）。與本版去重無關。 |
| 不受限權限重跑 | **159 pass／0 fail**，655 expect()，39 files。全綠。 |

`server/pipeline/clarify-dedupe.test.ts` 4 則皆過。

## 修復追蹤

| ID | 級 | 狀態 | 說明 |
|----|----|------|------|
| L1 | LOW | 仍開（非阻擋） | 直接呼叫斷言 `skipReason`；HTTP 欄位名是 `clarify_skip_reason` |
| L2 | LOW | 仍開（非阻擋） | `## Answer` 行尾空白仍截斷 |
| L3 | LOW | 仍開（非阻擋） | 大小寫與內部空白不去重 |
| L4 | LOW | 仍開（非阻擋） | aside 正文當 pending 題幹 |
| L5 | LOW | 仍開（非阻擋） | 去重測未再鎖「上限在去重前」 |
| L6 | LOW | 仍開（非阻擋） | 第一則測未斷言 asking 檔總數為 2 |

本輪無 HIGH、無 MEDIUM，故無待修項。

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 初審 | 2026-12-22 | 對上 INDEX。無未關閉 HIGH。無應修 MEDIUM。L1–L6 非阻擋。不受限 `bun test` 全綠（159／0）。不可出貨：使用者尚未說 ship；INDEX 維持 `in progress`。 |
