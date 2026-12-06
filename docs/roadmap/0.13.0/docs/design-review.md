# Design review — 0.13.0 Agent runner: Pi and Grok

- 日期：2026-12-06（Asia/Hong_Kong）
- 輪次：**第二輪**（累加；初審同日）
- 角色：設計審查（不改 INDEX／HOW／reasoning／HANDOFF／程式；不以本檔當已定案）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；[`how.md`](./how.md)、[`reasoning.md`](./reasoning.md)。本版無 `HANDOFF.md`。上一版 [`../../0.12.0/INDEX.md`](../../0.12.0/INDEX.md)（`shipped`）。backlog 無對應 agent-runner 構想檔。
- 現行程式抽樣：`server/worker/pi.ts`、`server/index.ts`、`docs/architecture/orchestration.md`、`docs/api.md`、`docs/data-spec.md`
- **總評：** 無未關閉 HIGH。初審 H1、M1、M2 已寫進 INDEX 或 HOW，L1 已寫進 HOW。審查門檻通過，可以開工。提案可行：單一 runner、Pi／Grok 各管模型與工具、調度留在 program，與「skills 寫 live memories、server 不做寫作規則引擎、無 dream staging／approve／report、無 setup wizard」可並存。現碼仍是 Pi-only，屬未實作，不是設計 HIGH。L2 仍為非阻擋。

## Findings（本輪）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。本輪不新開 ID。

### HIGH

#### H1 — `GET /status` 的 `agent` 值域分叉 — **關閉**

初審題旨：INDEX 曾把 `agent` 限於 `pi`／`grok`，HOW 卻讓非法字串原樣出現在 status。

本輪：INDEX 已定案第 3 條與驗收都寫明，非空設定原樣回在 `agent`（含會讓 job 失敗的值），未設或空為 `"pi"`；非法值仍在 session 前失敗。HOW Status 同一句。擇的是「原字回傳」那一側。

### MEDIUM

| ID | 本輪 | 依據 |
|----|------|------|
| M1 | 關閉 | 初審：驗收與 HOW 未要求把共用管線上的 `thinkingLevel high` 與 Grok 的 `thinking sdk-default` 分開。本輪驗收寫明共用蒸餾管線不再宣稱每次 session 都傳 `high`，Pi 寫自己的等級，Grok 寫 `thinking sdk-default`。HOW Docs 同一句，對齊已定案第 7 條。 |
| M2 | 關閉 | 初審：HOW 未寫 run status 非 finished 時 job 失敗。本輪 HOW Grok 寫明 SDK 丟錯、以及 status 不是 finished，都讓 job 失敗並帶上狀態與錯誤文字；空白結果視同空而失敗。對齊已定案第 5 條。 |

### LOW

| ID | 本輪 | 依據 |
|----|------|------|
| L1 | 關閉 | 初審：HOW 未寫未知 `ENGRAM_AGENT` 的錯誤訊息須帶上壞值。本輪 HOW Call path 寫明錯誤訊息包含該值，對齊 INDEX 第 3 條。 |
| L2 | 非阻擋 | HOW 仍新增 `server/agent/select.ts`。INDEX 錨點仍未列。檔案切割不與已定案衝突，不擋開工。 |

## 驗收對照

| 驗收句 | 設計層是否可測 | 缺口 |
|--------|----------------|------|
| `ENGRAM_AGENT` unset → Pi；`grok` → Grok；其他值 session 前失敗 | 可測（假 runner／不匯入 SDK） | 無。失敗訊息帶壞值見 INDEX 第 3 條與 HOW Call path（L1 關閉） |
| 有 pool 或 clarify 時 runner 兩次；空且無過期未來視零次；僅未來視一次；測試用假 runner | 可測 | 與 0.12.0 已定案第 4、7 條同序。HOW 寫明 0／1／2 |
| Pi 工具表與 `thinkingLevel` 預設 `high` 只在 `server/agent/pi.ts`；`pi_model` 解析不變 | 可測 | 與現碼工具表、0.12.0 thinking 一致 |
| Grok `Agent.prompt`：repo `cwd`、`settingSources: ["project"]`、明示 `apiKey`、未設 `grok_model` 時 id `auto`；缺 `CURSOR_API_KEY` 在呼叫前失敗 | 可測（注入 prompt、不打網路） | 非 finished 的失敗已寫入 HOW（M2 關閉） |
| `GET /status` 回 `agent`（未設為 `"pi"`；非空設定原樣，含會失敗的值）、`pi_model`、`grok_model`（未設為 `null`） | 可測 | H1 已關閉 |
| orchestration、api、data-spec、`AGENTS.md`、`README.md` 點名兩種 runner 與開關；共用管線不宣稱每次都傳 `high`；Pi 寫等級；Grok 寫 `thinking sdk-default` | 可對文件 | M1 已關閉 |
| `bun test`；隔離暫存；不讀 live vault | 可測 | 無設計缺口 |

## 與現碼抽樣

現碼未做本版。下列是對齊，不是互斥缺陷。

- `server/index.ts` 從 `server/worker/pi.ts` 匯入 `runSkillJob`。`GET /status` 有 `pi_model`，沒有 `agent`、`grok_model`。提案是搬移與加欄，不是改掉現有 status 語意。
- `server/worker/pi.ts` 已是一次 `createAgentSession`、一次 prompt、`thinkingLevel` 預設 `high`、retry 2。工具表：ask 為 read／grep／find／ls；ingest 與 clarify-generate 再加 edit／write；distill 再加 bash。`SessionKind` 含 ingest。搬進 `server/agent/pi.ts` 與已定案第 4 條一致。
- 早退與 Session B 次數在同一檔（`countDistillWork`、`expiredFutureSightIds`、`CLARIFY_GENERATE_MAX`）。HOW 把它們留在 `server/worker/run.ts`，與「調度留在 program」一致。
- [`docs/architecture/orchestration.md`](../../../architecture/orchestration.md) 仍寫「兩次獨立 Pi session」與管線上的 `thinkingLevel high`。這是 Track 3 要改的現況；驗收與 HOW 已要求改口（M1 關閉）。
- [`docs/api.md`](../../../api.md) 的 `GET /status` 僅 `pi_model`。[`docs/data-spec.md`](../../../data-spec.md) 的 `workspace.yaml` 無 `grok_model`。皆為本版交付，不是衝突。
- 已定案第 8 條：Grok 不過濾工具、本版不加 server 寫入圍欄；ask 仍靠 `engram-ask` 提示。這是把寫作判斷留在 skill，不是把規則引擎放進 server。Pi ask 維持唯讀工具表。

## 修復追蹤表

| ID | 級 | 狀態 | 關閉位置（INDEX 條／HOW 節） |
|----|----|------|------------------------------|
| H1 | HIGH | 關閉 | INDEX 第 3 條與驗收；HOW Status |
| M1 | MEDIUM | 關閉 | INDEX 驗收；HOW Docs；對齊已定案第 7 條 |
| M2 | MEDIUM | 關閉 | HOW Grok；對齊已定案第 5 條 |
| L1 | LOW | 關閉 | HOW Call path；INDEX 第 3 條 |
| L2 | LOW | 非阻擋 | 錨點可補 `select.ts`，不擋開工 |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 初審 | 2026-12-06 | 可行；H1 未關，門檻未過 |
| 第二輪 | 2026-12-06 | 可行；H1／M1／M2／L1 關閉；L2 非阻擋；門檻通過 |
