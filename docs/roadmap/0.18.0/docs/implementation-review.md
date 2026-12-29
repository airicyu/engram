# Implementation review — 0.18.0 Program writes first-mention chain wikilinks

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 2 輪複審**（初審同日）
- 角色：實作審查（不改程式）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。產品硬契約以現行 [`AGENTS.md`](../../../../AGENTS.md) 為準。上一版 [`../../0.17.0/INDEX.md`](../../0.17.0/INDEX.md) 仍 `in progress`。
- 現行程式抽樣：`server/pipeline/chain-links.ts`、`server/pipeline/chain-links.test.ts`、`server/pipeline/distill.ts`、`server/pipeline/files.ts`、`server/pipeline/check.ts`、`server/pipeline/distill-day.ts`、`server/pipeline/distill-clarify.ts`、`server/pipeline/distill-future.ts`、`server/pipeline/distill-rollup.ts`、`server/pipeline/distill-nodes.ts`、`server/markdown/embeds.ts`、`server/vault/memories.ts`（`NODE_WIKILINK_RE`）、`server/pipeline/ask.ts`（id 邊界）、`.agents/skills/engram-distill/day.md`、`.agents/skills/engram-distill/rollup.md`、`.agents/skills/engram-distill/chain-prose.md`、`docs/data-spec.md`、`docs/architecture/orchestration.md`、`docs/api.md`、`web/app.js`
- **總評：** 本輪獨立重驗後，實作仍對上 INDEX 已定案與驗收主路徑。無未關閉 HIGH。無應修 MEDIUM。L1–L6 仍開、非阻擋。不受限環境 `bun test` 全綠（155 pass／0 fail）。狀態維持 `in progress`，尚未出貨。驗收框仍未勾，待使用者說 ship。

## Findings（第 2 輪）

本輪為複審。關閉＝已對上 INDEX／HOW；仍開＝實作與已定案分叉；非阻擋＝記錄即可。只認 working tree 與本輪測試，不認 chat，也不採信上輪結論。未讀 `/Users/eric/workspace/engram-data`。未對真人 `ENGRAM_STORE_DIR` 跑 reset。

### 上輪關閉／非阻擋核對

上輪無 HIGH、無 MEDIUM。下列只核對上輪標成非阻擋的 L1–L6。

| ID | 第 2 輪 | 核對 |
|----|---------|------|
| L1 | **仍開（非阻擋）** | INDEX 第 5 條既有 wikilink fixture 寫後文口語 `Fictional`。`chain-links.test.ts` 該則仍把 `fict-a` 的 H1 寫成 `Ann`，斷言後文 `Later Ann left.` 留下。本輪另測假回覆已含 `[[nodes/fict-a/fict-a\|Fictional]]` 時，同節後文 `Fictional` 留下。行為對上驗收句「later spoken name」。 |
| L2 | **仍開（非阻擋）** | 歧義、`zh-Hant`、拉丁切詞、句點、拉丁緊接漢字、既有 wikilink 仍是 `rewriteFirstMentions` 單元斷言。HOW Tests 允許放在 `chain-links.test.ts`。pool day、clarify、future-sight、本批 create label、rollup 仍走 orchestrated distill。本輪單元抽樣上述命中規則皆過。 |
| L3 | **仍開（非阻擋）** | 磁碟檢查 HTTP 測仍只注入 chain 檔。本輪另把合法 HTTP URL 寫進虛構 node 檔後呼叫 `runDiskCheck`，丟 `node still has HTTP attachment URL`。HOW Tests 寫 the two disk-check failures，現行兩則已覆蓋第一次提及與 HTTP。 |
| L4 | **仍開（非阻擋）** | HOW 切節認以 `##` 開頭的標題列。本輪實測 `### Later` 另開一區，同一 `##` 節底下的 `###` 小標可以再得到一次第一次提及。驗收 fixture 只用 `##`。 |
| L5 | **仍開（非阻擋）** | `buildMatchList` 仍把各 node 的 id 小寫算進 owners。本輪實測虛構 node id `Twin` 與另一 node 的 H1 `Twin` 並存時，口語 `Twin` 連到 id 為 `Twin` 的 node。日記主路徑用口語 H1，id 通常是 kebab。 |
| L6 | **仍開（非阻擋）** | INDEX 第 4 條要求的 orchestration 兩句仍在。Session A 步驟表仍寫 archive 後 disk check，沒有把第一次提及 pass 寫進該表。不擋第 4 條與驗收契約句。 |

### HIGH

無。

硬契約抽樣：程式寫 vault；`server/agent/pi.ts` 與 `server/agent/grok.ts` 仍 `tools: []`；無 dream staging／approve／report UI；無 setup wizard；無 TypeScript 日記文體評分器。`web/app.js` 記入仍 `api("/events")`。Prompt markdown 仍在 `.agents/skills/`。本版沒有改 vault 路徑，也沒有把 compose 改成 `POST /ingest`。`docs/api.md` 無本版新路由。`version.md` 仍是 `0.13.0`。第一次提及與 HTTP 正規化都是模型回覆之後的字串改寫。

本輪對上已定案的主路徑：

- `runDistillSessionA` 在 rollup 與 node 骨架／改寫之後、archive 與 disk check 之前，呼叫 `rewriteThisRunChainFiles`。early-exit 零模型呼叫直接返回。future-sight-only 與 rollup-only 跳過 node 階段，仍對本輪寫過的 chain 檔跑該 pass。本輪另跑 rollup-only：結束週假回覆口語 `Fictional`，寫出週檔含第一次提及 wikilink，且 `open: true` 已剝掉。
- 本輪 chain 集合是 `daysWritten` 加上 `required.weeks`／`months`／`years`。`writeRollups` 寫入的就是這組 id。
- match list 在 node 寫入之後由 `listNodeIndex` 重建。H1 用 `firstNodeHeading`；沒有第一個 H1 則不貢獻 H1，也不把 id 後備 title 當 H1。本輪實測無 H1 的虛構 node：口語 `Noh1` 不連，id `noh1` 仍可命中。
- id 命中大小寫敏感，邊界 `[\p{L}\p{N}._-]`，與 ask 的 `isIdChar` 同一字元集。H1／alias trim、長度至少 2、大小寫不敏感。只含 `[A-Za-z0-9._-]` 走拉丁邊界 `[A-Za-z0-9_-]`；含該集合以外字元走完整字串。歧義以 trim 後小寫字串為準，從各 node 拿掉該 H1／alias。重疊取較長名：本輪實測 `Ann Lee` 連到較長 H1，不切成 `Ann`。
- 切節認以 `##` 開頭的標題列。開頭 YAML 不改。已有 `[[nodes/{id}/{id}]]` 或帶 label 的同一目標，則該 node 在該區算已連結。不改 `[[...]]`、`![[...]]`、殘留 create token 內部。同長不同 node 則跳過一字。同一改寫重跑結果不變。
- `writeChainFile` 與 `writeNodeFile` 落檔前呼叫既有 `normalizeAttachmentEmbedsInMarkdown`。合法 `/attachments/file?path=` 與 `/api/attachments/file?path=` 轉成 embed；非法 path 保持原樣。本輪實測 node 檔口語名不被第一次提及改寫。`writeChainFile` 當下只正規化 HTTP URL，第一次提及留到本輪 pass。
- 磁碟檢查用同一 helper 重跑第一次提及；結果與磁碟不同則失敗。本輪 chain 檔與 `writeNodeFile` 寫過的 node id（`nodesWritten` 聯集本批 create id）若仍會被 HTTP 正規化改動則失敗。不評正文。
- `day.md` 與 `rollup.md` 改為寫 spoken names，並寫程式插入第一次提及 wikilink。`day.md` 仍禁 HTTP attachment URL。`chain-prose.md` 未改。`docs/data-spec.md` 寫程式改寫第一次提及，以及兩個 write 函式正規化合法 HTTP URL。`docs/architecture/orchestration.md` 有兩句對應句。

本輪在倉庫根用 bun 呼叫現行模組，暫存庫、虛構字串：既有 wikilink 後的 `Fictional` 留下；`Met Fictional.` 會改寫；YAML `open: true` 保留；rollup-only 寫出的結束週含第一次提及 wikilink；pool 日寫入後，該輪寫出的 month 檔也含第一次提及 wikilink（當年尚未結束，year 檔本輪未寫，第 5 條允許 week／month／year 擇一）；node 檔殘留合法 HTTP URL 時磁碟檢查丟 `node still has HTTP attachment URL`。

### MEDIUM

無。

本輪無新開 MEDIUM。

### LOW

| ID | 狀態 | 依據 |
|----|------|------|
| L1 | **非阻擋** | 見上輪核對。既有 wikilink 測用後文 `Ann`；行為已對上。 |
| L2 | **非阻擋** | 見上輪核對。部分命中 fixture 是單元測。 |
| L3 | **非阻擋** | 見上輪核對。磁碟檢查 HTTP 測只注入 chain 檔。 |
| L4 | **非阻擋** | 見上輪核對。`###` 列另開第一次提及區。 |
| L5 | **非阻擋** | 見上輪核對。id 小寫進入 H1／alias owners。 |
| L6 | **非阻擋** | 見上輪核對。orchestration 步驟表未列該 pass。 |

本輪無新開 LOW。

## Findings（第 1 輪，保留題旨）

關閉＝已對上 INDEX／HOW；仍開＝實作與已定案分叉；非阻擋＝記錄即可。下列題旨保留第 1 輪原文；狀態以第 2 輪核對為準。

### HIGH

無。

硬契約抽樣：程式寫 vault；`server/agent/pi.ts` 與 `server/agent/grok.ts` 仍 `tools: []`；無 dream staging／approve／report UI；無 setup wizard；無 TypeScript 日記文體評分器。`web/app.js` 記入仍 `api("/events")`。Prompt markdown 仍在 `.agents/skills/`。本版沒有改 vault 路徑，也沒有把 compose 改成 `POST /ingest`。`docs/api.md` 無本版新路由。`version.md` 仍是 `0.13.0`。第一次提及與 HTTP 正規化都是模型回覆之後的字串改寫。

對上已定案的主路徑：

- `runDistillSessionA` 在 rollup 與 node 骨架／改寫之後、archive 與 disk check 之前，呼叫 `rewriteThisRunChainFiles`。early-exit 零模型呼叫直接返回。future-sight-only 與 rollup-only 跳過 node 階段，仍對本輪寫過的 chain 檔跑該 pass。
- 本輪 chain 集合是 `daysWritten` 加上 `required.weeks`／`months`／`years`。`writeRollups` 寫入的就是這組 id。
- match list 在 node 寫入之後由 `listNodeIndex` 重建。H1 用 `firstNodeHeading`；沒有第一個 H1 則不貢獻 H1，也不把 id 後備 title 當 H1。本輪實測無 H1 的虛構 node 只留下 id 命中。
- id 命中大小寫敏感，邊界 `[\p{L}\p{N}._-]`，與 ask 的 `isIdChar` 同一字元集。H1／alias trim、長度至少 2、大小寫不敏感。只含 `[A-Za-z0-9._-]` 走拉丁邊界 `[A-Za-z0-9_-]`；含該集合以外字元走完整字串。歧義以 trim 後小寫字串為準，從各 node 拿掉該 H1／alias。
- 切節認以 `##` 開頭的標題列。開頭 YAML 不改。已有 `[[nodes/{id}/{id}]]` 或帶 label 的同一目標，則該 node 在該區算已連結。不改 `[[...]]`、`![[...]]`、殘留 create token 內部。重疊取較長名。同長不同 node 則跳過一字。
- `writeChainFile` 與 `writeNodeFile` 落檔前呼叫既有 `normalizeAttachmentEmbedsInMarkdown`。合法 `/attachments/file?path=` 與 `/api/attachments/file?path=` 轉成 embed；非法 path 保持原樣。本輪實測 node 檔口語名不被第一次提及改寫。
- 磁碟檢查用同一 helper 重跑第一次提及；結果與磁碟不同則失敗。本輪 chain 檔與 `writeNodeFile` 寫過的 node id（`nodesWritten` 聯集本批 create id）若仍會被 HTTP 正規化改動則失敗。不評正文。
- `day.md` 與 `rollup.md` 改為寫 spoken names，並寫程式插入第一次提及 wikilink。仍禁 HTTP attachment URL。`chain-prose.md` 未改。`docs/data-spec.md` 寫程式改寫第一次提及，以及兩個 write 函式正規化合法 HTTP URL。`docs/architecture/orchestration.md` 有兩句對應句。

本輪在倉庫根用 bun 呼叫現行模組，暫存庫、虛構字串：既有 wikilink 後的 `Fictional` 留下；`Met Fictional.` 會改寫；YAML `open: true` 保留；future-sight-only 寫出的今日 day 含第一次提及 wikilink；node 檔殘留合法 HTTP URL 時磁碟檢查丟 `node still has HTTP attachment URL`。

### MEDIUM

無。

### LOW

| ID | 狀態 | 依據 |
|----|------|------|
| L1 | **非阻擋** | INDEX 第 5 條：既有 wikilink fixture 的假回覆含 `[[nodes/fict-a/fict-a\|Fictional]]`，同節後文口語 `Fictional` 留下。`chain-links.test.ts` 該則把 `fict-a` 的 H1 寫成 `Ann`，斷言後文 `Later Ann left.` 留下。本輪實測後文 `Fictional` 也留下。驗收句寫 later spoken name，這則測已鎖「該區已連結則後文不改」。 |
| L2 | **非阻擋** | INDEX 第 5 條與驗收的歧義、`zh-Hant`、拉丁切詞、句點、拉丁緊接漢字、既有 wikilink，現行是 `rewriteFirstMentions` 單元斷言，沒有再跑一遍假 runner distill。HOW Tests 允許把這些 case 放在 `chain-links.test.ts`。pool day、clarify、future-sight、本批 create label、rollup 走 orchestrated distill。 |
| L3 | **非阻擋** | INDEX 第 3 條與驗收：本輪 chain 或 node 檔仍含合法 HTTP attachment URL 則磁碟檢查失敗。`chain-links.test.ts` 只注入 chain 檔 URL。本輪實測 node 檔同樣失敗。HOW Tests 寫 the two disk-check failures，現行兩則已覆蓋第一次提及與 HTTP。 |
| L4 | **非阻擋** | HOW First-mention rewrite：標題列以 `##` 開頭即切成一區，對齊 `parseChainMarkdown`。因此 `###` 列也會另開一區，同一 `##` 節底下的 `###` 小標可以再得到一次第一次提及。驗收 fixture 只用 `##`。 |
| L5 | **非阻擋** | INDEX 第 1 條：H1／alias 歧義是該字串屬於兩個或以上 node。`buildMatchList` 把各 node 的 id 小寫也算進 owners。虛構 node id `Twin` 與另一 node 的 H1 `Twin` 並存時，H1 被拿掉，口語 `Twin` 走 id 命中連到 id 為 `Twin` 的 node。日記主路徑用口語 H1，id 通常是 kebab。 |
| L6 | **非阻擋** | INDEX 第 4 條只要求 orchestration 補兩句，現行已有。Session A 步驟表仍寫 archive 後 disk check，沒有把第一次提及 pass 寫進該表。不擋第 4 條與驗收契約句。 |

第 2 輪：L1–L6 仍開、非阻擋。

## 驗收對照

| INDEX 驗收句 | 通過／失敗 | 證據（測／檔） |
|--------------|------------|----------------|
| A pool day write whose fake reply uses a known node's spoken H1 and no wikilink writes `[[nodes/{id}/{id}\|{that H1}]]` on the first mention in that `##` section, and leaves a later spoken mention in the same section unchanged. A second `##` section gets its own first-mention link. An ambiguous alias shared by two nodes stays spoken text. H1 `虛構角色甲` in `虛構角色甲上午完成就診。` becomes a first-mention wikilink. Alias `ai` does not rewrite `mail`. H1 `Ann` does not rewrite `Anna`. H1 `Fictional` in `Met Fictional.` becomes a first-mention wikilink. H1 `Beacon` in `同日發布Beacon 1.4。` and H1 `Alice` in `早上與Alice開會。` each become a first-mention wikilink. A reply that already contains the node wikilink leaves a later spoken name in the same section unchanged. | 通過 | `chain-links.test.ts`：`pool day first mention uses a known spoken H1`；`ambiguous alias, zh-Hant H1, Latin bounds, and existing wikilink`。本輪另測既有 wikilink 後文 `Fictional` 留下，以及上述單元命中規則。 |
| A clarify day write or a future-sight day write whose fake reply uses a known node's spoken H1 and no wikilink writes the matching first-mention wikilink. A pool event with a legal create token, whose fake day reply uses that token's label as a spoken name, writes the matching first-mention wikilink. | 通過 | `clarify day and future-sight day get first-mention links`；`this-batch create label gets a first-mention link`。 |
| A week, month, or year file written this run also gets the first-mention link. | 通過 | `rollup first mention uses a known spoken H1` 讀 week 檔。本輪另跑同一 pool 日：寫出的 month 檔含第一次提及 wikilink。當年未結束，year 檔本輪未寫。 |
| A chain write and a node write whose fake replies contain a valid HTTP attachment URL each store the matching `![[_attachments/uploads/…]]` embed. | 通過 | `chain and node writes normalize a valid HTTP attachment URL`；`writeNodeFile normalizes a valid HTTP attachment URL`。本輪另測 `/api` 前綴與非法 path。 |
| After the first-mention pass, the disk check fails if a this-run chain file would still change under the same rewrite, or if a this-run chain or node file still contains a valid HTTP attachment URL. | 通過 | `disk check fails when a this-run chain file still lacks a first-mention rewrite`；`disk check fails when a this-run chain file still has a valid HTTP attachment URL`。本輪另測 node HTTP 同樣失敗。 |
| `day.md` and `rollup.md` do not ask the model to write first-mention wikilinks. `docs/data-spec.md` says the program writes those links and normalizes valid HTTP attachment URLs. `docs/architecture/orchestration.md` says chain writes rewrite first-mention wikilinks, and that chain and node writes normalize a valid HTTP attachment URL. | 通過 | `day.md and rollup.md leave first-mention wikilinks to the program`。`day.md`／`rollup.md` 正文。`docs/data-spec.md` 鏈與附件段。`docs/architecture/orchestration.md` 兩句。 |
| `bun test` passes. Tests do not read a live vault. | 通過 | 不受限環境 155 pass／0 fail。`chain-links.test.ts` 用 `mkdtemp`。本輪未讀真人庫。 |

INDEX 驗收框仍未勾。依 Cutting a version，勾選與 `shipped` 等使用者說 ship。

## 測試結果

指令：倉庫根 `bun test`。PATH 含 bun。未 reset 真人 store。

| 環境 | 結果 |
|------|------|
| 沙箱 | 150 pass／5 fail。`server/git/store-git.test.ts` 出現 `Operation not permitted`（`git init` hooks）。與本版第一次提及無關。 |
| 不受限權限重跑 | **155 pass／0 fail**，647 expect()，38 files。全綠。 |

`server/pipeline/chain-links.test.ts` 11 則皆過。

## 修復追蹤

| ID | 級 | 狀態 | 說明 |
|----|----|------|------|
| L1 | LOW | 仍開（非阻擋） | 既有 wikilink 測用後文 `Ann`；行為已對上 |
| L2 | LOW | 仍開（非阻擋） | 部分命中 fixture 是單元測 |
| L3 | LOW | 仍開（非阻擋） | 磁碟檢查 HTTP 測只注入 chain 檔 |
| L4 | LOW | 仍開（非阻擋） | `###` 列另開第一次提及區 |
| L5 | LOW | 仍開（非阻擋） | id 小寫進入 H1／alias owners |
| L6 | LOW | 仍開（非阻擋） | orchestration 步驟表未列該 pass |

本輪無 HIGH、無 MEDIUM，故無待修項。

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 初審 | 2026-12-22 | 對上 INDEX。無未關閉 HIGH。無應修 MEDIUM。L1–L6 非阻擋。不受限 `bun test` 全綠（155／0）。不可出貨：使用者尚未說 ship；INDEX 維持 `in progress`。 |
| 第 2 輪 | 2026-12-22 | 獨立重驗仍對上 INDEX。上輪 L1–L6 核對後仍開、非阻擋。無未關閉 HIGH。無應修 MEDIUM。無新開 ID。不受限 `bun test` 全綠（155／0）。不可出貨：使用者尚未說 ship；INDEX 維持 `in progress`。 |
