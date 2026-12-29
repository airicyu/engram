# 記憶庫規格

根目錄由設定指定，**不**再預設為倉庫內 `data/`。

優先序：

1. 環境變數 `ENGRAM_STORE_DIR`
2. 倉庫根 `.env` 的 `ENGRAM_STORE_DIR`（gitignored；見 `.env.example`）
3. 預設 `./demo-engram-data`（相對本倉庫根）

HTTP 埠同樣：`ENGRAM_PORT` → `.env` 的 `ENGRAM_PORT` → `8797`。

本倉庫附帶的 `demo-engram-data/` 是可提交的**虛構**示範庫；未設時即用此路徑。自己的記憶請在 `.env` 或環境變數把 `ENGRAM_STORE_DIR` 指到倉庫外（例如 `./../engram-data`）。**VIP：** 嚴禁把 personal private 真人真事寫進 `demo-engram-data/` 或任何 testing／fixture（見根目錄 `AGENTS.md`）。

相對路徑一律相對本倉庫根目錄解析。記憶庫內：

```
{store}/                          # ENGRAM_STORE_DIR
├── workspace.yaml                # 不進 vault
├── jobs/
│   └── {job_id}.json             # 僅 server 派工；不進 vault（對齊 Engram 的 dreams/）
└── memories/                     # Obsidian vault（開這一層，不要開 store 根）
    ├── _attachments/
    │   └── uploads/YYYY-MM-DD/   # 附圖；embed：![[_attachments/uploads/{日}/{檔}]]
    ├── clarify/
    │   ├── asking/               # 待人答（clarify-generate 新建；distill 不寫）
    │   ├── pending/              # 已答／aside，等下次 distill 吸收
    │   └── history/              # 已吸收或 dismissed
    ├── pool/
    │   ├── pending.jsonl         # 尚未沉澱
    │   └── archived.jsonl        # 已沉澱（審計；可空）
    ├── chain/
    │   ├── days/YYYY-MM/YYYY-MM-DD.md
    │   ├── weeks/YYYY-MM/YYYY-Www-MMDD.md
    │   ├── months/YYYY/YYYY-MM.md
    │   └── years/YYYY.md
    ├── future-sight/
    │   ├── upcoming.md              # 近端錨點（zone 檔，見下）
    │   └── longTerm.md
    └── nodes/
        └── {id}/{id}.md
```

合法但無檔 → 視為空，不當作錯誤。

舊庫若 `chain`／`nodes`／`pool` 仍在 `{store}/` 根下，移進 `memories/` 即可；`jobs/` 與 `workspace.yaml` 留在 store 根。

**自舊記憶庫匯入（0.4.0+）：** 離線 `bun run import:engram --from <source-store> --to <store>`（預設 dry-run；`--yes` 寫入；目標已有記憶內容需 `--force`）。來源唯讀；**禁止** `--to` 指到來源庫或與來源共用一庫。**檢查清單：** 新空 `--to` 目錄 → dry-run 看 log → `--yes` 寫入 → 設定 `ENGRAM_STORE_DIR`（或 `.env`）→ 開 UI 驗 chain／nodes／pool／附圖；`nodes/*/score.yaml` 會合併為主檔 `activity_score` frontmatter。轉換細節見 `docs/roadmap/0.4.0/docs/how.md`。

Obsidian 開 `{store}/memories/`。`[[nodes/…]]` 與 `![[_attachments/uploads/…]]` 都相對這一層，圖與日記同庫可見。

---

## `workspace.yaml`

```yaml
timezone: Asia/Hong_Kong
memory_language: zh-Hant   # zh-Hant | zh-Hans | en
# pi_model: 可省略。有寫才覆寫 Pi 預設；可被 ENGRAM_PI_MODEL／PI_MODEL 覆蓋。未設 ENGRAM_PI_THINKING 時，Pi session 的 thinkingLevel 用模型字串自帶等級，否則 high
# grok_model: 可省略。有寫才覆寫 Grok 的 auto；可被 ENGRAM_GROK_MODEL 覆蓋。Grok session 不傳 thinking 參數（log：thinking sdk-default）
future_sight_window_days: 365   # 可省略；可被 ENGRAM_FUTURE_SIGHT_WINDOW_DAYS 覆蓋
future_sight_upcoming_days: 30  # 可省略；可被 ENGRAM_FUTURE_SIGHT_UPCOMING_DAYS 覆蓋
```

發生日時一律用此 timezone 解讀／寫入 offset。  
`pi_model` 省略、且沒有 `ENGRAM_PI_MODEL`／`PI_MODEL` 時，Bun server 的 Pi runner 用 Pi 全域預設（`~/.pi/agent/settings.json`）。有寫才只影響 Pi runner；終端機直接跑 `pi` 仍用那份全域設定。  
`grok_model` 省略、且沒有 `ENGRAM_GROK_MODEL` 時，Grok runner 用 Cursor model id `auto`。`ENGRAM_GROK_CONTEXT`、`ENGRAM_GROK_REASONING_EFFORT`、`ENGRAM_GROK_FAST` 有寫才送進 `model.params`（對應 `context`、`reasoning_effort`、`fast`）；空白或未設就略過該參數。`fast=false` 是 non-fast。`ENGRAM_AGENT=grok` 時，process 環境有 `CURSOR_API_KEY` 就用它（不讀倉庫 `.env`）。沒有時 SDK 用 `Cursor.auth.login()` 存的 key（`~/.cursor/sdk/auth.json`），不讀 Grok CLI 的登入。

---

## 事件 pool

`pending.jsonl`／`archived.jsonl`：一行一個 JSON 物件，**UTF-8**，唯附加為主；沉澱時允許 **整檔重寫** `pending.jsonl`（留下未處理列）並把已處理列 **append** 到 `archived.jsonl`。

```json
{
  "id": "evt_20260916_a1b2c3",
  "ts": "2026-09-16T22:10:00+08:00",
  "raw": "使用者原句",
  "note": "可選：ingest 梳理後的一句話",
  "attachments": [
    {
      "path": "_attachments/uploads/2026-09-16/menu.png",
      "relationship": "當日菜單"
    }
  ]
}
```

| 欄位 | 規則 |
|------|------|
| `id` | `evt_` + 日曆日 `YYYYMMDD` + `_` + 6 位小寫字母數字。同檔內唯一 |
| `ts` | RFC3339，含 timezone offset |
| `raw` | 原輸入，不要丟。可含精確 `![[_attachments/uploads/{日}/{檔}]]`（禁 `|alias`）。**提及：** 既有節點用 `[[nodes/{id}/{id}\|顯示名]]`；使用者明確要新建的用 `[@label](node-create:{id})`（`id` 允許 Unicode 字母數字與 `._-`；禁空白／`/`／`\`）。裸 `@文字` 不算提及。 |
| `note` | 可省略。梳理、分段、標主題時寫在這裡，不要改寫 `raw` 到認不出原句 |
| `attachments` | 可省略或空陣列（與無圖的 0.2 相同）。非空時每項 `path`（vault 相對、形如 `_attachments/uploads/{日}/{檔}`）＋`relationship`（trim 後非空）。**對稱：** 若 `raw` 含任一合法 embed，或本陣列非空，則 embed path 集合與 `attachments[].path` 集合必須相等（順序不論；重複先集合正規化）。缺漏、缺檔、`|alias`、非法 path → 寫入端拒絕 |

**ingest pipeline：** `POST /ingest` 或 `bun run ingest` 把一次輸入梳理成 1～N 筆，由程式指定 id 後 append 到 `memories/pool/pending.jsonl`。不要寫 chain／nodes。**不要**新建釐清題（生題由 program 在 distill 之後另開 clarify-generate 呼叫）。`POST /events` 仍是機械一筆。

**distill pipeline：** 程式快照本批 pending 與 clarify。每次先處理 `memories/clarify/pending/`。能寫成事實的答案／aside 寫進相關 chain／nodes，frontmatter 加 `absorbed_at` 後移到 `clarify/history/`。不能寫成事實的，不發明正文，只加 `dismissed_because` 後移到 `history/`。半答只寫答到的事實，仍算吸收。然後處理本批 `memories/pool/pending.jsonl`：先由模型把每則事件分到內容真正所屬的一天或數天，程式核對 event id 與 `YYYY-MM-DD` 後寫入那些 day 檔，再寫 chain／nodes，把那些列移到 `archived.jsonl`，再做磁碟檢查。`ts` 是送出時間。補記是正常輸入；模型依內容感知發生日，不把送出日當成發生日。**不要**在 distill 寫 `clarify/asking/`。讀事件 `attachments[].relationship`（無則當「本則附圖」）。pool day write 之後，程式從該日事件收集合法 attachment path，把缺少的精確 embed `![[_attachments/uploads/{day}/{file}]]` 補進 day 檔；禁止發明 path。模型不得聲稱看見像素。**Create mentions（0.6.1）：** 本批 pending `raw` 內每個 `[@…](node-create:{id})` **必須**建立（若尚無）對應 node 主檔。pool、clarify、future-sight 的 day write 之後，程式把該 day 檔裡每一個合法 `[@label](node-create:{id})` 改成 `[[nodes/{id}/{id}|label]]`；非法 id 留原 token。模型沒有 vault 工具，只回 markdown 或 JSON。回覆未通過該次呼叫的格式檢查時，程式在同一 session 把格式錯誤送回模型，直到回覆通過。

**ask pipeline：** 程式讀近 30 個當地日的 day 檔、當週 week（若存在）、最新 month、最新 year、`memories/pool/pending.jsonl`、`memories/future-sight/upcoming.md` 與 `longTerm.md`。週檔若有 frontmatter `open: true`，程式在模型回答前加上一句，說明那是本週至今的短稿；多名命中只列 id 的路徑不加這句。問題點名節點時，只比對各 node 的 id、frontmatter `aliases` 與第一個 H1：**唯一命中**才把該主檔全文貼進 prompt；多名命中只列 id、不呼叫模型；零命中則說明沒有對上的節點。不讀未命中的 node 正文，不讀 `archived.jsonl`，**不讀 `clarify/`**。已沉澱敘事以鏈為準；被點名的主檔補上鏈會壓掉的穩定事實。

---

## Memory chain

| 層 | id | 路徑 |
|----|----|------|
| day | `YYYY-MM-DD` | `memories/chain/days/YYYY-MM/YYYY-MM-DD.md` |
| week | ISO week id `YYYY-Www-MMDD`（`Www`＝ISO 週序；`MMDD`＝該週**週一**月日，無連字號；週一～週日） | `memories/chain/weeks/YYYY-MM/{week_id}.md`；`{YYYY-MM}`＝週一所在日曆月。`MMDD` 與 ISO 週一不符 → 非法 id（對齊 Engram） |
| month | `YYYY-MM` | `memories/chain/months/YYYY/YYYY-MM.md` |
| year | `YYYY` | `memories/chain/years/YYYY.md` |

每層**一個** markdown 檔＝該期敘事（無 ledger／summary 雙檔，無 patch 註記）。

- **已存在：** 讀舊稿，吸收新事件後**整份取代**（不是檔尾 append 流水帳，也不是把舊文與新句拼接成合訂本）。
- **不存在：** 新建完整敘事。
- 正文語言跟 `memory_language`。`zh-Hant`＝**繁體中文書面語**（完整句子、自然日記散文）；**禁止**口語粵語、聊天腔、網路梗寫進 chain 正文。
- **第一個標題行必須是 `##` 題材**。進行中的週記可以在標題前加 YAML frontmatter（見下）；其餘 chain 檔不要用日期／週號當頁脊（禁止 `# 2026-09-16`、禁止週一→週日目錄）。模型回覆若在第一個 `##` 之前有旁白，程式丟掉該前綴；`##` 黏在同一行後面時，從該 `##` 切開。整份回覆沒有 `##` 則失敗。Day／week／month／year 的 prompt 最後再貼一次：只回 chain markdown、第一行必須是 `##`、不要旁白。

### 分題材、寫成文（對齊 Engram chain 敘事）

**外層＝生命線**（一個 `##`＝一條線或同一主題的弧）。標題由內容長出，約 2–8 字；禁止固定套 `工作`／`家庭`，禁止用逗號把無關線併進同一標題。

**內層＝自然段落。** 預設一事（或同一時間弧的一拍）一段；同一 `##` 下可多段。只把**同一條弧**熔成連續散文。禁止用分號／逗號把無關小事接成一段牆。完整句子，不是專名清單。寫 chain 時**不要**寫過程旁白（例如「已寫入」「Writing the summary」）。

日有 ≥2 條有內容的線 → ≥2 個 `##`。週／月／年常見 2–4 節（薄時段可 1 節）；**節的排序＝對該時段的重要性**，不是日曆順序。節內才按時間早→晚。

| 層 | 要回答的問題 | 預設留 | 預設省略（留給更低層） |
|----|----------------|--------|------------------------|
| day | 這天發生了哪些有內容的事？（可多則、可不相干） | 具體情節：誰、何處、重要數字／鐘點、當天感受一句 | 尚未發生的週回顧；把無關線焊在一起 |
| week | 這週**重心**是哪幾條線？ | 轉折、決定、會影響後續的事、一兩筆有意味的日常 | 菜單、完整地址、每次運動分鐘、**每一**版號（可寫成「本週連發 …」） |
| month | 這個月的**節奏**與轉折 | 上旬／中旬／下旬走向、線與線的關係 | 單日店名＋菜名、週層鐘點表、版號逐日清單 |
| year | 這年被什麼定義 | 季節或上／下半年通過線 | 月層段落複述、專案每次小版本 |

週／月／年**必須取捨**：下層有的不必都出現。把七篇日文串成週記＝失敗寫法。省略不是刪記憶——日檔仍在。

時間錨：日＝當天情節自明；週＝週一／週末／`YYYY-MM-DD`；月＝上旬／下旬；年＝季節或月份。禁止無指涉的「這天／今日」。

wikilink：該 `##` 節**第一次**提到已存在（或本批新建）的 node 用 `[[nodes/{id}/{id}|顯示名]]`；同節後文口語名即可。不發明路人 link。整拍省略則 link 也省略。程式改寫 create token 不受這條第一次提及約束。本輪寫過的 chain 檔，由程式在 node 寫入之後，把已知 node 的獨特 id、第一個 H1、或 alias 的第一次提及改成該 wikilink。模型可寫口語名。

```markdown
## Acme 限流

早上與 [[nodes/alice/alice|Alice]] 開會，[[nodes/acme/acme|Acme]] 的 API 仍回 429。下一步仍是對齊配額，不是另開一條產品線。

## 其餘

（僅當確有第二條線才另開節；不要為了湊結構空寫。）
```

### 何時寫 day／week／month／year

「現在」＝`workspace.yaml` 的 timezone 下的**當地日曆日**（真實時鐘；無虛擬鐘）。

| 層 | 何時寫／整份更新 |
|----|------------------|
| **day** | **必寫。** 模型依每筆事件內容感知的發生日。`ts` 是送出時間，不是發生日的唯一依據。補記寫入真正所屬的那一天，不當成今天。本輪寫過的 day 再依下表決定是否重寫 week／month／year。 |
| **week** | 該 ISO 週**已結束**（當地今日 **晚於** 該週星期日），且本輪寫了該週的日檔，或 `endedOpenChain` 列出該 id 時整份收成並刪掉 `open`。尚未結束、且本輪寫入的日期落在當週時，寫**同一路徑**的短稿，frontmatter 僅以 `open: true` 為機器標記；第一個標題仍是 `##` 題材。 |
| **month** | 該月已結束，且本輪寫了該月的日檔、重寫了與該月重疊的已結束週記，或 `endedOpenChain` 列出該 id。寫月記時跳過 `open: true` 的週檔，那些日子改讀 day。當月尚未過完時不寫。`POST /distill` 不解析「寫這個月」。 |
| **year** | 該年已結束，且本輪寫了該年的日檔、重寫了該年已結束的月記，或 `endedOpenChain` 列出該 id。優先讀月記，不讀進行中週稿。今年尚未過完時不寫。 |

順序：先寫本批碰到的 **day** → 再寫碰到的**進行中週**短稿，以及「已結束或被點名」的週（讀該週**全部**已有日檔，不只本批；月記來源要跳過 `open: true` 的週檔）→ 同理 **month**（優先讀已收成的重疊週記；沒有再靠日檔）→ 同理 **year**（優先月記）。

進行中的月／年：**不要**為了這次 distill 新建或改寫。日檔照寫。進行中的週：寫同路徑短稿（`open: true`）。程式用 `endedOpenChain` 列出已結束且檔上仍有 `open: true` 的 week／month／year。週的結束是星期日早於今天，月是 `YYYY-MM` 早於今天的月份，年是年份早於今天的年份。列出的 id 整份收成，不要求本批事件落在該段。程式在寫入 rollup 時加上或剝掉 `open: true`。取捨後去掉「至今」與過程旁白。

缺日不進 vault。本批 `pool/pending.jsonl` 可解析 `ts` 的當地日期從最早到最晚，中間沒有 day 檔的日期只出現在該次 distill job 的 `output.missing_days`（見 `docs/api.md`）。不為此新建釐清題。

本版不掃 vault 補寫更早缺漏的週／月／年檔。未結束的週照上表寫短稿。未結束的月、年不寫。

---

## Nodes

路徑：`memories/nodes/{id}/{id}.md`。Vault 內 wikilink 仍寫 `[[nodes/{id}/{id}|顯示名]]`（相對 `memories/`）。

可選 YAML frontmatter：

- **`activity_score`**（整數 0–100）：供 UI 顯示活躍分；**distill 不維護**。自 Engram 匯入時，若來源有 `nodes/{id}/score.yaml`（`score:` 或 `activity_score:`），import 腳本機械合併進主檔 frontmatter。
- **`aliases`**（字串清單）：其他 id 或顯示名。同一實體只留一份主檔。`writeNodeFile` 寫入 node 主檔時，程式保留該檔既有 aliases，並聯集回覆 frontmatter 裡的 aliases。合併由 `bun run node -- merge` 在使用者指名後寫入：程式把主檔舊 aliases、從檔舊 aliases、回覆 aliases、從檔 id、以及從檔第一個 H1（trim 後非空時）寫進主檔 aliases，再用腳本改寫 wikilink（`memories/chain/`、其他 node、`future-sight/`、`pending.jsonl`）。不改 `clarify/`，不改寫 `archived.jsonl`。不留 `merged_into` 指針。

**刪除／空殼：** 使用者指名刪除，或 distill 在 nodes 回覆寫入之後，對 job 開始時已存在、不是本批 `node-create`、本輪寫過、且 Standing facts 與 Current situation 在 trim 後皆空的 node，同一腳本把 wikilink 改成純文字並刪目錄。模型 `delete` 陣列可為空；若列出 id，仍須通過同一組存在、非本批 create、且兩段皆空的檢查，否則 job 失敗。本批 `node-create` 新建的骨架同一輪不刪。本輪寫過或本批 `node-create` 的 node，若與另一份 live node 共用完全相同的 id，或 trim 後長度至少 2 且大小寫不敏感相同的第一個 H1 或 alias，job 失敗。程式不因此合併兩份 node。id 只與另一份 id 做完全相等比對；H1 與 alias 只與另一份 H1 或 alias 做大小寫不敏感比對。

`id`：目錄名＝主檔名＝wikilink 兩段 path。**允許 Unicode**（含中文）；禁止 `/`、`\`、`..`、空字串（對齊 Engram）。新建時仍建議英文 kebab／拼音以利 URL，非硬性。

主檔建議四段（可缺，但新建時盡量齊）：

```markdown
# 顯示名

## Identity

這是誰／什麼。

## Relation

與其他節點的關係。可用 `[[nodes/alice/alice|Alice]]`。

## Standing facts

仍成立的穩定事實。一條一個 bullet。

## Current situation

一幅現在（完整句子），不是多段日期快照。
```

**distill：** 事件裡反覆或重要的人／專案／概念 → 新建或更新。不要為一次性瑣事開 node。本輪有寫的 node，Standing facts 與 Current situation 整段換掉，不要在舊文下再加「截至某日」。現況收成一幅現在：一次性事件、版本號、菜單可以離開這段（細節留在 chain）；仍描述現在的句子留著，除非被這份 node 裡較晚的主張、本輪 pool 事件、或本輪吸收的釐清推翻。穩定事實只留仍成立的 bullet，同一事實合併，被上述三者推翻的才刪；不要只為了變短而刪。不要拿另一份日檔單獨證明某句現在已不成立，或單獨刪掉仍成立的 bullet。Identity／Relation 只在身分或關係有變時改。本輪沒寫的 node 不動。

---

## Future-sight（未來視）

路徑：`memories/future-sight/upcoming.md`、`memories/future-sight/longTerm.md`（對齊 Engram 0.40+；**無** per-id `active/` 檔）。

每檔＝zone frontmatter＋多個 `## {id}` 區塊。每區塊：`## {id}` → fenced `yaml`（`anchor_start`／`anchor_end`）→ 正文段落。例 id：`fs-example-deadline`。

| 規則 | 說明 |
|------|------|
| `id` | `[a-zA-Z0-9][a-zA-Z0-9_-]{0,127}` |
| `anchor_start`／`anchor_end` | `YYYY-MM-DD`，含起迄；`anchor_end`＜當地今日 → 過期，留給 distill 改寫 |
| `kind` | `dated` 或 `intent`。缺欄時：起迄同一天視為 `dated`，否則 `intent`。改寫時寫回 |
| zone | `upcoming`＝近端檔；`longTerm`＝較遠檔（**不**在 GET 時自動重分桶；distill pipeline 依模型 JSON 改寫條目） |

**`GET /future-sight`：** 只讀。不刪過期條目、不寫 pending。`swept_expired` 是仍在檔內且 `anchor_end` 早於當地今天的 id。詳見 `docs/api.md`。

**ask：** 可貼兩個 zone 檔（與 chain、pending 並用）。**distill：** `anchor_end` 早於今天的條目必須改寫（已發生、改期、或放棄）；`intent` 不因窗口結束而標成完成或失敗。沒有證據不要寫成已發生。句子進 day，不在 zone 留 `## Closed`。

---

## Clarify（釐清）

路徑：`memories/clarify/{asking,pending,history}/{id}.md`。

| 規則 | 說明 |
|------|------|
| `id` | `cla_`＋當地 `YYYYMMDD`＋`_`＋6 位小寫字母數字；檔名＝`{id}.md` |
| frontmatter | 至少 `id`、`ts`（RFC3339）。aside 另必含 `kind: aside` |
| asking | 待人答；**只** distill 之後的 clarify-generate 呼叫新建。一題一個能寫進某個 day 或 node 的事實。有可問缺口時 1–5 題，5 是上限；沒有缺口時 0 題並在 job 寫一句原因。程式在寫 asking 之前丟棄與 asking／pending 題幹 trim 後完全相同的回覆題，以及同一回覆裡較後的完全相同題。回覆有 1–5 題且全被丟棄時，job 成功、不新建 asking，並寫 `clarify_skip_reason` 為 `duplicate questions already asking or pending`。distill **不**寫 asking |
| pending | 已答（submit 寫入 `## Answer` 後移入）或 aside 直接新建；下一次 distill 必須移走。aside **不是** pool 事件 |
| history | Distill 吸收：frontmatter `absorbed_at`（RFC3339），沒有 `dismissed_because`。Distill 捨棄：`dismissed_because` 為 trim 後非空的短句，沒有 `absorbed_at`。`DELETE /clarify/asking/{id}` 仍只寫 `dismissed: true`，不走這兩個鍵 |

Ingest／`POST /events`／server **不**生成問題。Ask **不**讀本目錄。Keyword `GET /search` **不**掃 `clarify/`。

## Attachments

實體：`memories/_attachments/uploads/{YYYY-MM-DD}/{filename}`（**無 tmp**）。  
上傳：`POST /attachments` multipart `file`；MIME 僅 `image/jpeg`｜`image/png`｜`image/webp`｜`image/gif`；上限 10 MiB；檔名單一段、禁 `..`／`/`；衝突則 `{stem}-{HHmmss}-{rand6}.ext`。  
讀取：`GET /attachments/file?path=` 僅允許上款 path 形。  
Chain／事件／node 正文引用附圖時，**持久化**只用精確 `![[_attachments/uploads/{日}/{檔}]]`（相對 `memories/`；不要含 `|alias`），以便 Obsidian 與 Engram 同形。各層只重複同一路徑，不複製檔案。Server **不**組 Engram 式 appendix；關係只存在事件 `attachments[]`。

**禁止**把 `![](/api/attachments/file?path=…)` 或 `![](/attachments/file?path=…)` 寫進 vault（那是 Engram UI 讀時轉換）。`writeChainFile` 與 `writeNodeFile` 落檔前把合法 HTTP attachment URL 正規化成 `![[_attachments/uploads/{day}/{file}]]`。Distill／ingest 只寫 wikilink；自 Engram 匯入時腳本會機械轉回 wikilink（`server/markdown/embeds.ts`）。Web UI 讀正文時可暫時相容 legacy URL，但出檔應正規化。

## 搜尋範圍（機械 `GET /search`）

掃 `memories/chain/**/*.md`、`memories/nodes/**/*.md`、`memories/future-sight/*.md`、`memories/pool/pending.jsonl`（正文／`raw`／`note`）。**不**掃 `archived.jsonl`、`jobs/`、`clarify/`、`_attachments` bytes。詳見 `docs/api.md`。

## 節點圖（機械 `GET /nodes/graph`）

點＝現有 node id；邊＝各 `nodes/{id}/{id}.md` 內指向其他現存 node 的 wikilink（無向去重）。**不**經 Pi、**不**用 score。詳見 `docs/api.md`。

## Store git（0.3.2）

- Git 根＝**store 根**（`ENGRAM_STORE_DIR`），**local only**（預設無 remote；文件不建議 push 私人 store）。
- **觸發：** server 機械寫入或 distill／ingest job **成功終態**、CLI distill／ingest 成功、reset skill 成功清空後，program 呼叫 `commitStore`。
- **追蹤：** `memories/`、`workspace.yaml`（若存在）。**忽略：** `jobs/`、OS 垃圾（store 根 `.gitignore`）。
- **失敗：** 業務已成功則不回滾；git 失敗只 log。
- Message 形如 `engram: event evt_…`（禁止正文）。

## Jobs（僅 server）

`{store}/jobs/{job_id}.json`：HTTP 派工狀態。欄位見 `docs/api.md`。CLI **不必**寫這裡。不要把 jobs 放進 `memories/`。

`ENGRAM_DEBUG` 為 `1`、`true`、`yes` 或 `on` 時，每次 agent `send` 把一行 JSON 追加到 `{store}/jobs/debug.log`。每行是一個物件：`ts`、`kind`、`prompt`，以及 `reply` 或 `error`。prompt／reply 內的換行以 JSON 字串保存，所以一則 message 仍是一行。該檔可含 vault 正文，不進 `memories/`，也不寫進 job JSON 或終端。未設或其他值則不寫。
