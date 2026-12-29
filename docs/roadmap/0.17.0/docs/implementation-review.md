# Implementation review — 0.17.0 Program keeps and writes node aliases

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 2 輪複審**
- 角色：實作審查（不改程式）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。產品硬契約以現行 [`AGENTS.md`](../../../../AGENTS.md) 為準。上一版 [`../../0.16.0/INDEX.md`](../../0.16.0/INDEX.md) 仍 `in progress`。
- **總評：** 上輪 M1 已關閉：含 `"` 的既有 alias 經 `writeNodeFile` 後，`parseAliases` 讀回原字串。L1 順序現與 INDEX 第 1 條一致，本輪關閉。驗收四句對得上。不受限環境 `bun test` 全綠（144 pass／0 fail）。無未關閉 HIGH，無應修 MEDIUM。L2–L3 非阻擋。狀態維持 `in progress`，尚未出貨。

## Findings（第 1 輪）

本輪為初審。關閉＝已對上 INDEX／HOW；仍開＝實作與已定案分叉；非阻擋＝記錄即可。

### HIGH

無。

硬契約抽樣：程式寫 vault；Pi／Grok 呼叫 `tools: []`；無 dream staging／approve／report UI；無 setup wizard；無 TypeScript 日記文體評分器。本版沒有把 compose 改成 `POST /ingest`，也沒有改 vault 路徑。`web/app.js` 記入仍 `api("/events")`。Prompt markdown 仍在 `.agents/skills/`。模型仍回完整 node markdown，沒有 vault 工具。別名聯集是磁碟字串、回覆 frontmatter、從檔 id、從檔 H1 的機械合併。

### MEDIUM

#### M1 — 含 `"` 的既有 alias 寫入後無法被 `parseAliases` 讀回原字串 — **仍開**

INDEX 第 1 條：每一次 `writeNodeFile` 保留該檔既有 alias 字串。HOW Alias union：若字串需要 YAML 引號，寫成現行 `parseAliases` 能讀回的區塊項。設計審查 L3 已把這句寫進 HOW。

`parseAliases` 讀區塊項時只做 trim，再剝一層頭尾 `"` 或 `'`，不解 JSON 跳脫。`yamlAliasItem` 在字串含 `"` 時用 `JSON.stringify`，寫出 `\"`。下一輪讀回的字串已不是磁碟上原來那一筆。

本輪在倉庫根用 bun 呼叫現行模組，暫存庫、虛構字串：

- 寫入前磁碟 aliases 為 `fict"quote`、`fict:colon`、`fict-plain`。`parseAliases` 讀到這三筆原字串。
- 假回覆無 YAML frontmatter。`writeNodeFile` 之後，`parseAliases` 讀到 `fict\"quote`、`fict:colon`、`fict-plain`。
- 寫出區塊項為 `"fict\"quote"`。含冒號與一般字串仍讀回原字串。
- 同一路徑的 inline 舊 aliases `[fict-inline, fict-two]` 與整數 `activity_score: 7` 仍保留。

驗收測資只用 `fict-alias`、`fict-new`、`fict-from`、`fict-into`、`fict-reply`，不含 `"`，所以 `bun test` 仍綠。主路徑一般別名不受影響。這仍是第 1 條「保留既有 alias 字串」與 HOW 讀回要求的分叉：下一次 node 寫入會把含 `"` 的舊名改成另一個字串，ask 比對 aliases 時對不到原名。

建議：引號寫法讓現行 `parseAliases` 讀回 trim 後的原字串。補一則單元測：舊檔 alias 含 `"`，無 frontmatter 假回覆寫入後，`parseAliases` 仍得到原字串。

### LOW

| ID | 狀態 | 依據 |
|----|------|------|
| L1 | **非阻擋** | INDEX 第 1 條：順序是舊 aliases 在前，回覆裡尚未出現的新 aliases 在後。HOW Alias union 寫聯集是 `parseAliases(markdown)` 加上傳入清單；`writeNodeFile` 把舊檔 `parseAliases(previous)` 當傳入清單。現行 `withAliases` 先收回覆 aliases，再收舊檔 aliases。本輪實測舊檔 `fict-old`、回覆 `fict-new`，寫出順序為 `fict-new`、`fict-old`。集合仍含兩筆。第 2 條寫合併寫出順序不作為驗收條件。驗收與第 4 條用「include」，不斷言順序。 |
| L2 | **非阻擋** | INDEX 第 2 條：不把 into-id 加成自己的 alias，除非該字串已在某一檔或回覆裡；從檔沒有第一個 H1 則不加 H1，也不把 id 後備 title 當成 H1。本輪實測：從檔只有 `## Identity`、沒有 `#` 標題時，寫出主檔 aliases 為 `fict-from`、`sideh`，沒有把 `sideh` 以外的後備 title 加進去。into-id 未先當 alias 時，合併結果不含 into-id。into-id 已在主檔 aliases 時，合併後仍保留。`aliases.test.ts` 未斷言這兩條。HOW Merge 已寫這兩條。 |
| L3 | **非阻擋** | INDEX 第 4 條允許 unit 或 pipeline 測 `writeNodeFile`。現行四則在 `server/pipeline/aliases.test.ts`，用 `mkdtemp`。clarify absorb、distill 骨架與改寫都呼叫同一 `writeNodeFile`，沒有另寫 distill／clarify 別名測。HOW Tests 允許 `writeNodeFile` 或 distill／clarify node-write 擇一。 |

## Findings（第 2 輪）

關閉＝已對上 INDEX／HOW；仍開＝實作與已定案分叉；非阻擋＝記錄即可。本輪獨立核對上輪 M1 修復，並重測 L1–L3。不重編舊號。無新開 ID。

### HIGH

無。上輪硬契約抽樣仍成立：`server/agent/pi.ts` 與 `server/agent/grok.ts` 仍 `tools: []`；`web/app.js` 記入仍 `api("/events")`；Prompt markdown 仍在 `.agents/skills/`。本版仍未改 vault 路徑，也沒有把 compose 改成 `POST /ingest`。

### MEDIUM

#### M1 — 含 `"` 的既有 alias 寫入後無法被 `parseAliases` 讀回原字串 — **關閉**

上輪建議已落地。`yamlAliasItem`：一般字串可不加引號；不含 `'` 時用單引號包住；含 `'` 時才 `JSON.stringify`。`parseAliases` 區塊項走 `readAliasItem`：雙引號項先 `JSON.parse`，失敗再剝一層頭尾引號。`aliases.test.ts` 新增一則：舊檔 alias `fict"quote`，無 frontmatter 假回覆寫入後，`parseAliases` 仍含原字串。

本輪在倉庫根用 bun 呼叫現行模組，暫存庫、虛構字串，不採信上輪修復追蹤裡「待複審」那一行：

- 寫入前磁碟 aliases 為 `fict"quote`、`fict:colon`、`fict-plain`、`fict'apos`、`fict"and'both`。`parseAliases` 讀到這五筆原字串。
- 假回覆無 YAML frontmatter。`writeNodeFile` 之後，寫出區塊項為 `'fict"quote'`、`'fict:colon'`、`fict-plain`、`"fict'apos"`、`"fict\"and'both"`。`parseAliases` 讀回上述五筆原字串。
- 同一檔再寫一次無 frontmatter 假回覆，五筆仍是原字串。
- 舊檔若已是上輪寫法 `"fict\"quote"`，現行 `parseAliases` 讀到 `fict"quote`；再經 `writeNodeFile` 後仍是 `fict"quote`。
- 含 `#`、`[`、`{` 的虛構字串，以及 trim 前帶空白的 ` fict-lead`，`withAliases` 後 `parseAliases` 讀回 trim 後原字串。
- 同一路徑的 inline 舊 aliases `[fict-inline, fict-two]` 與整數 `activity_score: 7` 仍保留；回覆分數 `99` 仍丟掉。

INDEX 第 1 條「保留該檔既有 alias 字串」與 HOW「寫成現行 `parseAliases` 能讀回的區塊項」已對上。

### LOW

| ID | 狀態 | 依據 |
|----|------|------|
| L1 | **關閉** | 現行 `withAliases` 聯集順序是 `[...extra, ...parseAliases(markdown)]`。`writeNodeFile` 把舊檔 `parseAliases(previous)` 當 `extra`。本輪實測舊檔 `fict-old`、回覆 `fict-new`，寫出順序為 `fict-old`、`fict-new`。與 INDEX 第 1 條「舊 aliases 在前，回覆裡尚未出現的新 aliases 在後」一致。 |
| L2 | **非阻擋** | 本輪重測仍對上 INDEX 第 2 條。從檔只有 `## Identity`、沒有 `#` 標題時，寫出主檔 aliases 為 `fict-into`、`fict-from`、`sideh`，沒有另加後備 title。into-id 未先當 alias 時，合併結果不含 `main`。into-id 已在主檔 aliases 時，合併後仍保留 `main`。`aliases.test.ts` 仍未斷言這兩條。驗收不斷言這兩條。 |
| L3 | **非阻擋** | 現行五則在 `server/pipeline/aliases.test.ts`，用 `mkdtemp`。clarify absorb、distill 骨架與改寫仍呼叫同一 `writeNodeFile`。HOW Tests 允許 `writeNodeFile` 或 distill／clarify node-write 擇一。 |

## 驗收對照

| INDEX 驗收句 | 結果 | 證據 |
|--------------|------|------|
| A node write whose fake reply has no YAML frontmatter and omits `aliases` keeps the aliases and integer `activity_score` already on that file. A node write whose fake reply adds a new alias keeps the old alias and the new alias. | 通過 | `writeNodeFile` 先 `withAliases(markdown, parseAliases(previous))`，再保留舊整數 `activity_score`、丟掉回覆分數。`aliases.test.ts` 第一則：舊檔 `activity_score: 41` 與 `fict-alias`，假回覆 `# Fictional` 無 frontmatter，寫出檔仍含該分數與 `fict-alias`。第二則（含 `"` 補測之後）：舊檔 `fict-alias`，假回覆 frontmatter 含 `fict-new`，寫出檔同時含兩筆。本輪獨立實測 trim、空字串丟棄、只差大小寫兩筆都留、空聯集不寫 `aliases` 鍵、無 frontmatter 且聯集非空時補 frontmatter。M1 已關閉。 |
| A merge whose fake reply includes a new alias writes a main file whose aliases include both files' previous aliases, that reply alias, the from-id, and the from-file H1. A merge whose fake reply has no YAML frontmatter still writes both files' previous aliases, the from-id, and the from-file H1. | 通過 | `runNodeMerge` 在 `parseNodeMarkdown` 之後把 into 舊 aliases、from 舊 aliases、from-id、非空 `firstNodeHeading(fromMd)` 交給 `withAliases`，再 `writeNodeFile`。`aliases.test.ts` 合併兩則：from-id `side`、H1 `Side Name`、`fict-from`、`fict-into`、回覆 `fict-reply`，寫出主檔 aliases 含這五筆；假回覆 `# Merged` 無 frontmatter 時仍含 `fict-from`、`fict-into`、`side`、`Side Name`。合併仍保留 into 檔整數分數、跑 rewrite-links、刪從檔目錄。見 L2。 |
| `merge.md` does not ask the model to edit `aliases`. `docs/data-spec.md` says the program keeps aliases on node writes and adds merge aliases. `docs/architecture/orchestration.md` says node writes keep aliases and merge adds the from-id and from H1. | 通過 | `.agents/skills/engram-node/merge.md` 無 `aliases` 字樣；仍要求折四段、仍寫程式保留 `activity_score`。`node-rewrite.test.ts` 斷言 `merge.md` 不含 `aliases`，仍要求 `nodes.md` 含 `alias`。`docs/data-spec.md` Nodes 寫 `writeNodeFile` 保留既有 aliases 並聯集回覆 frontmatter aliases；合併寫入主檔舊 aliases、從檔舊 aliases、回覆 aliases、從檔 id、從檔第一個 H1。`docs/architecture/orchestration.md` 有一句 Node writes keep aliases, and merge adds the from-id and from H1。本版未改 `docs/api.md` 的 aliases 職責；`nodes.md`、`clarify.md` 沒有把 aliases 列成模型必寫欄。 |
| `bun test` passes. Tests do not read a live vault. | 通過 | 見下節。`aliases.test.ts`、`pipeline.test.ts`、`cli.test.ts` 用暫存庫。`store.test.ts` 讀倉庫內 `demo-engram-data`。本審查未讀 `/Users/eric/workspace/engram-data`。 |

已定案抽樣：`rewriteNodeLinks` 與 `scripts/node-sidecars.ts` 仍就地改檔，不呼叫 `withAliases`。`writeSkeletons`、`rewriteNodes`、clarify absorb 的 node 寫入都走 `writeNodeFile`。`firstNodeHeading` 與 `listNodeIndex` 同一條 `^#\s+(.+)$`；沒有 H1 時回空字串，不加 id 後備。`version.md` 仍是 `0.13.0`。未 commit、未 tag。INDEX 驗收框仍未勾，出貨仍等使用者說 ship。0.14.0、0.15.0、0.16.0 仍 `in progress`。設計審查 L10（INDEX 第 2、4 條未寫回覆 alias＝frontmatter）仍是契約用詞，實作跟第 1 條與 HOW，只讀 frontmatter。

## 測試結果

指令：倉庫根 `bun test`。PATH 含 bun。未 reset 真人 `ENGRAM_STORE_DIR`。未把真人記憶正文寫進本報告。未讀 `/Users/eric/workspace/engram-data` 的 vault 正文。獨立實測只用暫存庫與虛構字串。

- 沙箱：144 則中 5 則失敗，皆在 `server/git/store-git.test.ts`（臨時目錄 `git init` 寫 `.git/hooks/` 出現 `Operation not permitted`）。與 0.17.0 收口無關。`server/pipeline/aliases.test.ts` 五則在沙箱已通過。
- 不受限權限重跑：**144 pass，0 fail**（37 檔，621 expect）。含 `server/pipeline/aliases.test.ts` 五則、`server/pipeline/pipeline.test.ts`、`server/test/node-rewrite.test.ts`、`scripts/cli.test.ts`、`server/git/store-git.test.ts`。

## 修復追蹤

| ID | 級 | 狀態 | 關閉位置 |
|----|----|------|----------|
| M1 | M | **關閉** | `yamlAliasItem` 對含 `"` 且不含 `'` 的字串用單引號；含 `'` 用 `JSON.stringify`。`readAliasItem` 對雙引號項 `JSON.parse`。`aliases.test.ts` 補測。第 2 輪獨立實測讀回原字串。 |
| L1 | L | **關閉** | `withAliases` 先收 `extra`（舊檔 aliases），再收回覆 aliases。第 2 輪實測順序為 `fict-old`、`fict-new`。 |
| L2 | L | 非阻擋 | — |
| L3 | L | 非阻擋 | — |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 第 1 輪 | 2026-12-22 | 無未關閉 HIGH。應修 MEDIUM：M1。L1–L3 非阻擋。不受限環境 `bun test` 143 pass／0 fail。狀態維持 `in progress`。 |
| 第 2 輪 | 2026-12-22 | 無未關閉 HIGH。無應修 MEDIUM。M1、L1 關閉。L2–L3 非阻擋。不受限環境 `bun test` 144 pass／0 fail。狀態維持 `in progress`。 |
