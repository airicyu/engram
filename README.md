# Engram

個人記憶：**skills 寫檔是主體**，Bun server／UI 是輔件。

沒有 dream staging、approve、dream report。釐清是郵箱（distill 出題、HTTP 落答案）。現行出貨版本見 [`version.md`](version.md)。**0.3.0**（搜尋／釐清／附圖／節點圖／左欄殼，`shipped`）契約見 [`docs/roadmap/0.3.0/INDEX.md`](docs/roadmap/0.3.0/INDEX.md) 與 [`docs/data-spec.md`](docs/data-spec.md)。版本細節見 [`changelog.md`](changelog.md)、[`docs/roadmap/`](docs/roadmap/)。

倉庫內 [`demo-engram-data/`](demo-engram-data/) 是虛構 VIP 示範記憶（已 distill 的 chain／nodes／archived）。未設 `ENGRAM_STORE_DIR` 時預設指這裡。自己的記憶請複製 [`.env.example`](.env.example) 為 `.env` 並改路徑，或設環境變數。若用 Obsidian，請開啟庫內的 **`memories/`**（不要開 store 根；`jobs/` 是派工暫存）。

## 設定

本專案**不**自帶 OpenRouter／模型 token，也沒有 `bun run setup`。LLM 憑證用你本機已經設好的 [Pi](https://pi.dev)（`pi` CLI）。

| 需要 | 說明 |
|------|------|
| [Pi](https://pi.dev) | 互動式 ingest／distill／ask；憑證在 `~/.pi/agent/auth.json`，或環境變數如 `OPENROUTER_API_KEY`、`DEEPSEEK_API_KEY` |
| [Bun](https://bun.sh) | 可選：跑 UI／`POST /events`。沒裝 Bun 仍可用 `pi` |
| `.env`（可選） | 複製 [`.env.example`](.env.example)；只放 `ENGRAM_STORE_DIR`／`ENGRAM_PORT`。未設則用示範庫與埠 `8797`。已 gitignore |

首次把 Pi 登入好即可（擇一）：

```bash
pi          # 互動裡 /login openrouter（或選 API key）
# 或
export OPENROUTER_API_KEY=sk-or-...
```

之後在**本倉庫根目錄**開 `pi`，它會載入 `.agents/skills/`。Server 的 Pi runner 用同一套 `ModelRuntime.create()`（預設讀 `~/.pi/agent/` 與上述 API key env）。`ENGRAM_AGENT=grok` 時改走 Cursor SDK 本機 agent（`cwd` 為倉庫根，`settingSources` 為 `project`，所以讀得到 `.agents/skills/`）。process 環境有 `CURSOR_API_KEY` 就用它；沒有則用 SDK 已存的 `Cursor.auth.login()`，不讀 Grok CLI 登入。倉庫根 `.env` 只給 `ENGRAM_STORE_DIR`／`ENGRAM_PORT`，**不要**把模型 token 寫進去。

沒寫 `pi_model`、也沒設 `ENGRAM_PI_MODEL`／`PI_MODEL` 時，Pi runner 用 Pi 全域預設（`~/.pi/agent/settings.json`）。有寫才只影響 Pi runner。沒寫 `grok_model`、也沒設 `ENGRAM_GROK_MODEL` 時，Grok runner 用 model id `auto`。`ENGRAM_GROK_CONTEXT`、`ENGRAM_GROK_REASONING_EFFORT`、`ENGRAM_GROK_FAST` 有值才送對應 param，沒寫就略過。

只開 UI 翻示範庫可以不呼叫模型；**distill／ask（以及 pi-agent ingest）沒有可用憑證會失敗**。

## 不開 server（建議先這樣用）

```bash
cd engram
pi
```

1. **輸入事件** — 用 `engram-ingest`，把原句梳理進 `{store}/memories/pool/pending.jsonl`
2. **沉澱記憶** — 用 `engram-distill`，把 pending 寫進日記／週月年記與 nodes，並移到 `archived.jsonl`
3. **查問** — 用 `engram-ask`，只讀記憶鏈與 pending，不改檔

## 可選 UI

```bash
bun install
bun run dev
```

瀏覽器開 `http://127.0.0.1:8797`。記入 pool 同步寫檔；沉澱／提問仍 **202** 並輪詢 job。

定時沉澱：系統 crontab 對 `POST /distill` 打一槍即可（與 UI 沉澱按鈕同一 worker；**不**內建 cron daemon）。

設定：`ENGRAM_STORE_DIR`（環境變數覆蓋 `.env`，未設預設 `./demo-engram-data`）、`ENGRAM_PORT`（同樣，預設 `8797`）、`ENGRAM_TZ`、`ENGRAM_AGENT`（`pi` 或 `grok`，未設為 `pi`）、`ENGRAM_PI_MODEL` 或 `PI_MODEL`（覆蓋記憶庫 `workspace.yaml` 的 `pi_model`；都沒寫則用 Pi 全域預設）、`ENGRAM_PI_THINKING`（可省略；有寫才蓋過模型字串裡的 thinking，否則維持該等級或 `high`）、`ENGRAM_GROK_MODEL`（覆蓋 `grok_model`；都沒寫則用 `auto`）、`ENGRAM_GROK_CONTEXT`／`ENGRAM_GROK_REASONING_EFFORT`／`ENGRAM_GROK_FAST`（有值才送 param）。`CURSOR_API_KEY` 只放 process 環境。沒設時 SDK 用 `Cursor.auth.login()` 存下的 key，不讀 Grok CLI 登入。

## 為什麼 API 不會等 Pi 等到 timeout

Pi 可能跑數十秒到數分鐘。若 POST 同步 `await session.prompt()`，瀏覽器、反向代理、雲端 load balancer 常在 30–60s 斷線，但模型其實還在寫檔。

做法：

1. POST 只建 `{store}/jobs/{id}.json`（store 根，不進 `memories/`）並入列，**202** 立刻返回
2. 背景單一 worker 再跑所選 runner 的一輪 prompt（Pi：`createAgentSession`；Grok：`Agent.prompt`）
3. 客戶端 poll `GET /jobs/{id}`（本 UI 約每 1.5s）
4. 完成後再打對應 GET 重整畫面

這與「HTTP request timeout」解耦。重開 server 時，卡在 `running` 的 job 會標 `failed`（不保證半寫入回滾；distill 應寫完再移 pending）。
