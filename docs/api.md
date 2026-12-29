# HTTP API

預設 `http://127.0.0.1:8797`（`ENGRAM_PORT` 覆蓋 `.env` 的同名鍵，再落到 `8797`）。無 auth。

讀取型 GET **同步讀檔**，毫秒級。  
機械寫入（`POST /events`、上傳附圖、釐清 submit／delete／aside）**同步落檔**（不經 agent）。  
會呼叫模型的操作（`/distill`、`/ask`、`/ingest`）**一律 202 + job**。Runner 由 `ENGRAM_AGENT` 選擇（`pi` 或 `grok`，未設為 `pi`）。模型沒有 vault 工具；程式驗證回覆後寫檔。`ENGRAM_DEBUG` 開啟時，每次 agent `send` 以一行 JSON 寫入 `{store}/jobs/debug.log`，不寫進 job JSON。

**Store git（0.3.2）：** 下列操作**成功**結束後，server 可能在 `{store}` 根自動 `git init`（若尚無）並 **local commit**（單行 message `engram: …`；不含正文）。失敗只記 log，不改已成功 HTTP。**不** push。**不**含唯讀 GET。CLI `bun run distill` 與 `bun run ingest` 成功後也會 local commit。

**空讀：** 列表／搜尋／釐清／圖等「無資料」→ **200**＋該端點既定 JSON envelope，其集合欄為空陣列（如 `{ hits: [] }`、`{ items: [] }`、`{ nodes: [], edges: [] }`）。404 只給未知路由，或附件 path 消毒後檔不存在。釐清缺題 submit／delete → 200＋`present: false`（冪等，不是 404）。

契約細節以 [`docs/data-spec.md`](data-spec.md) 與各版 `docs/roadmap/X.Y.Z/INDEX.md` 為準（現行見 [`version.md`](../version.md)）。

---

## 讀取

| 方法 | 說明 |
|------|------|
| `GET /status` | `store_dir`、`timezone`、`agent`（`ENGRAM_AGENT`；未設為 `pi`；其他非空字串原樣返回，job 在 session 前失敗）、`pi_model`（未指定為 `null`，Pi session 用 Pi 全域預設）、`grok_model`（未指定為 `null`，Grok session 用 model id `auto`）、`queue` |
| `GET /pool` | `{ pending, archived }` 各為事件陣列（新→舊） |
| `GET /chain?level=day\|week\|month\|year` | `{ level, ids, items: [{ id, preview?, start?, end? }] }`（新→舊；`preview` 機械截取正文；週項含 `start`／`end`） |
| `GET /chain/{level}/{id}` | `{ id, present, markdown, path? }`。`level=week` 時 `id` 須為 `YYYY-Www-MMDD`（`MMDD`＝該 ISO 週週一）；非法 → **400** `invalid_week_id`。週詳情另回 `start`／`end`（`YYYY-MM-DD`，週一～週日），即使 `present: false` |
| `GET /future-sight` | `{ anchors: [{ id, zone, anchor_start, anchor_end, content }], swept_expired, future_sight_window_days, future_sight_upcoming_days }`。只讀 zone 檔，含已過期條目。`swept_expired` 是仍在檔內且 `anchor_end` 早於當地今天的 id。不刪條目、不 append pending、不為這次 GET 做 store git commit。改寫由 distill 做。UI：`#/memory/future` |
| `GET /nodes` | `{ nodes: [{ id, title, activity_score? }] }`（`activity_score` 0–100，無則省略） |
| `GET /nodes/{id}` | `{ id, present, markdown, activity_score? }` |
| `GET /nodes/graph` | `{ nodes: [{ id, title }], edges: [{ from, to }] }`。點＝現有 node；邊＝掃描 node 檔 wikilink，只保留兩邊都存在的點；無向去重（字典序小的當 `from`）。空庫 `{ nodes: [], edges: [] }`。**不**經 Pi |
| `GET /search?q=` | `{ hits: [{ path, snippet }] }`。`q` trim 後不可空否則 **400**。掃 `memories/chain/**/*.md`、`memories/nodes/**/*.md`、`memories/pool/pending.jsonl`；**不**掃 archived／jobs／clarify／`_attachments` bytes。大小寫不敏感子字串；最多 50 筆；空 hits 仍 200。`path` 相對 vault。**不**經 Pi |
| `GET /clarify/asking` | `{ items: [{ id, ts, markdown }] }`，新→舊；無題 200＋`items: []` |
| `GET /clarify/pending` | 同上 |
| `GET /attachments/file?path=` | 僅允許 `_attachments/uploads/{day}/{filename}`；正式檔 200＋對應 Content-Type；缺檔 **404** |
| `GET /jobs` | 近 50 筆 job 摘要 |
| `GET /jobs/{id}` | 完整 job |

---

## 操作

| 方法 | body | 行為 |
|------|------|------|
| `POST /events` | `{ "raw": "…", "attachments"?: [{ "path", "relationship" }] }` | **同步** append 一筆到 pending（機械：現在時間、原句當 `raw`、不拆筆、不寫 `note`）。`raw` 必非空。若有 embed 或非空 `attachments`，兩邊 path 集合須相等（見 data-spec）；否則 **400**。`raw` 內 `[@…](node-create:{id})`：id 非法 → **400** `invalid_mention_id`；id 已有 live node → **400** `mention_create_exists`。無圖 → 與 0.2 相同。**200** `{ event }` |
| `POST /attachments` | multipart 欄位 `file` | MIME 僅 jpeg／png／webp／gif；上限 10 MiB；寫入 `memories/_attachments/uploads/{當地日}/`（無 tmp）。**201** `{ path, day, filename }` |
| `POST /clarify/asking/{id}/submit` | `{ "answer": "…" }` | 寫答案、移到 `clarify/pending/`。缺檔 → 200＋`present: false`。非法 id → 400 |
| `DELETE /clarify/asking/{id}` | — | 移到 `history` 並標 dismissed。缺檔 → 200＋`present: false`。非法 id → 400 |
| `POST /clarify/aside` | `{ "raw": "…" }` | 在 `clarify/pending/` 新建 aside（`kind: aside`）；**不是** pool 事件。**200** `{ id, present: true }` |
| `POST /distill` | `{}` | 202 job → distill pipeline（與 UI 按鈕、crontab、`bun run distill` 同一寫入路徑） |
| `POST /ask` | `{ "q": "…" }` | 202 job → ask pipeline |
| `POST /ingest` | `{ "raw": "…" }` | `raw` trim 後空白 → **400** `missing_raw`，不入列。否則 **202** `{ job_id, status }`。模型回 JSON `events`；程式指定 id 並 append。回覆 `raw` 含合法 attachment embed、非法 `ts`、或 create-mention 檢查失敗 → job failed，不 append |

派工成功受理：**202** `{ job_id, status: "queued" }`，再 poll `GET /jobs/{id}`。  
`POST /events` 仍是機械一筆。要拆筆或寫 `note` 用 `POST /ingest` 或 `bun run ingest`。

佇列一次只跑一個 job。避免兩場 distill 搶寫同一批檔。

定時沉澱：**不要**在 process 內建 cron；系統 crontab 對 `POST /distill` 即可（與按鈕同一 worker）。

---

## Job 檔

`{store}/jobs/{id}.json`

```json
{
  "id": "job_…",
  "kind": "distill",
  "status": "queued",
  "created_at": "…",
  "updated_at": "…",
  "input": { "raw": "…" },
  "output": { "text": "…", "missing_days": ["YYYY-MM-DD"], "clarify_skip_reason": "…" },
  "error": null,
  "log": []
}
```

`kind`：`distill`｜`ask`｜`ingest`。  
`status`：`queued`｜`running`｜`completed`｜`failed`。  
`output.text` 始終是該次執行的文字。`ask` 完成時即回答正文。  
`distill` **成功**時另有 `output.missing_days`：本批 pool 裡可解析 `ts` 的當地日期，從最早到最晚（含首尾）之間、沒有 day 檔的 `YYYY-MM-DD`，升序。沒有可解析日期時為 `[]`。失敗的 job 不寫 `missing_days`。`ask` 與 `ingest` 沒有這個欄位。Session B 新建 0 題且 `skip_reason` trim 後非空時，成功的 distill job 另有 `output.clarify_skip_reason`。程式丟棄完全重複的回覆題；若回覆有 1–5 題且去重後為 0，成功 job 的 `output.clarify_skip_reason` 為 `duplicate questions already asking or pending`，不要求模型 `skip_reason`。寫了 1–5 題，或 Session A 開始前沒有 pool／clarify work 而沒跑 Session B 時，不帶這個欄位。尋問 UI 可列近 20 筆 `kind===ask` 且終態的摘要（題目用 `input.q`），點選展示 `output.text`，**不**重跑。
