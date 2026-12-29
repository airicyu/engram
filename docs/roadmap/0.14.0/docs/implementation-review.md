# Implementation review — 0.14.0 Program writes the vault; the model returns text

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 2 輪**
- 角色：實作審查（不改程式）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；[`how.md`](./how.md)；[`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)
- **總評：** 第 1 輪 H1、M1–M3、L2–L3 已關。程式寫 vault、模型不帶工具、distill 分段與磁碟檢查、ask 多命中、`POST /ingest` 與 CLI 入口都對得上 INDEX。不受限環境 `bun test` 全綠（132 pass／0 fail）。無未關閉 HIGH。狀態維持 `in progress`，尚未出貨。

## Findings

### HIGH

| ID | 狀態 | 依據 |
|----|------|------|
| H1 | **關閉** | 第 1 輪：`server/vault/store.test.ts` 的 `read demo pool` 經 `readPool()` 打開當時 `ENGRAM_STORE_DIR` 的 pool。本輪該則改讀倉庫內 `demo-engram-data/memories/pool/pending.jsonl` 與 `archived.jsonl`。0.14.0 的 pipeline／CLI／ingest 測試用 `mkdtemp`。`search.test.ts` 的 demo 搜尋走 `resolveStoreDir(defaultStoreDirRel)`。本報告不寫活庫路徑，也不引用其中正文。 |

### MEDIUM

| ID | 狀態 | 依據 |
|----|------|------|
| M1 | **關閉** | INDEX 第 13 條與 HOW Ingest：回覆裡出現的 `ts` 若不能解析成 RFC3339，job 失敗且不 append。`server/pipeline/ingest.ts` 的 `isRfc3339` 要求 `YYYY-MM-DDTHH:MM:SS`、可選小數秒、以及 `Z` 或 `±HH:MM`。`pipeline.test.ts` 對 `ts: "2026-12-22"` 斷言 job 丟 `RFC3339`。 |
| M2 | **關閉** | INDEX 驗收要求 `bun run distill`、`bun run ask -- --q`、`bun run node -- merge --from --into`、`bun run node -- delete --id` 在暫存庫上跑。`scripts/cli.test.ts` 以 `Bun.spawn(["bun", "run", …])` 跑這四條，並加跑 `bun run ingest`。子行程設 `ENGRAM_TEST_FAKE_RUNNER=1` 與暫存 `ENGRAM_STORE_DIR`。Delete 後該 node 檔讀不到。 |
| M3 | **關閉** | INDEX 驗收的失敗路徑本輪齊了：檢查前刪 day 檔、clarify 留在 pending、必要已結束週仍 `open: true`、day 回覆不是 `##`、nodes JSON 的 `markdown` 沒有 `#` 標題，都會讓 distill job 失敗。見 `pipeline.test.ts` 的 `ended week left open and nodes markdown without # fail the job` 與既有缺 day／clarify pending／非 `##` 測試。 |

### LOW

| ID | 狀態 | 依據 |
|----|------|------|
| L1 | **非阻擋** | INDEX 驗收要單元測試斷言 Pi `noTools: "all"`、空 tools、`noSkills: true`、`noContextFiles: true`。`agent.test.ts` 斷言匯出的 `PI_SESSION_FLAGS`。`pi.ts` 的 `DefaultResourceLoader` 與 `createAgentSession` 使用同一組常數。測試沒有攔截 SDK 呼叫。 |
| L2 | **關閉** | `docs/api.md` Store git 段已改為：CLI `bun run distill` 與 `bun run ingest` 成功後也會 local commit。同檔寫模型沒有 vault 工具、程式驗證回覆後寫檔。 |
| L3 | **關閉** | [`../../backlog/INDEX.md`](../../backlog/INDEX.md) 寫進行中 0.14.0 為 `in progress`。 |
| L4 | **非阻擋** | `server/pipeline/distill.ts` 約 679 行，超過 [`docs/code-design-principles.md`](../../../code-design-principles.md) 的 400 行檢視線。原則寫超過時要檢討是否拆檔，本身不排程拆檔。 |
| L5 | **非阻擋** | HOW Reply parse 寫 node 檔須有第一個以 `#` 開頭的標題行。`parseNodeMarkdown` 接受正文任一處符合 `/^#\s+\S/m` 的行。INDEX 第 8 條只要求合法 node id 與寫入完整 markdown。 |
| L6 | **非阻擋** | 第 1 輪：ingest 對非法 `ts`、create-mention 失敗、空 `events` 沒有專測。本輪非法 `ts` 已有專測。空 `events` 與 create-mention 失敗仍無專測。程式在 append 前做這些檢查；附件 embed 失敗有測。 |
| L7 | **非阻擋** | INDEX 驗收寫 clarify／nodes JSON 的 `markdown` 未過 `##`／`#` 則 job 失敗。nodes 非 `#` 已讓 distill job 失敗。clarify absorb 寫 day 時呼叫 `parseChainMarkdown`，寫 node 時呼叫 `parseNodeMarkdown`；day 寫入非 `##` 已有 job 失敗測試。沒有單獨一則讓 clarify JSON 的 `writes[].markdown` 形狀失敗。 |

## 驗收對照

| INDEX 驗收句 | 結果 | 證據 |
|--------------|------|------|
| 每一次模型呼叫（含 clarify-generate 與 node-merge）都不帶工具。單元測試斷言 Pi `noTools: "all"`、空 tools、`noSkills: true`、`noContextFiles: true`，以及注入的 Grok prompt 帶 `tools: []` 與 `settingSources: []` | 通過（L1） | `pi.ts`：`noTools: "all"`、`tools: []`，loader `noSkills: true`、`noContextFiles: true`。`grok.ts` 的 `defaultGrokPrompt` 與 `runGrokTurn` 都傳 `tools: []`、`settingSources: []`。`agent.test.ts` 斷言 Pi 常數，並在注入 prompt 上看到 Grok 的空 tools 與空 settingSources。runner kind 含 `ingest`｜`ask`｜`distill`｜`clarify-generate`｜`node-merge`。 |
| 空 distill 且 `endedOpenChain` 為空：零次模型呼叫。空 distill 且 `endedOpenChain` 非空：寫那些 rollup，跳過 Session B。僅 future-sight：做 future-sight 呼叫，跳過 nodes、archive、clarify-generate，仍寫必要 rollup。`drop` 把 `sentence` 寫上 job 開始的當地今天 day 檔。有 pool 或 clarify：跑 Session A、磁碟檢查，再一次 clarify-generate | 通過 | `runDistillSessionA` 在三者皆空且 `endedOpenChain` 空時早退。`rollupOnly` 跳過 skeleton 與 nodes，且 `startedWithPoolOrClarify` 為假故不跑 Session B。`futureSightOnly` 跳過 clarify、pool day、skeleton、nodes、archive。`drop` 寫 `opts.today`（job 開始戳）。pool 測試看到 day 檔、archive、以及最後一次 `clarify-generate`。僅 future-sight 的測試在 drop 寫入今天後仍能通過磁碟檢查，代表必要週檔有寫出。 |
| 假 runner 回合法 markdown／JSON 時，distill 寫出必要 day 檔、archive pool 列、並完成。假 runner 回 day markdown 但檢查前刪 day 檔、clarify 留在 pending、必要已結束週仍 `open: true`、或 clarify／nodes JSON 的 markdown 未過 `##`／`#`，job 失敗 | 通過（L7） | 成功路徑有測。失敗路徑測了缺 day、clarify 仍 pending、已結束週仍 open、day 非 `##`、nodes 非 `#`。clarify JSON 的 markdown 形狀沒有單獨 job 失敗測試，見 L7。`absorbClarify` 寫入前呼叫對應 parse。 |
| Day id 含 `ts` 的當地日期，以及第一行 `YYYY-MM-DD`（若有） | 通過 | `dayIdsFromEvent`：`ts` 轉工作區時區日期；`raw` 第一個非空行若整行是合法日則併入。其後正文裡的日期不加。`gate.test.ts` 覆蓋這兩點。 |
| `node-create` id 即使模型沒回額外 node 也有 node 檔。`delete` 若是本批 `node-create`，job 失敗 | 通過 | `writeSkeletons` 在 nodes 呼叫前建檔。測試在模型回空 `nodes` 時仍讀到骨架。刪本批 `fict-new` 時 job 丟 `cannot delete node fict-new`。 |
| Clarify-generate 最多寫 5 個 asking 檔；0 題且有 skip reason 則成功並設 `output.clarify_skip_reason`；0 題且 reason 空白則失敗。成功的 distill 仍寫 `output.missing_days` | 通過 | `CLARIFY_GENERATE_MAX = 5`。空白 skip 與 6 題會讓 orchestrated distill 失敗。pool 測試在 0 題時得到 `clarifySkipReason`。HTTP worker 在 distill 成功後寫 `output.missing_days`，並在有 skip 時寫 `clarify_skip_reason`。 |
| Ask 兩個 node 命中時回那些 id、不呼叫 runner。一個命中時 prompt 含該 node 檔 | 通過 | `runAsk` 在 `hits.length > 1` 時直接回列表。測試斷言 runner 呼叫為空。單命中測試看到該檔正文進入 prompt。Ask 不讀 `archived.jsonl` 與 `clarify/`。 |
| `POST /ingest` 空白 `raw` 為 400 `missing_raw`。非空 `raw` 回 202。`POST /ingest` 與 `bun run ingest` 由程式指定 event id 後 append。回覆 `raw` 含合法 attachment embed 則 job 失敗。`POST /events` 不變 | 通過（L6） | HTTP 測試：空白 400、非空 202；同測 `POST /events` 仍 200。`runIngest` 指定 `evt_` id。embed 測試讓 job 失敗。非法日期形 `ts` 讓 job 失敗。CLI ingest 與 HTTP 共用 `runIngest`。`scripts/cli.test.ts` 跑過 `bun run ingest`。 |
| `bun run distill`、`bun run ask -- --q`、`bun run node -- merge --from --into`、`bun run node -- delete --id` 在暫存庫執行；需要模型時用假 runner。Delete 改寫連結並移除目錄 | 通過 | `scripts/cli.test.ts` 以 bun script 入口跑這四條與 ingest。merge 寫主檔。delete 後目錄內主檔消失。pipeline 測試另覆蓋 merge 改寫與 delete 移除目錄。 |
| `docs/data-spec.md`、`docs/api.md`、`docs/architecture/orchestration.md`、`docs/code-design-principles.md`、`AGENTS.md`、`README.md`、`package.json` 寫程式寫 vault、模型回正文 | 通過 | 上述檔已改口。data-spec 寫模型沒有 vault 工具、只回 markdown 或 JSON。orchestration 寫程式擁有管線。api.md Store git 句已含 CLI distill／ingest。 |
| `bun test` 通過；測試不讀活 vault | 通過 | 見下節。新增測試用暫存庫與虛構短句。`read demo pool` 讀倉庫內 demo pool。 |

已定案抽樣：程式是 distill／ask／ingest／clarify-generate／node 的寫入者。Prompt 只從 INDEX 第 3 條那 10 個檔讀取。Day／week／month／year 閘與 `open: true` 由 `gate.ts` 與寫檔端處理。Clarify absorb 寫 day／node 後移 history。Nodes 保留碟上整數 `activity_score`。Future-sight `happened` 寫回覆裡的 day；`drop` 寫 job 開始的今天。Ask 選近 30 日、當週、最新月年、pending、兩份 future-sight。無 dream staging、無 UI 合併刪除、無 prose linter。`version.md` 仍是 `0.13.0`。未 commit、未 tag。

## 測試結果

指令：倉庫根 `bun test`。PATH 含 bun。未 reset 真人 `ENGRAM_STORE_DIR`。未把真人記憶正文寫進本報告。未讀 `/Users/eric/workspace/engram-data` 的 vault 正文。

- 沙箱：132 則中 5 則失敗，皆在 `server/git/store-git.test.ts`（臨時目錄 `git init` 寫 `.git/hooks/` 出現 `Operation not permitted`）。與 0.14.0 管線無關。
- 不受限權限重跑：**132 pass，0 fail**（35 檔，588 expect）。含 `server/pipeline/*.test.ts`、`scripts/cli.test.ts`、`server/test/ingest-http.test.ts`、`server/agent/agent.test.ts`、`server/worker/run-distill.test.ts`。

## 修復追蹤

| ID | 級 | 狀態 | 關閉位置 |
|----|----|------|----------|
| H1 | H | 關閉 | `store.test.ts` 改讀 `demo-engram-data` pool |
| M1 | M | 關閉 | `ingest.ts` `isRfc3339`；非法日期形 `ts` 測試 |
| M2 | M | 關閉 | `scripts/cli.test.ts` 跑 `bun run distill/ask/ingest/node` |
| M3 | M | 關閉 | ended week `open: true` 與 nodes `#` 形狀失敗測試 |
| L1 | L | 非阻擋 | — |
| L2 | L | 關閉 | `docs/api.md` Store git 句 |
| L3 | L | 關閉 | `docs/roadmap/backlog/INDEX.md` 改 `in progress` |
| L4 | L | 非阻擋 | — |
| L5 | L | 非阻擋 | — |
| L6 | L | 非阻擋 | 非法 `ts` 已測；空 `events` 與 create-mention 仍無專測 |
| L7 | L | 非阻擋 | clarify JSON markdown 形狀無單獨 job 失敗測試 |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 第 1 輪 | 2026-12-22 | 未關 HIGH：H1（測試讀活庫 pool）。M1–M3 開放。L1–L6 非阻擋。退出沙箱後 `bun test` 131 pass／0 fail。 |
| 第 2 輪 | 2026-12-22 | H1、M1–M3、L2–L3 關閉。無未關閉 HIGH。L1、L4–L7 非阻擋。不受限環境 `bun test` 132 pass／0 fail。 |
