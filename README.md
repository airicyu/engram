# Engram

個人記憶：**程式寫 vault**，模型只回 markdown 或 JSON。Bun server／UI 與 CLI 走同一套管線。

沒有 dream staging、approve、dream report。釐清是郵箱（distill 之後 clarify-generate 出題、HTTP 落答案）。現行出貨版本見 [`version.md`](version.md)。版本細節見 [`changelog.md`](changelog.md)、[`docs/roadmap/`](docs/roadmap/)。

倉庫內 [`demo-engram-data/`](demo-engram-data/) 是虛構示範記憶。未設 `ENGRAM_STORE_DIR` 時預設指這裡。自己的記憶請複製 [`.env.example`](.env.example) 為 `.env` 並改路徑，或設環境變數。若用 Obsidian，請開啟庫內的 **`memories/`**（不要開 store 根；`jobs/` 是派工暫存）。

## 設定

本專案**不**自帶模型 token，也沒有 `bun run setup`。LLM 憑證用你本機已經設好的 [Pi](https://pi.dev)，或 `ENGRAM_AGENT=grok` 時的 Cursor SDK 登入。

| 需要 | 說明 |
|------|------|
| [Bun](https://bun.sh) | CLI 與 UI／HTTP |
| [Pi](https://pi.dev) | 預設 runner；憑證在 `~/.pi/agent/auth.json`，或環境變數如 `OPENROUTER_API_KEY`、`DEEPSEEK_API_KEY` |
| `.env`（可選） | 複製 [`.env.example`](.env.example)；只放 `ENGRAM_STORE_DIR`／`ENGRAM_PORT`。未設則用示範庫與埠 `8797`。已 gitignore |

Pi runner 用 `ModelRuntime.create()`（預設讀 `~/.pi/agent/` 與上述 API key env）。Session 不帶工具、不載 skills、不載 `AGENTS.md`。`ENGRAM_AGENT=grok` 時改走 Cursor SDK 本機 agent（`cwd` 為倉庫根，`tools: []`，`settingSources: []`）。process 環境有 `CURSOR_API_KEY` 就用它；沒有則用 SDK 已存的 `Cursor.auth.login()`，不讀 Grok CLI 登入。倉庫根 `.env` 只給 store／port 等設定，**不要**把模型 token 寫進去。

沒寫 `pi_model`、也沒設 `ENGRAM_PI_MODEL`／`PI_MODEL` 時，Pi runner 用 Pi 全域預設（`~/.pi/agent/settings.json`）。有寫才只影響 Pi runner。沒寫 `grok_model`、也沒設 `ENGRAM_GROK_MODEL` 時，Grok runner 用 model id `auto`。`ENGRAM_GROK_CONTEXT`、`ENGRAM_GROK_REASONING_EFFORT`、`ENGRAM_GROK_FAST` 有值才送對應 param，沒寫就略過。

只開 UI 翻示範庫可以不呼叫模型；**distill／ask／ingest 沒有可用憑證會失敗**。

## CLI

```bash
cd engram
bun install
bun run ingest -- --raw "……"
bun run distill
bun run ask -- --q "……"
bun run node -- merge --from ID --into ID
bun run node -- delete --id ID
```

1. **輸入事件** — `bun run ingest` 把原句梳理進 `{store}/memories/pool/pending.jsonl`。UI 機械記入仍是 `POST /events`
2. **沉澱記憶** — `bun run distill` 把 pending 寫進日記／週月年記與 nodes，並移到 `archived.jsonl`
3. **查問** — `bun run ask`，只讀程式選出的記憶鏈、pending、未來視，必要時一份 node

在倉庫根目錄開互動式 `pi` **不是** vault 寫入路徑。

## UI

```bash
bun run dev
```

瀏覽器開 `http://127.0.0.1:8797`。記入 pool 同步寫檔；沉澱／提問仍 **202** 並輪詢 job。

定時沉澱：系統 crontab 對 `POST /distill` 打一槍即可（與 UI 沉澱按鈕同一 worker；**不**內建 cron daemon）。

設定：`ENGRAM_STORE_DIR`（環境變數覆蓋 `.env`，未設預設 `./demo-engram-data`）、`ENGRAM_PORT`（同樣，預設 `8797`）、`ENGRAM_TZ`、`ENGRAM_AGENT`（`pi` 或 `grok`，未設為 `pi`）、`ENGRAM_PI_MODEL` 或 `PI_MODEL`（覆蓋記憶庫 `workspace.yaml` 的 `pi_model`；都沒寫則用 Pi 全域預設）、`ENGRAM_PI_THINKING`（可省略；有寫才蓋過模型字串裡的 thinking，否則維持該等級或 `high`）、`ENGRAM_GROK_MODEL`（覆蓋 `grok_model`；都沒寫則用 `auto`）、`ENGRAM_GROK_CONTEXT`／`ENGRAM_GROK_REASONING_EFFORT`／`ENGRAM_GROK_FAST`（有值才送 param）、`ENGRAM_DEBUG`（`1`／`true`／`yes`／`on` 時把每次 agent prompt 與回覆以一行 JSON 寫到 `{store}/jobs/debug.log`；未設則關閉）。`CURSOR_API_KEY` 只放 process 環境。沒設時 SDK 用 `Cursor.auth.login()` 存下的 key，不讀 Grok CLI 登入。

## 為什麼 API 不會等模型等到 timeout

模型可能跑數十秒到數分鐘。若 POST 同步等到寫完，瀏覽器或反向代理常在 30–60s 斷線。

做法：

1. POST 只建 `{store}/jobs/{id}.json`（store 根，不進 `memories/`）並入列，**202** 立刻返回
2. 背景單一 worker 跑所選 runner（Pi：`createAgentSession`；Grok：`Agent.create` 後可多次 `send`），程式寫檔。回覆格式不合格時，同一 session 把錯誤送回模型直到通過
3. 客戶端 poll `GET /jobs/{id}`（本 UI 約每 1.5s）
4. 完成後再打對應 GET 重整畫面

這與「HTTP request timeout」解耦。重開 server 時，卡在 `running` 的 job 會標 `failed`（不保證半寫入回滾；distill 應寫完再移 pending）。
