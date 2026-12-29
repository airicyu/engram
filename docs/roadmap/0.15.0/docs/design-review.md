# Design review — 0.15.0 Close the program-writer surface

- 日期：2026-12-22（Asia/Hong_Kong）
- 輪次：**第 3 輪複審**
- 角色：設計審查（不改 INDEX／HOW／reasoning／HANDOFF／程式；不以本檔當已定案）
- 對照基準：[`../INDEX.md`](../INDEX.md) 已定案＋驗收；HOW [`how.md`](./how.md)；WHY [`reasoning.md`](./reasoning.md)；[`../HANDOFF.md`](../HANDOFF.md)。上一版 [`../../0.14.0/INDEX.md`](../../0.14.0/INDEX.md)（`in progress`）。backlog 無未排程構想檔；[`../../backlog/INDEX.md`](../../backlog/INDEX.md) 只指向本版。
- 現行程式抽樣：`server/pipeline/distill.ts`、`server/pipeline/` 其餘檔、`server/worker/run.ts`、`web/i18n.js`、`web/app.js`、`.agents/skills/roadmap-version/prompts.md`、`.agents/skills/roadmap-version/SKILL.md`、`.env.example`、`server/test/shell-ui.test.ts`、`.agents/skills/engram-distill/scripts/open-chain.ts`、`docs/architecture/orchestration.md`、`docs/data-spec.md`、`docs/api.md`、`docs/code-design-principles.md`、`AGENTS.md`
- **總評：** 提案可行。本版仍是 0.14.0 之後的收口，不翻轉寫入者。與現行硬契約（程式寫 vault、模型回正文且無 vault 工具、無 dream staging／approve／report UI、無 setup wizard）可以並存。上輪已關的 H1、M1–M7、L1–L5 仍寫在 INDEX／HOW／HANDOFF。上輪仍開的 M8 已寫進 INDEX 第 9 條與 HOW Tests，本輪關閉。無未關閉 HIGH。無應修 MEDIUM。待拍板為空。非目標寫清。`HANDOFF.md` 已存在且含 paste-ready。審查門檻**通過**。現碼仍留舊 skill 文案、舊審查 prompt、以及未拆的 `distill.ts`，屬未實作，不是設計 HIGH。

本審查以現行 `AGENTS.md` 與 0.14.0 INDEX 為產品硬契約。`.agents/skills/roadmap-version/prompts.md` 仍寫「skills 寫 live memories」，那是本版要改的 leftover，不是本輪審查自己的硬契約。

## Findings（本輪）

關閉＝已寫進 INDEX／HOW／HANDOFF；仍開＝契約仍分叉；非阻擋＝記錄即可。舊 ID 不重編。

### HIGH

#### H1 — 審查 prompt 只改硬契約段，HIGH 例示仍把程式管線當違規 — **關閉**

本輪核對：INDEX 第 7 條仍寫 `prompts.md` 設計審查 prompt 整段（含硬契約段與 HIGH 例示）改成：程式寫 vault；模型回正文且無 vault 工具；無 dream staging、approve、或 report UI；無 setup wizard。程式管線允許。TypeScript 日記文體評分器不允許。HIGH 例示不得再把 distill 寫成 server 管線當成違規。HOW Review prompt 仍點名同一檔裡的硬契約段與 HIGH 例示句。驗收仍寫該 prompt 與 `SKILL.md` 停止條件允許 program pipeline，並仍禁止模型寫 vault、dream／approve、以及 prose grader。三處同一答案。不重開。

### MEDIUM

| ID | 本輪 | 依據 |
|----|------|------|
| M1 | 關閉 | INDEX 第 7 條與驗收仍點名 `SKILL.md` 停止條件：改成模型寫 vault、或搬入 dream report／approve，才停。HOW Review prompt 同一句。 |
| M2 | 關閉 | INDEX 第 3 條與 future-sight 驗收仍寫兩種語系，並給出完整句子。HOW Copy 仍有 zh-Hant 與 en 兩句全文。 |
| M3 | 關閉 | INDEX 第 9 條與 HOW Tests 仍要求同時斷言新句要點與舊句消失：ask lead 寫程式可附上一份被點名的 node 檔；future-sight lead 寫此頁列出錨點、不改寫。 |
| M4 | 關閉 | INDEX 第 4 條、HOW Copy、以及 search 驗收仍同一句：兩種語系拿掉 Pi 名，並保留讀檔、不派模型工作。HOW 仍給兩句全文。 |
| M5 | 關閉 | HOW Distill split 仍寫死：只被單一階段用的函數跟該階段走；兩處以上用的留在 `distill.ts` 或既有 `files.ts`／`gate.ts`；不新開 `utils/`。 |
| M6 | 關閉 | HOW Browser 仍寫：`#/memory` future-sight lead 是 `sr-only`，以 i18n 字串與 DOM 文字為準，不要求改成可見段落。 |
| M7 | 關閉 | INDEX 第 8 條與驗收仍寫：拆檔後 `docs/architecture/orchestration.md` 的 Session A 錨點列出 `distill.ts` 與第 5 條五個 sibling 檔。 |
| M8 | 關閉 | INDEX 第 9 條已寫：同一契約測斷言兩種語系的 search lead 不再點名 Pi，且仍寫 search 是讀檔、不派模型工作。HOW Tests 同一句，並寫明不只測 Pi 名消失。search 驗收、第 4 條、HOW Copy 全文與第 9 條同一答案。只測 Pi 名消失已不能過第 9 條。 |

### LOW

| ID | 本輪 | 依據 |
|----|------|------|
| L1 | 關閉 | INDEX 文件地圖仍列 `HANDOFF.md`。 |
| L2 | 關閉 | INDEX 錨點仍列第 5 條五個 sibling 檔。 |
| L3 | 關閉 | 驗收仍含 search lead 兩種語系，以及 `.env.example` 點名 distill、ask、ingest。 |
| L4 | 關閉 | 產品句仍寫 code 行、上限 400。 |
| L5 | 關閉 | `HANDOFF.md` 仍有錨點清單與完成檢查，並含 paste-ready。 |
| L6 | 仍開 | `#/events` 送出鈕的 `data-action` 仍叫 `ingest`，實際 `POST /events`。第 1 條只要求仍走 `POST /events`。不改行為。不擋。 |
| L7 | 仍開 | `events.tab_consolidate` 與 `distill.title` 仍寫「沉澱入夢」。`distill.lead` 已寫沒有 dream report。本版已定案沒把這兩個標籤列入收口。不擋主路徑。 |
| L8 | 仍開 | `server/pipeline/pipeline.test.ts` 為 395 code 行、總行 417。本版若為拆檔補測，可能超過 400。原則檔只要求審是否拆，不自動排程。不擋。 |
| L9 | 關閉 | HOW Distill split 已寫：`mentionsNode` 同時被 clarify absorb 與 node rewrite 使用，因此留在 `distill.ts` 或 `files.ts`／`gate.ts`。與現行 `rewriteNodes` 呼叫同一函數相符。 |
| L10 | 關閉 | `HANDOFF.md` Track 2 已寫 `.env.example`。與 INDEX Track 2、第 8 條、驗收同一清單。 |

## 驗收對照

| 驗收句 | 設計層是否可測 | 缺口 |
|--------|----------------|------|
| Ask lead 兩種語系寫出程式可附上一份被點名的 node 檔；不說 skill 跳過 node 檔 | 可測（讀 `web/i18n.js`） | HOW 已給完整句子。第 9 條已要求新句要點與舊句消失 |
| Future-sight lead 兩種語系寫出此頁列出錨點、不改寫它們 | 可測（讀 i18n／DOM） | HOW 已給完整句子。畫面 lead 為 `sr-only`，HOW Browser 已寫以 i18n／DOM 為準 |
| Search lead 兩種語系不點名 Pi，且仍寫讀檔、不派模型工作 | 可測（讀 i18n） | 第 9 條與 HOW Tests 已要求兩句都斷言。HOW 已給完整句子 |
| `#/events` 仍 `POST /events` | 可測（讀 `web/app.js`） | 現行已是 `POST /events`。本版不改這條路徑 |
| `distill.ts` 編排 Session A；五個階段在第 5 條點名的 sibling 檔；各檔最多 400 code 行 | 可測（檔案存在＋行數） | 共用函數歸屬已寫進 HOW。現檔 640 code 行。依 HOW 歸屬粗估，拆後 `distill.ts` 約 228 code 行，五個 sibling 各約 30–112 code 行，可落到上限內 |
| Distill 正式路徑呼叫 `endedOpenChain`，不呼叫 `clearEndedOpenChain` | 可測（讀正式路徑） | 現行 `distill.ts` 已只匯入 `endedOpenChain`。`clearEndedOpenChain` 只留在 `open-weeks.test.ts` |
| 審查 prompt 與 `SKILL.md` 停止條件允許 program pipeline，仍禁止模型寫 vault、dream／approve、prose grader | 可測（讀 `prompts.md` 與 `SKILL.md`） | 第 7 條與 HOW 已點名硬契約段、HIGH 例示、停止條件 |
| `.env.example` runner 註解點名 distill、ask、ingest；orchestration 列出 `distill.ts` 與五個 sibling 檔 | 可測（讀那兩檔） | 第 8 條與驗收已寫 |
| `bun test` 通過；測試不讀 live vault | 可測 | 第 9 條已把 search lead 的讀檔／不派模型工作寫進契約測 |

## 與現碼抽樣

現碼未做本版 ≠ 設計 HIGH。下列是與提案對得上、或提案要改的現行行為。

- `AGENTS.md`、`docs/data-spec.md`、`docs/api.md`、`docs/architecture/orchestration.md` 已寫程式寫 vault、模型回正文。`GET /future-sight` 只讀；改寫由 distill 做。`POST /events` 仍是機械一筆。`POST /ask` 由程式選檔，點名時最多貼一份 node。提案不改這些路徑與 vault 形狀，與現行契約同向。
- `web/i18n.js`：`seek.ask_lead` 兩種語系仍寫背景 skill 只讀鏈與 pending、不讀 node 檔。`memory.future_lead` 仍寫進入此頁會把過期項寫回 pending。`seek.search_lead` 仍寫不派 Pi。這是本版要改的 leftover，不是提案與契約互斥。`memory.future_swept` 已寫等下次 distill 改寫，與第 3 條同向。
- `web/app.js`：compose 送出仍 `POST /events`。ask lead 以 `scene-lead` 顯示。future-sight lead 以 `sr-only` 放入 DOM。對照第 1 條、M6 已關。
- `server/pipeline/distill.ts`：`runDistillSessionA` 含 snapshot、clarify、pool day、future-sight、rollup、nodes、archive、disk check。只匯入 `endedOpenChain`。總行 679、code 行 640。`mentionsNode` 同時被 clarify 與 nodes 使用。拆檔後行為維持 0.14.0 INDEX，與第 5、6 條同向。函數歸屬見 M5、L9 已關。`server/pipeline/` 尚無第 5 條五個 sibling 檔，屬未實作。
- `server/worker/run.ts`：Session A 之後，僅在開始時有 pool 或 clarify 才跑 clarify-generate。本版不改這條順序。`pipeline.test.ts` 經 `runDistillOrchestrated` 測 distill，不直接匯入階段函數。
- `.agents/skills/engram-distill/scripts/open-chain.ts`：`endedOpenChain` 只列表；`clearEndedOpenChain` 會剝 `open: true`。正式 distill 路徑已不呼叫後者。對照第 6 條。
- `.agents/skills/roadmap-version/prompts.md`：硬契約仍寫 skills 寫 live memories；HIGH 例示仍寫把 distill 寫成 server 管線。對照 H1 已關、屬未實作。
- `.agents/skills/roadmap-version/SKILL.md`：停止條件仍寫記憶寫作做成 server 引擎。對照 M1 已關、屬未實作。
- `.env.example`：runner 註解只寫 `server distill/ask`。第 8 條要改成點名 distill、ask、ingest。
- `server/test/shell-ui.test.ts`：尚未斷言 ask／future-sight／search lead。本版要補，屬未實作。第 9 條已要求 search lead 仍寫讀檔、不派模型工作。
- `docs/architecture/orchestration.md`：Session A 錨點仍只寫 `server/pipeline/`。第 8 條要在拆檔後列出 sibling 檔名。
- `docs/code-design-principles.md`：新檔要有英文責任標頭；拆出的新檔維持 400 code 行以下。第 5 條與 HOW 已寫這兩點。
- 0.14.0 INDEX 仍 `in progress`，`version.md` 仍是 `0.13.0`。本版 INDEX 已寫這是使用者授權的軟規則例外，且第 8 條禁止出貨兩版。不另開 finding。

未讀 `/Users/eric/workspace/engram-data` 真人 vault 正文。報告不引用真人記憶。

## 修復追蹤表

| ID | 級 | 狀態 | 關閉位置（INDEX 條／HOW 節） |
|----|----|------|------------------------------|
| H1 | HIGH | 關閉 | INDEX 第 7 條與驗收；HOW Review prompt。硬契約段與 HIGH 例示都改 |
| M1 | MEDIUM | 關閉 | INDEX 第 7 條與驗收；HOW Review prompt。`SKILL.md` 停止條件 |
| M2 | MEDIUM | 關閉 | INDEX 第 3 條與 future-sight 驗收；HOW Copy 完整句子 |
| M3 | MEDIUM | 關閉 | INDEX 第 9 條；HOW Tests。新句要點與舊句消失都斷言 |
| M4 | MEDIUM | 關閉 | INDEX 第 4 條、search 驗收、HOW Copy 同一句 |
| M5 | MEDIUM | 關閉 | HOW Distill split。共用函數歸屬 |
| M6 | MEDIUM | 關閉 | HOW Browser。future-sight lead 以 i18n／DOM 為準 |
| M7 | MEDIUM | 關閉 | INDEX 第 8 條與驗收。orchestration 寫出 sibling 檔名 |
| M8 | MEDIUM | 關閉 | INDEX 第 9 條；HOW Tests。search lead 契約測須斷言仍寫讀檔、不派模型工作 |
| L1 | LOW | 關閉 | INDEX 文件地圖 |
| L2 | LOW | 關閉 | INDEX 錨點 |
| L3 | LOW | 關閉 | INDEX 驗收 |
| L4 | LOW | 關閉 | INDEX 產品句行數用語 |
| L5 | LOW | 關閉 | HANDOFF 錨點與完成檢查 |
| L6 | LOW | 仍開 | 不擋；`data-action=ingest` 命名 |
| L7 | LOW | 仍開 | 不擋；「沉澱入夢」標籤不在本版已定案 |
| L8 | LOW | 仍開 | 不擋；測試檔行數 |
| L9 | LOW | 關閉 | HOW Distill split。`mentionsNode` 寫成兩階段共用 |
| L10 | LOW | 關閉 | HANDOFF Track 2 已列 `.env.example` |

## 歷審摘要

| 輪次 | 日期 | 結論 |
|------|------|------|
| 初審 | 2026-12-22 | 提案可行，不是第二次架構翻轉。未關閉 HIGH：H1。應修 MEDIUM：M1–M7。審查門檻未通過。 |
| 第 2 輪複審 | 2026-12-22 | 提案可行。H1、M1–M7 已寫進契約，本輪關閉。無未關閉 HIGH。應修 MEDIUM：M8。審查門檻未通過。 |
| 第 3 輪複審 | 2026-12-22 | 提案可行。M8、L9、L10 已寫進契約，本輪關閉。無未關閉 HIGH。無應修 MEDIUM。審查門檻通過。 |
