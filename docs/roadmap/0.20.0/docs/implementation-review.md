# Implementation review — 0.20.0 Program finishes remaining mechanical ask and node checks

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 1 輪初審**
- 角色：實作審查（不改程式）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。產品硬契約以現行 [`AGENTS.md`](../../../../AGENTS.md) 為準。上一版 [`../../0.19.0/INDEX.md`](../../0.19.0/INDEX.md) 仍 `in progress`。
- 現行程式抽樣：`server/pipeline/ask.ts`、`server/pipeline/distill-nodes.ts`、`server/pipeline/distill.ts`、`server/pipeline/distill-clarify.ts`、`server/pipeline/files.ts`、`server/pipeline/reply.ts`（`fileIsOpen`）、`server/pipeline/check.ts`、`server/nodes/rewrite-links.ts`、`server/pipeline/ask-nodes.test.ts`、`server/test/clarify-skill.test.ts`、`server/worker/run.ts`、`scripts/ask.ts`、`.agents/skills/engram-ask/prompt.md`、`.agents/skills/engram-distill/nodes.md`、`docs/data-spec.md`、`docs/api.md`、`docs/architecture/orchestration.md`、`AGENTS.md`
- **總評：** 實作對上 INDEX 已定案與驗收主路徑。程式在 ask 非空回覆之後，當週檔 `fileIsOpen` 時前置固定句；distill 在 nodes 回覆與既有 `delete` 之後刪合格空殼；chain 第一次提及之後、archive 之前，本輪寫過或本批 create 的 live node 若與另一份共用精確身分字串則 job 失敗。無未關閉 HIGH。無應修 MEDIUM。L1–L8 非阻擋。不受限環境 `bun test` 全綠（166 pass／0 fail）。狀態維持 `in progress`，尚未出貨。驗收框仍未勾，待使用者說 ship。

## Findings（第 1 輪）

本輪為初審。關閉＝已對上 INDEX／HOW；仍開＝實作與已定案分叉；非阻擋＝記錄即可。只認 working tree 與本輪測試，不認 chat。未讀 `/Users/eric/workspace/engram-data`。未對真人 `ENGRAM_STORE_DIR` 跑 reset。

### HIGH

無。

硬契約抽樣：程式寫 vault；`server/agent/pi.ts` 與 `server/agent/grok.ts` 仍 `tools: []`；無 dream staging／approve／report UI；無 setup wizard；無 TypeScript 日記文體評分器。`web/app.js` 記入仍 `api("/events")`。Prompt markdown 仍在 `.agents/skills/`。本版沒有改 vault 路徑，也沒有把 compose 改成 `POST /ingest`。`docs/api.md` 無本版新句，對上 INDEX 第 4 條 Do not change `docs/api.md`。`AGENTS.md` 無本版開週句、空殼刪除、身分碰撞句，對上第 4 條 Do not change `AGENTS.md`。`version.md` 仍是 `0.13.0`。開週句、空段 trim、身分字串比對是模型回覆之後的機械檢查。程式不判斷事實值不值得開 node，也不做同義詞偵測，也不因碰撞合併兩份 node。

對上已定案的主路徑：

- `runAsk` 多名 node 命中時依 `memory_language` 回 id 列表、不呼叫模型，也不 prepend。否則讀當週 week（若存在）並貼進 prompt。模型回覆 trim 後空則丟 `empty ask reply`。非空之後呼叫 `prependOpenWeekNotice`：週檔缺或 `fileIsOpen` 為假則原樣回傳；否則依 `memory_language` 選句，回覆已含該精確句則不重複，否則回傳該句、空白行、再接模型正文。`zh-Hant` 句為 `本週週記是本週至今的短稿，不是已收成的週記。` `zh-Hans` 與其他語言句與第 1 條相同。當週 id 用 `dayToWeekId(today)`。`POST /ask` 經 `server/worker/run.ts`、CLI 經 `scripts/ask.ts`，都走 `runAsk`。
- `fileIsOpen` 認開頭 `---\n` fence 內一行 `open: true`。第 1 條與 HOW 用這個函數。
- `.agents/skills/engram-ask/prompt.md` 不再寫 open flag，也不再寫 in progress through today。`clarify-skill.test.ts` 斷言這兩句都不在 prompt。
- `rewriteNodes` 先依回覆寫 node 並把 id 加入 `nodesWritten`，再套用顯式 `delete`：須在 `nodeIdsAtStart`、不得為本批 `nodeCreateIds`、檔須在、Standing facts 與 Current situation 的 `sectionBody` 皆空，否則丟 `cannot delete node`。通過則 `rewriteNodeLinks` delete。其後對 `nodesWritten` 中 job 開始已存在、非本批 create、主檔仍在、兩段皆空的 id 走同一 delete。本批 `node-create` 即使 nodes 回覆把兩段寫空也不自動刪。本輪沒寫的 node 即使兩段已空也不動。`absorbClarify` 在 `kind === "node"` 時把 id 加入 `nodesWritten`，空殼條件含 absorb 寫入。
- `.agents/skills/engram-distill/nodes.md` 不再請模型把空 node 列入 `delete`。仍寫 The program deletes an eligible empty node after this reply。`delete` 可為空。仍寫 Do not open a second file for a known id, alias, or H1。第 3 條沒要求刪這句。
- `runDistillSessionA` 在 node 階段（含空殼刪除）之後先 `rewriteThisRunChainFiles`，再 `assertNoThisRunNodeCollision`，再 archive。`futureSightOnly` 與 `rollupOnly` 跳過 skeleton、`rewriteNodes` 與碰撞檢查。碰撞用 `listNodeIndex`：id 精確；`firstNodeHeading` trim 後長度至少 2 則小寫當 name key；alias trim 後長度至少 2 則小寫當 name key。id key 與 name key 分表。兩份不同 id 共用同一 key，且至少一份在 `nodesWritten` 或本批 `nodeCreateIds`，則丟 `node identity collision` 並帶上那些 id。不合併。HOW 用 `firstNodeHeading`，沒有用 `listNodeIndex.title` 在無 H1 時後備成 id。
- `docs/data-spec.md` ask 段寫週檔有 `open: true` 時程式加上一句，多名命中路徑不加。刪除／空殼段寫程式在 nodes 回覆之後刪合格空殼、`delete` 可為空、本輪身分碰撞則 job 失敗、id 只對 id、H1／alias 只對 H1／alias。`docs/architecture/orchestration.md` 有 Ask prepends…、Distill deletes an eligible empty node…、Distill fails the job when a this-run node shares an exact identity string… 三句。Other pipelines 的 ask 列也寫 prepend。

`server/pipeline/ask-nodes.test.ts` 用 `mkdtemp`、虛構 `fict-a`／`fict-b`／`fict-new`／`Fictional`／`Other fictional`。六則行為測對上 INDEX 第 5 條 fixture：開週 prepend、缺週檔與未開週檔、既有 node 寫空且 `delete: []`、pool `raw` 含 `[@Fictional](node-create:fict-new)` 且假回覆寫入該 id、新 node H1 等於既有 H1、既有 H1 `Other fictional` 加 alias `Fictional` 對新 H1 `fictional`。distill 測都種 pool 列。

### MEDIUM

無。

### LOW

| ID | 狀態 | 依據 |
|----|------|------|
| L1 | **非阻擋** | 第 1 條：模型非空回覆之後程式讀當週檔。現行 `runAsk` 在呼叫模型前已讀該檔並貼進 prompt，prepend 重用同一份內容。單執行緒 ask 期間週檔不變，結果與回覆後再讀相同。不擋第 5 條開週測。 |
| L2 | **非阻擋** | `docs/data-spec.md` ask 段寫「程式在模型回答前加上一句」。第 1 條是回覆之後 prepend。驗收只要求 data-spec 寫程式 prepend 開週句。現行句已寫程式加上。不擋主路徑。 |
| L3 | **非阻擋** | `docs/architecture/orchestration.md` 的 Session A 流程仍寫 nodes call 之後直接 archive，未列 chain 第一次提及與碰撞檢查。第 4 條只要求各加一句點名三項檢查。那三句已在 Why 表。驗收只要求點名。不擋主路徑。 |
| L4 | **非阻擋** | 第 5 條與驗收只鎖 `zh-Hant` 開週句。程式已實作 `zh-Hans` 與其他語言句。測未覆蓋後兩種。不擋已定案主路徑。 |
| L5 | **非阻擋** | 第 1 條：回覆已含該精確句則不 prepend。驗收只鎖假回覆未提該週時以該句開頭。現行測未再鎖「已含則不重複」。程式用 `text.includes(sentence)`。不擋主路徑。 |
| L6 | **非阻擋** | 第 5 條第二則 `node-create` 測的 `fict-new` 在 job 開始時尚不存在。自動刪另要求 existed at job start，即使漏做 create 排除，該測仍會留下檔。程式同時檢查 `nodeCreateIds`。INDEX 第 5 條 fixture 本身未種 job 開始已存在的 create id。不擋驗收句。 |
| L7 | **非阻擋** | 多名命中路徑不 prepend。既有 `pipeline.test.ts` 多名命中測未種開週檔。程式在讀週檔之前就返回。非目標寫這條不 prepend。不擋驗收。 |
| L8 | **非阻擋** | 第 3 條：本輪沒寫的兩份 live node 若早已共用身分字串，不使 job 失敗。第 5 條碰撞測都寫入新 id。現行 `failCollision` 要求至少一份在 written 集合。測未另鎖「兩份都沒寫則不失敗」。不擋第 5 條失敗主路徑。 |

## 驗收對照

| INDEX 驗收句 | 通過／失敗 | 證據（測／檔） |
|--------------|------------|----------------|
| An ask whose current week file has `open: true`, and whose fake reply does not mention that week, returns text that starts with `本週週記是本週至今的短稿，不是已收成的週記。` when `memory_language` is `zh-Hant`. | 通過 | `ask-nodes.test.ts`：`ask prepends the open-week sentence when the current week file is open`。種子當地今日 ISO 週檔 `open: true`，假回覆 `fictional answer`，斷言以該句開頭且含假回覆。`tempStore` 寫 `memory_language: zh-Hant`。 |
| An ask whose current week file is absent or not open returns the fake reply unchanged. | 通過 | `ask leaves the fake reply unchanged when the current week is missing or not open`。同一測先缺當週檔，再寫無 `open: true` 的當週檔，兩次都斷言回傳 `fictional answer`。 |
| A distill whose fake nodes reply empties an existing node's Standing facts and Current situation, and whose `delete` array is empty, removes that node directory. | 通過 | `distill deletes an existing node rewritten to empty sections even when delete is empty`。種既有 `fict-a` 與 pool 列；假回覆寫空兩段且 `delete: []`；斷言主檔讀取失敗。`rewriteNodeLinks` delete 會 `rm` 整個 node 目錄。 |
| A pool event with `node-create:fict-new`, whose fake nodes reply writes `fict-new` with empty Standing facts and Current situation, still has that node file after distill. | 通過 | `distill keeps a this-batch node-create whose fake reply leaves sections empty`。pool `raw` 含 `[@Fictional](node-create:fict-new)`，假回覆寫入該 id 且兩段空，斷言主檔仍在且含 `# Fictional`。 |
| A distill whose fake nodes reply writes a new node whose H1 equals an existing node's H1 fails the job. A distill that seeds an existing node whose H1 is `Other fictional` and whose alias is `Fictional`, and whose fake nodes reply writes a new node with H1 `fictional`, also fails the job. | 通過 | `distill fails when a new node H1 equals an existing node H1`；`distill fails when a new node H1 equals an existing alias differing only by case`。第二則既有主檔為 alias `Fictional` 與 `# Other fictional`。兩則都 `rejects.toThrow(/node identity collision/)`。 |
| `docs/data-spec.md` says the program prepends the open-week ask sentence, deletes an eligible empty node, and fails a this-run node identity collision. `docs/architecture/orchestration.md` names those three program checks. The ask prompt no longer asks the model to mention `open: true`. `nodes.md` no longer asks the model to list an empty node in `delete`. | 通過 | `docs/data-spec.md` ask 段與刪除／空殼段。`docs/architecture/orchestration.md` Why 表三句。`prompt.md` 無 `open: true`。`clarify-skill.test.ts`：`ask prompt leaves the open week marker to the program`。`nodes.md` 無列空殼句；`ask-nodes.test.ts`：`nodes.md leaves empty-node delete to the program`。 |
| `bun test` passes. Tests do not read a live vault. | 通過 | 不受限環境 166 pass／0 fail。`ask-nodes.test.ts` 用 `mkdtemp`。本輪未讀真人庫。 |

INDEX 驗收框仍未勾。依 Cutting a version，勾選與 `shipped` 等使用者說 ship。

## 測試結果

指令：倉庫根 `bun test`。PATH 含 bun。未 reset 真人 store。

| 環境 | 結果 |
|------|------|
| 沙箱 | 161 pass／5 fail。`server/git/store-git.test.ts` 出現 `Operation not permitted`（`git init` hooks）。與本版三項機械檢查無關。`ask-nodes.test.ts` 七則在沙箱已過。 |
| 不受限權限重跑 | **166 pass／0 fail**，665 expect()，40 files。全綠。 |

`server/pipeline/ask-nodes.test.ts` 7 則皆過。

## 修復追蹤

| ID | 級 | 狀態 | 說明 |
|----|----|------|------|
| L1 | LOW | 仍開（非阻擋） | prepend 重用呼叫模型前已讀的當週檔 |
| L2 | LOW | 仍開（非阻擋） | data-spec「在模型回答前加上一句」 |
| L3 | LOW | 仍開（非阻擋） | orchestration Session A 流程未列 chain pass 與碰撞 |
| L4 | LOW | 仍開（非阻擋） | 測未鎖 `zh-Hans` 與其他語言句 |
| L5 | LOW | 仍開（非阻擋） | 測未鎖回覆已含該句則不 prepend |
| L6 | LOW | 仍開（非阻擋） | `node-create` 保留測未種 job 開始已存在的 create id |
| L7 | LOW | 仍開（非阻擋） | 多名命中測未種開週檔 |
| L8 | LOW | 仍開（非阻擋） | 測未鎖兩份都沒寫的既有碰撞不失敗 |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 初審 | 2026-12-22 | 實作對上 INDEX。無 HIGH。無應修 MEDIUM。L1–L8 非阻擋。不受限 `bun test` 全綠（166 pass／0 fail）。狀態維持 `in progress`。 |
