# Implementation review — 0.13.0 Agent runner: Pi and Grok

- 日期：2026-12-06（Asia/Hong_Kong）
- 輪次：**第 1 輪**
- 角色：實作審查（不改程式）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；[`how.md`](./how.md)；[`../HANDOFF.md`](../HANDOFF.md)
- **總評：** 無未關閉 HIGH。單一 `AgentRunner`、`ENGRAM_AGENT` 選擇、Pi 工具表與 `thinkingLevel`、Grok 的本機 `Agent.prompt` 與缺 key 失敗、status 欄位，以及五份契約文件，都對得上 INDEX。`bun test` 退出沙箱後全綠（107 pass／0 fail）。應修 M1：Grok `auto` 那則會讀目前 store 的 `workspace.yaml`。狀態維持 `in progress`，尚未出貨。

## Findings

### HIGH

本輪無。

### MEDIUM

| ID | 狀態 | 依據 |
|----|------|------|
| M1 | **關閉** | 已修：`runGrokTurn` 接收 `grok_model`，`auto` 斷言不再呼叫 `readWorkspace()`。`readWorkspaceFrom` 的檔案優先序改在暫存目錄測。 |

### LOW

| ID | 狀態 | 依據 |
|----|------|------|
| L1 | **非阻擋** | INDEX 第 3 條要求未知 `ENGRAM_AGENT` 在 session 前失敗，訊息帶壞值。`selectAgent()` 在 `run` 之前丟 `ENGRAM_AGENT ${agent}: expected pi or grok`。`server/agent/select.ts` 在頂層 import `pi.ts` 與 `grok.ts`，載入模組時兩邊 SDK 會被求值。HOW 寫「throw before either SDK is used」。對 INDEX 是 session 前失敗，故不升 MEDIUM。 |

## 驗收對照

| INDEX 驗收句 | 結果 | 證據 |
|--------------|------|------|
| `ENGRAM_AGENT` 未設選 Pi；`grok` 選 Grok；其他值在 session 前失敗 | 通過（L1） | `agentSetting()`：`readSetting("ENGRAM_AGENT")` 空白則 `"pi"`。`selectAgent()` 只在 `pi`／`grok` 回 runner，其餘 throw，訊息含該值。`runSkillJob` 先 `selectAgent()` 再 `run`。測試斷言未設為 `pi`、`grok`、以及 `nope` 的錯誤訊息。 |
| 有 pool 或 clarify 時 distill 呼叫 runner 兩次；兩者皆空且沒有過期未來視則零次；只有未來視則一次。測試用假 runner，不 import 任一套 SDK | 通過 | `runDistillOrchestrated`：早退不 `run`；`before.total === 0` 且有過期未來視只跑 distill；否則 distill 再 clarify-generate。沒有 Session A 的第二個 prompt，也沒有 Session A 之後的缺檔檢查。`run-distill.test.ts` 只 import `run.ts` 與 future-sight，假 runner 斷言 `[]`、`["distill"]`、`["distill","clarify-generate"]`。 |
| Pi 工具表與 `thinkingLevel` 預設 `high` 只在 `server/agent/pi.ts`；`pi_model` 解析不變 | 通過 | `toolsFor`：ask 為 read／grep／find／ls；ingest 與 clarify-generate 再加 edit／write；distill 再加 bash。`thinkingLevel = explicit?.thinkingLevel ?? "high"`，in-memory session、retry 2、`dispose`。`choosePiModel` 仍是 `ENGRAM_PI_MODEL`、然後 `PI_MODEL`、然後檔案 `pi_model`。Grok 檔不讀 `pi_model`。`server/` 裡 `thinkingLevel` 只出現在 `pi.ts`。 |
| Grok `Agent.prompt`：倉庫根 `cwd`、`settingSources: ["project"]`、明示 `apiKey`、未設 `grok_model` 時 id `auto`；缺 `CURSOR_API_KEY` 在呼叫前失敗 | 通過（M1） | `defaultGrokPrompt` 只傳 `apiKey`、`model: { id }`、`local: { cwd: repoRoot, settingSources: ["project"] }`。沒有 `"all"`，沒有 reasoning 參數。`requireCursorApiKey` 只看 `process.env.CURSOR_API_KEY`（trim 後空白即失敗），不經 `readSetting`。缺 key 的測試注入 prompt 後 `called === false`。非 `finished`、空文字（含只有空白）會讓 job 失敗；成功回傳原文。log 在呼叫前寫 `model <id>` 與 `thinking sdk-default`。M1 是這則 `auto` 斷言讀到活 store。 |
| `GET /status` 回 `agent`（未設為 `"pi"`；非空設定原樣，含會讓 job 失敗的值）、`pi_model`、`grok_model`（未設為 `null`） | 通過 | `server/index.ts` 的 `/status` 使用 `agentSetting()`、`ws.pi_model`、`ws.grok_model`。未知值仍從 `agentSetting()` 返回，job 仍在 `selectAgent()` 失敗。兩邊都沒設時 `chooseGrokModel` 為 `null`。新檔 `workspace.yaml`（reset 在檔案不存在時）只寫 timezone 與 `memory_language`。`demo-engram-data` 沒有 `grok_model` 鍵。 |
| orchestration、api、data-spec、`AGENTS.md`、`README.md` 點名兩種 runner 與 `ENGRAM_AGENT`；共用蒸餾管線不宣稱每次 session 都傳 `thinkingLevel` `high`；Pi 寫等級；Grok 寫 `thinking sdk-default` | 通過 | `docs/architecture/orchestration.md` 寫兩次 agent session、`ENGRAM_AGENT`，Pi 與 Grok 的 thinking 分列。`docs/api.md` 寫 `agent` 與 `grok_model`。`docs/data-spec.md` 寫可省略的 `grok_model`。`AGENTS.md` 與 `README.md` 寫開關，並寫 `CURSOR_API_KEY` 只放 process 環境、倉庫 `.env` 不放模型 token。 |
| `bun test` 通過；測試用隔離暫存庫，不讀活 vault | 通過（測試全綠；隔離見 M1） | 見下節。蒸餾次數測試用暫存目錄。M1 那則仍讀當下 store 的 `workspace.yaml`。 |

非目標抽樣：沒有 cloud agent、沒有 Grok 工具白名單或寫入圍欄、沒有 Grok reasoning 參數、沒有改 skill 散文或 vault 佈局、沒有把 `pi_model` 當成 Grok id、沒有 commit／tag。`package.json` 同時依賴 `@cursor/sdk` 與 `@earendil-works/pi-coding-agent`。`server/index.ts` 的 skill job 只從 `server/worker/run.ts` import `runSkillJob`。`run.ts` 不 import 任一套 SDK。

## 測試結果

指令：倉庫根 `bun test`。未 reset 真人 `ENGRAM_STORE_DIR`。未把真人記憶正文寫進本報告。

- 沙箱：107 則中 5 則失敗，皆在 `server/git/store-git.test.ts`（臨時目錄 `git init` 寫 `.git/hooks/` 出現 `Operation not permitted`）。與 0.13.0 的 runner 無關。
- 不受限權限重跑：**107 pass，0 fail**（29 檔，518 expect）。含 `server/agent/agent.test.ts`、`server/worker/run-distill.test.ts`、`server/vault/store.test.ts` 的 `chooseGrokModel`。

## 修復追蹤

| ID | 級 | 狀態 | 關閉位置 |
|----|----|------|----------|
| M1 | M | 關閉 | `runGrokTurn(turn, null)` 不讀 store；`readWorkspaceFrom` 用暫存 `workspace.yaml` |
| L1 | L | 非阻擋 | 未知 agent 在 `run` 前拋錯；載入 `select.ts` 時兩邊 SDK 模組會被求值 |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 第 1 輪 | 2026-12-06 | 無未關 HIGH。M1 開放。L1 非阻擋。`bun test` 退出沙箱後 107 pass／0 fail。 |
