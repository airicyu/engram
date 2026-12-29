# Changelog

版本真相：`version.md`（現行產品字串）＋本檔（已出貨摘要）。各版契約細節以 `docs/roadmap/X.Y.Z/` 為準。

---

## 0.20.1 — Distill 依內容把補記寫進真正日期（2026-12-29）

見 [0.20.1](docs/roadmap/0.20.1/INDEX.md)。

0.14.0 至 0.20.0 仍為 `in progress`。本版只出貨補記分日修正。

### Fixed

- Distill 先由模型把每則 pool 事件分到內容真正所屬的一天或數天，再寫對應 day 檔。`ts` 是送出時間。開頭 `D/M`、節日名或後文日期的補記不再因為送出日而寫進當天
- 本輪寫過的 day 仍依既有 chain gate 重寫已結束的週／月／年；當月、今年未過完仍不寫進行中月記、年記

### Changed

- Day id 不再由程式用 `ts` 當地日期或 `raw` 第一行恰好 `YYYY-MM-DD` 決定

---

## 0.13.0 — Pi 與 Grok 兩種 agent runner（2026-12-06）

見 [0.13.0](docs/roadmap/0.13.0/INDEX.md)。

### Added

- `ENGRAM_AGENT` 選擇 server 的 skill session runner。未設為 `pi`。`grok` 用 `@cursor/sdk` 在本機跑一輪 `Agent.prompt`，`cwd` 為倉庫根，並載入 `.agents/skills/`
- `ENGRAM_GROK_MODEL` 或 `workspace.yaml` 的 `grok_model`。都沒寫時 model id 為 `auto`。`GET /status` 增加 `agent` 與 `grok_model`
- 有值才送的 Grok 參數：`ENGRAM_GROK_CONTEXT`、`ENGRAM_GROK_REASONING_EFFORT`、`ENGRAM_GROK_FAST`
- 可選的 `ENGRAM_PI_THINKING`（`off`、`minimal`、`low`、`medium`、`high`、`xhigh`、`max`）。沒寫則沿用模型字串裡的等級，否則 `high`

### Changed

- Distill 與 ask 的編排留在 `server/worker/run.ts`。Pi session 在 `server/agent/pi.ts`，Grok session 在 `server/agent/grok.ts`
- 沒有 `CURSOR_API_KEY` 時不在呼叫前失敗，改為略過 `apiKey`，讓 SDK 使用 `Cursor.auth.login()` 存下的登入。該登入不是 Grok CLI 或 App 的登入

---

## 0.12.0 — Distill 一輪寫完，thinking 預設 high（2026-12-06）

見 [0.12.0](docs/roadmap/0.12.0/INDEX.md)。

### Changed

- Session A 只送一次 `engram-distill` prompt（store、當地今天、不要寫 asking）。不再核對缺檔，也不在同一 session 續跑
- Distill skill 分成順序主檔、`chain-prose.md`、`nodes.md`
- Server 的每次 Pi session 都傳 `thinkingLevel`，模型字串沒帶等級時為 `high`。0.11.0 的 explicit `low` 與未指定模型時不傳 thinking 不再適用
- 過期未來視 id 改由 `server/future-sight/index.ts` 的 `expiredFutureSightIds` 提供。`distill-gate.ts` 已刪

### Removed

- `server/store.ts`（改從 `server/vault/index.ts` 匯入）
- `scripts/seed-vip-pending.ts`

---

## 0.11.0 — 未指定模型時用 Pi 預設（2026-12-02）

見 [0.11.0](docs/roadmap/0.11.0/INDEX.md)。

### Changed

- `ENGRAM_PI_MODEL`、`PI_MODEL`、`workspace.yaml` 的 `pi_model` 都沒寫時，server 的 distill／ask 不再套 `openrouter/~deepseek/deepseek-flash-latest`，改用 Pi agent 自己的預設模型
- `GET /status` 的 `pi_model` 在未指定時為 `null`
- 新建立的 `workspace.yaml`（含 reset 與 `demo-engram-data`）不寫 `pi_model`。已有的那一行保持不變

---

## 0.10.0 — 本輪寫過的節點整段改寫（2026-12-02）

見 [0.10.0](docs/roadmap/0.10.0/INDEX.md)。

### Changed

- Distill 本輪有建立或更新的 node，Standing facts 與 Current situation 整段換掉：現況是一幅現在，穩定事實只留仍成立的 bullet。Identity／Relation 只在身分或關係有變時改。本輪沒寫的 node 不動

---

## 0.9.0 — 釐清一題一事實、未來視到期改寫、節點旁檔（2026-11-17）

見 [0.9.0](docs/roadmap/0.9.0/INDEX.md)。

### Changed

- 釐清題一題一個事實；有缺口時最多 5 題，沒有缺口則 0 題，並把原因寫進 `output.clarify_skip_reason`。不再為了湊滿 3 題而重跑
- 下一次 distill 必須把每份 `clarify/pending/` 移入 `history/`：`absorbed_at` 或 `dismissed_because`。半答只寫答到的事實
- `anchor_end` 早於今天的未來視條目由 distill 改寫（已發生、改期或放棄）；`GET /future-sight` 不再刪過期條目，只在 `swept_expired` 列出仍留在檔內的 id
- 條目 yaml 可有 `kind: dated | intent`

### Added

- `bun run nodes:sidecars -- --store <dir>`：預設 dry-run。`--yes` 才把缺的 `activity_score` 寫進主檔並刪 `score.yaml`；YAML mapping 的 `node.meta.yaml` 刪除，非 mapping 留下

---

## 0.8.0 — 進行中的週記，以及日記空洞（2026-11-17）

見 [0.8.0](docs/roadmap/0.8.0/INDEX.md)。

### Added

- 未結束的當週寫同路徑短稿，frontmatter `open: true`；該週結束後下一次 distill 整份收成並清掉 `open`
- 已結束月記跳過仍帶 `open: true` 的週稿，那些日子改讀 day
- Distill job 成功時寫 `output.missing_days`（本批 pool 日期首尾之間缺的 day）；不出釐清題，不進 vault
- Ask 讀到 `open: true` 的週檔時說明這是本週至今

---

## 0.7.0 — 節點別名、合併／刪除、Ask 點名（2026-11-17）

見 [0.7.0](docs/roadmap/0.7.0/INDEX.md)。

### Added

- Skill `engram-node`：使用者指名後合併或刪除 node，腳本改寫 chain／nodes／future-sight／pending 的 wikilink
- 主檔 frontmatter `aliases:`。Distill 沿用別名；既有空殼再碰到仍無事實則刪檔（本批 node-create 骨架同一輪留下）
- Ask：唯一命中才讀該主檔；多名只列 id；零命中明說

---

## 0.6.1 — `@` 新建節點意圖（2026-09-26）

見 [0.6.1](docs/roadmap/0.6.1/INDEX.md)。

### Added

- Mention composer：**新建節點**列 → `[@label](node-create:{id})` create chip（既有仍用 wikilink）
- `POST /events` 機械校驗：`invalid_mention_id`／`mention_create_exists`
- Distill／data-spec：create mentions **必須**建 node 主檔

---

## 0.6.0 — 殼收口、活躍分、匯入指引（2026-09-25）

見 [0.6.0](docs/roadmap/0.6.0/INDEX.md)。

### Added

- 側欄 **狀態燈**（`GET /status.queue`）、`.atmosphere`、job 時 `.stage-locked`
- `web/mention-composer.js`：`@` 節點 wikilink 發帖
- Node **`activity_score`** frontmatter（0–100）；`GET /nodes`／`GET /nodes/{id}`；節點詳情 UI
- Import：`nodes/{id}/score.yaml` → 合併 frontmatter

### Changed

- `docs/data-spec.md`、`docs/api.md`：活躍分與真人匯入檢查清單

### Deferred

- 尋問 scope 細節、distill 自動維護活躍分

---

## 0.5.0 — Import ＋ 記憶 UI 還原（2026-09-25）

離線 Engram → Lite 匯入（原 [0.4.0](docs/roadmap/0.4.0/INDEX.md) 範圍）與工作台記憶場景對齊 Engram（原 [0.5.0](docs/roadmap/0.5.0/INDEX.md) 範圍）。見各版 INDEX。

### Added

- `scripts/import-from-engram.ts`（`bun run import:engram`）、虛構 fixture／測試；`server/vault-embeds.ts` 匯入時 wikilink 正規化
- `GET /chain` 回 `items[]`（preview、週 `start`／`end`）；`listChainIndex`
- 記憶 UI：記憶鏈｜節點｜未來視、卡片列表、未來視分組、markdown 附圖（含 legacy `/api/attachments` 讀時）

### Changed

- `web/app.js`／`style.css`／`i18n.js`：記憶殼與鏈點選；日記圖 `max-width` 上限加大
- `docs/data-spec.md`、`docs/api.md`：匯入與附圖契約

### Deferred

- 側欄狀態燈、`@` mention、`.atmosphere` → **0.6.0**
- 節點活躍分 → **0.6.0**
- 入夢報告／dream review UI（非目標）

---

## 0.3.3 — Engram 對齊（讀寫契約）（2026-09-25）

週記 id、Unicode node、future-sight 與 Engram 0.40+ 同形；**無**離線 import。見 `docs/roadmap/0.3.3/`。

### Added

- `server/chain-time.ts`：week id `YYYY-Www-MMDD`；`GET /chain/week/{id}` 回 `start`／`end`；非法 id → `400 invalid_week_id`
- `server/node-id.ts`：node id 路徑安全（允許 Unicode）
- `server/future-sight.ts`：`GET /future-sight`（expire-only → `pending.jsonl`）；`/status` 計數
- UI：`#/memory/future`；記憶列表「未來視」分頁
- 測試：`chain-time`、`node-id`、`future-sight`、`graph` Unicode

### Changed

- Week 檔名：`memories/chain/weeks/…/YYYY-Www-MMDD.md`（demo 週檔已改名）
- `NODE_WIKILINK_RE`：`\1` 反照（alias 不污染 id）
- `docs/data-spec.md`、`docs/api.md`；ask／distill skills 讀寫 future-sight
- `AGENTS.md`：Lite 具 future-sight（仍無 dream／STM 雙軌）

### Non-goals

- Engram → Lite import script；clarify／dream 搬移；GET 時 upcoming↔longTerm 重分桶

---

## 0.3.2 — Store git（2026-09-21）

記憶庫根維護 local-only git：server 列舉之成功寫入（events、附件、釐清、distill job 完成、reset）後自動 commit；`jobs/` 不追蹤；git 失敗只 log。見 `docs/roadmap/0.3.2/`。

### Added

- `server/store-git.ts`（ensureRepo、commitStore、gitignore 合併）
- HTTP／job／reset 成功路徑掛鉤
- `server/store-git.test.ts`

### Changed

- `AGENTS.md`、`docs/data-spec.md`、`docs/api.md`：store git 行為

---

## 0.3.0 — 搜尋、釐清、附圖、節點圖、工作台殼（2026-09-20）

薄工作台用得到的面：關鍵字搜尋、釐清郵箱、一步上傳附圖、節點圖、左欄四景。沉澱仍 202 派 skill，無 dream report。見 [0.3.0](docs/roadmap/0.3.0/INDEX.md)。出貨紀錄補於後續版本已疊上之後；`version.md` 不回寫。

### Added

- `GET /search`；`memories/clarify/{asking,pending,history}`；`POST /distill` 兩次獨立 session（distill → clarify-generate，強制 3–5 題）
- `POST /attachments` 一步寫 `memories/_attachments/uploads/{日}/`；事件精確 `![[_attachments/uploads/…]]` 與 `attachments[]` 對稱校驗
- `GET /nodes/graph`；`web/` 左欄 `#/events` `#/seek` `#/clarify` `#/memory`

### Non-goals

- tmp 上傳、vision／HEIC、React／Vite、內建 cron、dream report

---

## 0.3.1 — Chain 日記文體質感（2026-09-21）

沉澱後的 day／week chain 契約補強：distill skill 獨立「Chain 文體」小節（書面語禁令、虛構 Day／Week 好壞例）、`docs/data-spec.md` 同義對齊、字串契約測。不改 server 文風引擎、不搬 dream 雙檔。見 `docs/roadmap/0.3.1/`。

### Changed

- `engram-distill` skill：文體規則與好／壞例
- `docs/data-spec.md`：書面語禁令；clarify asking 歸 clarify-generate（與 0.3.0 編排一致）

### Added

- `server/chain-prose-contract.test.ts`（skill／data-spec 字串契約）

---

## 0.2.0 — Obsidian vault＝`memories/`（2026-09-20）

記憶敘事與附圖目錄改到 `{store}/memories/`。Obsidian 開這一層。`jobs/` 與 `workspace.yaml` 留在 store 根。**不做**上傳 API、vision、完整 Engram store。見 `docs/roadmap/0.2.0/`。

### Changed

- `pool`／`chain`／`nodes` 路徑改為 `{store}/memories/…`
- Skills、reset、demo 庫、HTTP 讀寫跟新路徑
- 舊庫手移：`mkdir memories && mv chain nodes pool memories/`

### Added

- `{store}/memories/_attachments/uploads/`（目錄已定；embed 語法 `![[_attachments/uploads/{日}/{檔}]]`）

### Non-goals

- 上傳／tmp／housekeep API、vision、day ledger／`.summary.md`、`engram.workspace.yaml`、store git、dreams

---

## 0.1.0 — Skills 寫檔的個人記憶（2026-09-16）

Lite 基線：pi-agent skills 寫 pool／chain／nodes；可選 Bun UI。無 dream／approve／git／clarify。見 `docs/roadmap/0.1.0/`。

### Added

- ingest／distill／ask／reset skills；單檔 chain 敘事；可選 `POST /events`、`/distill`、`/ask`（後二者 202＋job）

### Non-goals

- Engram dream staging、approve、store git、clarify、future-sight
